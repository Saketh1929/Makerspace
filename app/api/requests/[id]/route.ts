import { NextResponse } from "next/server";
import { isDbAvailable, query, getClient } from "@/lib/db";
import { syncInventoryItemStatus } from "@/lib/inventory-status";
import { createAuditLog } from "@/lib/audit-log";
import { requireOwnershipOrRole, isAdminRole } from "@/lib/auth/api-auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Fetch the request record first to retrieve the owner (requested_by_id)
  const requestLookup = await query("SELECT requested_by_id, status FROM requests WHERE id = $1 LIMIT 1", [id]);
  if (requestLookup.rows.length === 0) {
    return NextResponse.json({ success: false, error: "Request not found" }, { status: 404 });
  }
  const ownerId = requestLookup.rows[0].requested_by_id;
  const currentStatus = requestLookup.rows[0].status;

  const auth = await requireOwnershipOrRole(ownerId, ["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const input = await req.json();
  const { status, comment, message, author, authorRole, actorId, dueDate } = input;
  const now = new Date();
  const isAdmin = isAdminRole(auth.session.role);

  // Non-admin authorization checks
  if (!isAdmin) {
    if (status && status !== currentStatus) {
      if (status !== "cancelled") {
        return NextResponse.json(
          { success: false, error: "Forbidden: Only administrators can alter request status." },
          { status: 403 }
        );
      }
    }
  }

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // 1. Fetch request details
      const requestRes = await client.query("SELECT * FROM requests WHERE id = $1", [id]);
      if (requestRes.rows.length === 0) {
        throw new Error("Request not found");
      }
      const requestData = requestRes.rows[0];

      // 2. Add review comment if supplied
      if (comment || message) {
        const commentId = `cmt-${Date.now()}`;
        const authorName = comment?.author || author || "Admin";
        const roleName = comment?.authorRole || authorRole || "Admin";
        const cMessage = comment?.message || message || "";

        await client.query(`
          INSERT INTO request_comments (id, request_id, author, author_role, message, created_date, status_change)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [commentId, id, authorName, roleName, cMessage, now, status]);
      }

      // 3. Status Transition Logic
      await client.query(`
        UPDATE requests 
        SET status = $1, updated_date = $2, 
            reviewed_date = CASE WHEN $3 IN ('approved', 'rejected', 'under-review') THEN $2 ELSE reviewed_date END,
            completed_date = CASE WHEN $3 = 'completed' THEN $2 ELSE completed_date END
        WHERE id = $4
      `, [status, now, status, id]);

      // If approved, trigger Resource Request Approval Workflow!
      if (status === "approved") {
        // Fetch items associated
        const itemsRes = await client.query("SELECT * FROM request_items WHERE request_id = $1", [id]);
        
        for (const reqItem of itemsRes.rows) {
          const reqItemId = reqItem.item_id;

          if (!reqItemId) {
            throw new Error(`No inventory item associated with this request item: ${reqItem.name}`);
          }
          // Find matching item in inventory using row lock
          const invRes = await client.query("SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE", [reqItemId]);
          
          if (invRes.rows.length === 0) {
            throw new Error(`Inventory item not found for ID: ${reqItemId}`);
          }
          
          const item = invRes.rows[0];
          
          // Calculate reservations using reservation logic (non-hardcoded statuses)
          const activeAssignmentsRes = await client.query(`
            SELECT COALESCE(SUM(quantity), 0)::integer as qty
            FROM resource_assignments
            WHERE item_id = $1 AND status != 'returned'
          `, [item.id]);
          const activeAssignments = activeAssignmentsRes.rows[0].qty;

          const activeAllocationsRes = await client.query(`
            SELECT COALESCE(SUM(quantity - COALESCE(returned_quantity, 0)), 0)::integer as qty
            FROM event_allocations
            WHERE resource_id = $1 AND allocation_status != 'released'
          `, [item.id]);
          const activeAllocations = activeAllocationsRes.rows[0].qty;

          const activeProjectAllocationsRes = await client.query(`
            SELECT COALESCE(SUM(quantity), 0)::integer as qty
            FROM project_allocations
            WHERE resource_id = $1 AND allocation_status != 'released'
          `, [item.id]);
          const activeProjectAllocations = activeProjectAllocationsRes.rows[0].qty;

          const activeMaintenanceRes = await client.query(`
            SELECT COALESCE(COUNT(*), 0)::integer as qty
            FROM maintenance_tasks
            WHERE item_id = $1 AND status NOT IN ('Completed', 'Returned To Inventory')
          `, [item.id]);
          const activeMaintenance = activeMaintenanceRes.rows[0].qty;

          // Calculate available quantity based on item type
          let availableQty = 0;
          if (item.type === "asset") {
            availableQty = (item.status === "available" && activeAssignments === 0 && activeAllocations === 0 && activeProjectAllocations === 0 && activeMaintenance === 0) ? 1 : 0;
          } else if (item.type === "consumable") {
            availableQty = Math.max(0, (item.quantity || 0) - activeAllocations - activeProjectAllocations - activeMaintenance);
          } else if (item.type === "tool-pool") {
            availableQty = Math.max(0, (item.total_quantity || 0) - activeAssignments - activeAllocations - activeProjectAllocations - activeMaintenance);
          }

          // Validate availability
          if (availableQty < reqItem.quantity) {
            throw new Error("Insufficient inventory available.");
          }

          // Deduct inventory quantity based on type
          if (item.type === "consumable") {
            const currentQty = item.quantity || 0;
            const newQty = Math.max(0, currentQty - reqItem.quantity);
            
            await client.query(`
              UPDATE inventory_items 
              SET quantity = $1, updated_at = $2 
              WHERE id = $3
            `, [newQty, now, item.id]);

            // Check stock threshold alerts!
            if (newQty <= (item.threshold || 0)) {
              // Low stock alert!
              const alertId = `ntf-${Date.now()}`;
              await client.query(`
                INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
                VALUES ($1, NULL, 'low-stock', 'critical', $2, $3, $4, FALSE, '/procurement')
              `, [alertId, `${item.name} Low Stock Alert`, `${item.name} is down to ${newQty} ${item.unit}. Please order replenishment.`, now]);
            }
          } else if (item.type === "tool-pool") {
            const currentAvailable = item.available_quantity || 0;
            const newAvailable = Math.max(0, currentAvailable - reqItem.quantity);
            
            await client.query(`
              UPDATE inventory_items 
              SET available_quantity = $1, updated_at = $2 
              WHERE id = $3
            `, [newAvailable, now, item.id]);
          }

          // Create assignment record!
          const assignmentId = `ASG-${Date.now()}`;
          await client.query(`
            INSERT INTO resource_assignments (
              id, item_id, item_name, item_type, quantity,
              assigned_to_id, assigned_to_name, assigned_to_email, assigned_to_dept,
              assigned_by, assigned_by_name, start_date, status, notes, due_date
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'in-use', $13, $14)
          `, [
            assignmentId, item.id, item.name, item.type, reqItem.quantity,
            requestData.requested_by_id, requestData.requested_by_name,
            requestData.requested_by_email, requestData.requested_by_dept,
            actorId || null, author || "Admin",
            now, `Issued via request ${requestData.request_number}`,
            dueDate ? new Date(dueDate) : null
          ]);

          // Synchronize asset status
          if (item.type === "asset") {
            await syncInventoryItemStatus(item.id, client);
          }
        }

        // Create notification for user
        const uNtfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, $2, 'pending-approval', 'high', $3, $4, $5, FALSE, '/user-dashboard')
        `, [
          uNtfId, requestData.requested_by_id,
          `Request Approved: ${requestData.title}`,
          `Your checkout request ${requestData.request_number} was approved by ${author || "Admin"}. Resources are now assigned to you.`,
          now
        ]);

        // Create activity log
        const actId = `act-${Date.now()}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'issued', 'Resource Assigned', $2, $3, $4, $5)
        `, [
          actId, `Assigned ${requestData.title} to ${requestData.requested_by_name}`,
          author || "Admin", null, now
        ]);

        await createAuditLog(
          {
            entityType: "request",
            entityId: id,
            action: "approved",
            performedBy: actorId || null,
            performedByName: author || "Admin",
            createdAt: now,
            metadata: {
              requestNumber: requestData.request_number,
              title: requestData.title,
              requestedBy: requestData.requested_by_id,
              previousStatus: requestData.status,
              newStatus: "approved",
            },
          },
          client
        );
      } else if (status === "rejected") {
        // Create rejection notification for user
        const uNtfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, $2, 'pending-approval', 'medium', $3, $4, $5, FALSE, '/user-dashboard')
        `, [
          uNtfId, requestData.requested_by_id,
          `Request Rejected: ${requestData.title}`,
          `Your checkout request ${requestData.request_number} was declined. See comments for details.`,
          now
        ]);

        // Create activity log
        const actId = `act-${Date.now()}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'cancellation', 'Request Rejected', $2, $3, $4, $5)
        `, [
          actId, `Declined request ${requestData.request_number}: ${requestData.title}`,
          author || "Admin", null, now
        ]);

        await createAuditLog(
          {
            entityType: "request",
            entityId: id,
            action: "rejected",
            performedBy: actorId || null,
            performedByName: author || "Admin",
            createdAt: now,
            metadata: {
              requestNumber: requestData.request_number,
              title: requestData.title,
              requestedBy: requestData.requested_by_id,
              previousStatus: requestData.status,
              newStatus: "rejected",
              comment: comment?.message || message || null,
            },
          },
          client
        );
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database update failed, rolling back:", err);
      const isValidationError = err.message === "Insufficient inventory available." ||
                               err.message === "Request not found" ||
                               err.message === "No inventory item associated with this request item." ||
                               err.message.includes("Inventory item not found");
      return NextResponse.json({ success: false, error: err.message }, { status: isValidationError ? 400 : 500 });
    } finally {
      client.release();
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
