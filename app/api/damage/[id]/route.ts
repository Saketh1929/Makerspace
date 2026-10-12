import { NextResponse } from "next/server";
import { isDbAvailable, query, getClient } from "@/lib/db";
import { syncInventoryItemStatus } from "@/lib/inventory-status";
import { requireApiRole } from "@/lib/auth/api-auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  const input = await req.json();
  const { action, commentText, authorName, maintenanceInput } = input;
  const now = new Date();

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // Fetch report
      const repRes = await client.query("SELECT * FROM damage_reports WHERE id = $1", [id]);
      if (repRes.rows.length === 0) {
        throw new Error("Report not found");
      }
      const report = repRes.rows[0];

      // 1. Action: Add regular comment
      if (action === "comment") {
        const commentId = `cmt-${Date.now()}`;
        await client.query(`
          INSERT INTO damage_comments (id, report_id, author, message, timestamp, system)
          VALUES ($1, $2, $3, $4, $5, FALSE)
        `, [commentId, id, authorName || "System", commentText, now]);

        await client.query("UPDATE damage_reports SET updated_date = $1 WHERE id = $2", [now, id]);
      } 
      // 2. Action: Mark Under Review
      else if (action === "review") {
        await client.query(`
          UPDATE damage_reports 
          SET status = 'under-review', updated_date = $1, reviewed_date = $1 
          WHERE id = $2
        `, [now, id]);

        const commentId = `cmt-${Date.now()}`;
        await client.query(`
          INSERT INTO damage_comments (id, report_id, author, message, timestamp, system)
          VALUES ($1, $2, 'System', 'Report marked Under Review.', $3, TRUE)
        `, [commentId, id, now]);
      } 
      // 3. Action: Create Maintenance & Set status to maintenance
      else if (action === "maintenance") {
        const mntId = `MNT-${Date.now().toString().slice(-4)}`;
        
        // Insert Maintenance Task
        await client.query(`
          INSERT INTO maintenance_tasks (
            id, item_name, item_id, damage_report_id, type, status, priority, description,
            assigned_to, location, scheduled_date, estimated_duration, progress, created_at
          ) VALUES ($1, $2, $3, $4, $5, 'scheduled', $6, $7, $8, $9, $10, $11, 0, $12)
        `, [
          mntId, report.equipment_name, report.item_id || null, id, maintenanceInput.type,
          maintenanceInput.priority, maintenanceInput.notes || `Linked to damage report ${report.report_number}`,
          maintenanceInput.assignedTo, "Makerspace Floor", maintenanceInput.scheduledDate, "4 hours", now
        ]);

        // Update Damage Report Status
        await client.query(`
          UPDATE damage_reports 
          SET status = 'maintenance-scheduled', updated_date = $1 
          WHERE id = $2
        `, [now, id]);

        // Add System Comment
        const commentId = `cmt-${Date.now()}`;
        await client.query(`
          INSERT INTO damage_comments (id, report_id, author, message, timestamp, system)
          VALUES ($1, $2, 'System', $3, $4, TRUE)
        `, [commentId, id, `Maintenance request ${mntId} created and scheduled with ${maintenanceInput.assignedTo}.`, now]);

        // Deduct inventory availability / Mark item as 'maintenance'
        const invRes = await client.query("SELECT * FROM inventory_items WHERE name ILIKE $1", [report.equipment_name]);
        if (invRes.rows.length > 0) {
          const item = invRes.rows[0];
          if (item.type === "asset") {
            await syncInventoryItemStatus(item.id, client);
          } else if (item.type === "tool-pool") {
            // Deduct from available quantity and increment damaged quantity
            const newAvail = Math.max(0, (item.available_quantity || 0) - 1);
            const newDmg = (item.damaged_quantity || 0) + 1;
            await client.query("UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4", [newAvail, newDmg, now, item.id]);
          }
        }

        // Add User Notification
        const uNtfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, $2, 'maintenance', 'medium', $3, $4, $5, FALSE, '/user-dashboard')
        `, [
          uNtfId, report.reported_by_id,
          `Maintenance Scheduled: ${report.equipment_name}`,
          `Maintenance ticket ${mntId} has been scheduled for your damage report ${report.report_number}.`,
          now
        ]);

        // Add Activity Log
        const actId = `act-${Date.now()}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'maintenance', 'Maintenance Scheduled', $2, $3, NULL, $4)
        `, [
          actId, `Scheduled ${mntId} for ${report.equipment_name}`,
          maintenanceInput.assignedTo, now
        ]);
      } 
      // 4. Action: Mark Resolved
      else if (action === "resolve") {
        await client.query(`
          UPDATE damage_reports 
          SET status = 'resolved', updated_date = $1, resolved_date = $1 
          WHERE id = $2
        `, [now, id]);

        const commentId = `cmt-${Date.now()}`;
        await client.query(`
          INSERT INTO damage_comments (id, report_id, author, message, timestamp, system)
          VALUES ($1, $2, 'System', 'Report marked Resolved. Equipment returned to service.', $3, TRUE)
        `, [commentId, id, now]);

        // Restore inventory availability to available!
        const invRes = await client.query("SELECT * FROM inventory_items WHERE name ILIKE $1", [report.equipment_name]);
        if (invRes.rows.length > 0) {
          const item = invRes.rows[0];
          if (item.type === "asset") {
            await syncInventoryItemStatus(item.id, client);
          } else if (item.type === "tool-pool") {
            const newAvail = Math.min(item.total_quantity, (item.available_quantity || 0) + 1);
            const newDmg = Math.max(0, (item.damaged_quantity || 0) - 1);
            await client.query("UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4", [newAvail, newDmg, now, item.id]);
          }
        }

        // Add User Notification
        const uNtfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, $2, 'pending-approval', 'medium', $3, $4, $5, FALSE, '/user-dashboard')
        `, [
          uNtfId, report.reported_by_id,
          `Equipment Resolved: ${report.equipment_name}`,
          `Your damage report ${report.report_number} was marked Resolved. Equipment is returned to service.`,
          now
        ]);

        // Add Activity Log
        const actId = `act-${Date.now()}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'maintenance', 'Maintenance Completed', $2, 'System', NULL, $3)
        `, [actId, `Resolved damage report ${report.report_number} for ${report.equipment_name}`, now]);
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database damage report update failed:", err);
      return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    } finally {
      client.release();
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
