import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { syncInventoryItemStatus } from "@/lib/inventory-status";
import { createAuditLog } from "@/lib/audit-log";
import { getApiSession, requireApiRole, requireAuthentication } from "@/lib/auth/api-auth";

function getAssignedToId(row: any) {
  return row.assigned_to_id || row.assigned_to_user_id || null;
}

function mapAssignmentRow(row: any) {
  return {
    id: row.id,
    itemId: row.item_id,
    itemName: row.item_name || row.inventory_item_name || row.notes || `Assigned Resource #${String(row.id).slice(-4)}`,
    itemType: row.item_type || row.inventory_item_type,
    quantity: row.quantity,
    assignedToId: getAssignedToId(row),
    assignedToName: row.assigned_to_name,
    assignedToEmail: row.assigned_to_email,
    assignedToDept: row.assigned_to_dept,
    assignedById: row.assigned_by || undefined,
    assignedByName: row.assigned_by_name || "Admin",
    assignedDate: row.assigned_date ? new Date(row.assigned_date).toISOString() : undefined,
    dueDate: row.due_date ? new Date(row.due_date).toISOString() : undefined,
    startDate: row.start_date ? new Date(row.start_date).toISOString() : undefined,
    endDate: row.end_date ? new Date(row.end_date).toISOString() : undefined,
    returnedAt: row.returned_at ? new Date(row.returned_at).toISOString() : undefined,
    status: row.status,
    notes: row.notes,
    associationKind: row.association_kind || undefined,
    associationId: row.association_id || undefined,
    associationName: row.association_name || undefined,
    returnRequest: row.latest_return_request_id
      ? {
          id: row.latest_return_request_id,
          status: row.latest_return_request_status,
          requestedAt: row.latest_return_requested_at
            ? new Date(row.latest_return_requested_at).toISOString()
            : undefined,
          verifiedBy: row.latest_return_verified_by || undefined,
          verifiedAt: row.latest_return_verified_at
            ? new Date(row.latest_return_verified_at).toISOString()
            : undefined,
        }
      : null,
  };
}

function mapReturnRow(row: any) {
  return {
    id: row.id,
    assignmentId: row.assignment_id,
    requestedById: row.requested_by,
    requestedByName: row.requested_by_name,
    requestedByEmail: row.requested_by_email,
    resourceName: row.item_name || row.inventory_item_name || "Assigned Resource",
    quantity: row.quantity,
    requestedAt: row.requested_at ? new Date(row.requested_at).toISOString() : undefined,
    condition: row.resource_condition,
    reason: row.return_reason,
    status: row.status,
    reviewedById: row.reviewed_by || row.verified_by,
    approvedById: row.reviewed_by || row.verified_by,
    approvedAt: row.approved_at
      ? new Date(row.approved_at).toISOString()
      : row.verified_at
        ? new Date(row.verified_at).toISOString()
        : undefined,
    rejectedAt: row.rejected_at ? new Date(row.rejected_at).toISOString() : undefined,
    notes: row.notes,
    assignmentStatus: row.assignment_status,
    dueDate: row.due_date ? new Date(row.due_date).toISOString() : undefined,
  };
}

export async function GET(req: Request) {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    const url = new URL(req.url);
    const view = url.searchParams.get("view") || "assignments";

    if (view === "requests") {
      let queryText = `
        SELECT
          rr.id,
          rr.assignment_id,
          rr.requested_by,
          rr.requested_at,
          rr.status,
          rr.return_reason,
          rr.resource_condition,
          rr.verified_by,
          rr.verified_at,
          rr.reviewed_by,
          rr.approved_at,
          rr.rejected_at,
          rr.notes,
          rr.created_at,
          COALESCE(asg.item_name, item.name, 'Assigned Resource') AS item_name,
          asg.quantity,
          asg.due_date,
          asg.status AS assignment_status,
          requester.name AS requested_by_name,
          requester.email AS requested_by_email
        FROM resource_returns rr
        JOIN resource_assignments asg ON asg.id = rr.assignment_id
        LEFT JOIN inventory_items item ON item.id = asg.item_id
        LEFT JOIN users requester ON requester.id = rr.requested_by
      `;
      let res;
      if (auth.session.role === "admin" || auth.session.role === "super-admin") {
        queryText += ` ORDER BY rr.requested_at DESC, rr.created_at DESC`;
        res = await query(queryText);
      } else {
        queryText += ` WHERE rr.requested_by = $1 ORDER BY rr.requested_at DESC, rr.created_at DESC`;
        res = await query(queryText, [auth.session.id]);
      }
      return NextResponse.json(res.rows.map(mapReturnRow));
    }

    const params: any[] = [];
    let whereClause = "WHERE asg.status != 'returned'";
    if (auth.session.role === "admin" || auth.session.role === "super-admin") {
      const userId = url.searchParams.get("userId");
      if (userId) {
        params.push(userId);
        whereClause += ` AND COALESCE(asg.assigned_to_id, asg.assigned_to_user_id) = $${params.length}`;
      }
    } else {
      params.push(auth.session.id);
      whereClause += ` AND COALESCE(asg.assigned_to_id, asg.assigned_to_user_id) = $${params.length}`;
    }

    const res = await query(
      `
        SELECT
          asg.*,
          COALESCE(asg.item_name, item.name) AS item_name,
          item.name AS inventory_item_name,
          item.type AS inventory_item_type,
          latest_rr.id AS latest_return_request_id,
          latest_rr.status AS latest_return_request_status,
          latest_rr.requested_at AS latest_return_requested_at,
          latest_rr.verified_by AS latest_return_verified_by,
          latest_rr.verified_at AS latest_return_verified_at
        FROM resource_assignments asg
        LEFT JOIN inventory_items item ON item.id = asg.item_id
        LEFT JOIN LATERAL (
          SELECT rr.*
          FROM resource_returns rr
          WHERE rr.assignment_id = asg.id
          ORDER BY rr.requested_at DESC, rr.created_at DESC
          LIMIT 1
        ) latest_rr ON TRUE
        ${whereClause}
        ORDER BY COALESCE(asg.assigned_date, asg.start_date) DESC, asg.id DESC
      `,
      params
    );

    return NextResponse.json(res.rows.map(mapAssignmentRow));
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;
  const session = auth.session;

  const input = await req.json();
  const { assignmentId, requestedById, returnReason, resourceCondition, notes } = input;
  const now = new Date();

  if (!returnReason || String(returnReason).trim().length === 0) {
    return NextResponse.json({ success: false, error: "Return reason is required." }, { status: 400 });
  }

  const allowedConditions = new Set(["good", "minor-wear", "damaged"]);
  if (!allowedConditions.has(resourceCondition)) {
    return NextResponse.json({ success: false, error: "A valid resource condition is required." }, { status: 400 });
  }

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const asgRes = await client.query(
      `
        SELECT *
        FROM resource_assignments
        WHERE id = $1
        FOR UPDATE
      `,
      [assignmentId]
    );

    if (asgRes.rows.length === 0) {
      throw new Error("Assignment record not found");
    }

    const asg = asgRes.rows[0];
    const assignmentUserId = getAssignedToId(asg);

    if (!requestedById || assignmentUserId !== requestedById || session.id !== requestedById) {
      throw new Error("You can only request returns for your own assignments.");
    }

    if (asg.status === "returned") {
      throw new Error("Resource is already returned");
    }

    const existingReturnRes = await client.query(
      `
        SELECT *
        FROM resource_returns
        WHERE assignment_id = $1 AND status = 'pending'
        ORDER BY requested_at DESC, created_at DESC
        LIMIT 1
      `,
      [assignmentId]
    );

    if (existingReturnRes.rows.length > 0 || asg.status === "return_requested") {
      throw new Error("A return request is already pending for this assignment.");
    }

    const returnId = `RET-${Date.now()}`;
    await client.query(
      `
        INSERT INTO resource_returns (
          id, assignment_id, requested_by, requested_at, return_reason, resource_condition, notes, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $4)
      `,
      [returnId, assignmentId, requestedById, now, String(returnReason).trim(), resourceCondition, notes || null]
    );

    await client.query(
      `
        UPDATE resource_assignments
        SET status = 'return_requested'
        WHERE id = $1
      `,
      [assignmentId]
    );

    const adminRes = await client.query(
      `
        SELECT id, name
        FROM users
        WHERE role IN ('admin', 'super-admin') AND status = 'active'
      `
    );

    for (const admin of adminRes.rows) {
      await client.query(
        `
          INSERT INTO notifications (
            id, user_id, category, priority, title, description, entity_type, entity_id, timestamp, read, action_url
          ) VALUES ($1, $2, 'pending-approval', 'high', $3, $4, 'resource_return', $5, $6, FALSE, '/returns')
        `,
        [
          `ntf-${Date.now()}-${admin.id}`,
          admin.id,
          "New Return Request",
          `${asg.assigned_to_name || "A user"} requested to return ${asg.item_name}.`,
          returnId,
          now,
        ]
      );
    }

    await client.query(
      `
        INSERT INTO notifications (
          id, user_id, category, priority, title, description, entity_type, entity_id, timestamp, read, action_url
        ) VALUES ($1, $2, 'pending-approval', 'medium', $3, $4, 'resource_return', $5, $6, FALSE, '/user/my-resources')
      `,
      [
        `ntf-${Date.now()}-user`,
        requestedById,
        "Return Request Submitted",
        `Your return request for ${asg.item_name} has been submitted for review.`,
        returnId,
        now,
      ]
    );

    await client.query(
      `
        INSERT INTO activity_logs (
          id, type, title, description, user_id, user_name, entity_type, entity_id, timestamp
        ) VALUES ($1, 'return-request', $2, $3, $4, $5, 'resource_return', $6, $7)
      `,
      [
        `act-${Date.now()}`,
        "Return Request Submitted",
        `${asg.assigned_to_name || "User"} submitted a return request for ${asg.item_name}`,
        requestedById,
        asg.assigned_to_name || null,
        returnId,
        now,
      ]
    );

    await createAuditLog(
      {
        entityType: "return",
        entityId: returnId,
        action: "submitted",
        performedBy: requestedById,
        performedByName: asg.assigned_to_name || "User",
        createdAt: now,
        metadata: {
          assignmentId,
          itemId: asg.item_id,
          itemName: asg.item_name,
          quantity: asg.quantity,
          condition: resourceCondition,
          reason: String(returnReason).trim(),
        },
      },
      client
    );

    await client.query("COMMIT");
    return NextResponse.json({ success: true, returnId });
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function PUT(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const input = await req.json();
  const { action, returnId, approvedById, approvedByName } = input;
  const now = new Date();

  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ success: false, error: "Invalid action." }, { status: 400 });
  }

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const returnRes = await client.query(
      `
        SELECT
          rr.*,
          asg.id AS assignment_id,
          asg.item_id,
          asg.item_name,
          asg.item_type,
          asg.quantity,
          asg.assigned_to_id,
          asg.assigned_to_name,
          asg.due_date,
          asg.status AS assignment_status,
          item.type AS inventory_type,
          item.total_quantity,
          item.quantity AS inventory_quantity,
          item.available_quantity
        FROM resource_returns rr
        JOIN resource_assignments asg ON asg.id = rr.assignment_id
        LEFT JOIN inventory_items item ON item.id = asg.item_id
        WHERE rr.id = $1
        FOR UPDATE OF rr, asg
      `,
      [returnId]
    );

    if (returnRes.rows.length === 0) {
      throw new Error("Return request not found");
    }

    const row = returnRes.rows[0];

    if (row.status !== "pending") {
      throw new Error("This return request has already been processed.");
    }

    const requesterId = row.requested_by;
    const assignmentId = row.assignment_id;
    const itemType = row.inventory_type || row.item_type;
    const itemId = row.item_id;

    if (action === "approve") {
      if (itemId) {
        const itemRes = await client.query(
          `
            SELECT id, name, type, quantity, total_quantity, available_quantity, status
            FROM inventory_items
            WHERE id = $1
            FOR UPDATE
          `,
          [itemId]
        );

        if (itemRes.rows.length === 0) {
          throw new Error("Inventory item not found");
        }

        const item = itemRes.rows[0];
        if (item.type === "consumable") {
          const newQty = (item.quantity || 0) + (row.quantity || 0);
          await client.query(
            "UPDATE inventory_items SET quantity = $1, updated_at = $2 WHERE id = $3",
            [newQty, now, item.id]
          );
        } else if (item.type === "tool-pool") {
          const newAvailable = Math.min(
            item.total_quantity || 0,
            (item.available_quantity || 0) + (row.quantity || 0)
          );
          await client.query(
            "UPDATE inventory_items SET available_quantity = $1, updated_at = $2 WHERE id = $3",
            [newAvailable, now, item.id]
          );
        }
      }

      await client.query(
        `
          UPDATE resource_assignments
          SET status = 'returned', end_date = $1, returned_at = $1
          WHERE id = $2
        `,
        [now, assignmentId]
      );

      if (itemType === "asset" && itemId) {
        await syncInventoryItemStatus(itemId, client);
      }

      await client.query(
        `
          UPDATE resource_returns
          SET status = 'approved',
              verified_by = $1,
              verified_at = $2,
              reviewed_by = $1,
              approved_at = $2,
              rejected_at = NULL
          WHERE id = $3
        `,
        [approvedById || null, now, returnId]
      );

      await client.query(
        `
          INSERT INTO notifications (
            id, user_id, category, priority, title, description, entity_type, entity_id, timestamp, read, action_url
          ) VALUES ($1, $2, 'pending-approval', 'medium', $3, $4, 'resource_return', $5, $6, FALSE, '/user/my-resources')
        `,
        [
          `ntf-${Date.now()}-approved`,
          requesterId,
          "Return Approved",
          `Your return request has been approved.`,
          returnId,
          now,
        ]
      );

      await client.query(
        `
          INSERT INTO activity_logs (
            id, type, title, description, user_id, user_name, entity_type, entity_id, timestamp
          ) VALUES ($1, 'return-approved', $2, $3, $4, $5, 'resource_return', $6, $7)
        `,
        [
          `act-${Date.now()}-approved`,
          "Return Approved",
          `${approvedByName || "Admin"} approved ${row.item_name} for return`,
          approvedById || null,
          approvedByName || "Admin",
          returnId,
          now,
        ]
      );

      await createAuditLog(
        {
          entityType: "return",
          entityId: returnId,
          action: "approved",
          performedBy: approvedById || null,
          performedByName: approvedByName || "Admin",
          createdAt: now,
          metadata: {
            assignmentId,
            itemId,
            itemName: row.item_name,
            requesterId,
            quantity: row.quantity,
            condition: row.resource_condition,
          },
        },
        client
      );
    } else {
      const reassignedStatus = row.due_date && new Date(row.due_date).getTime() < now.getTime() ? "overdue" : "in-use";

      await client.query(
        `
          UPDATE resource_assignments
          SET status = $1
          WHERE id = $2
        `,
        [reassignedStatus, assignmentId]
      );

      await client.query(
        `
          UPDATE resource_returns
          SET status = 'rejected',
              verified_by = $1,
              verified_at = $2,
              reviewed_by = $1,
              rejected_at = $2,
              approved_at = NULL
          WHERE id = $3
        `,
        [approvedById || null, now, returnId]
      );

      await client.query(
        `
          INSERT INTO notifications (
            id, user_id, category, priority, title, description, entity_type, entity_id, timestamp, read, action_url
          ) VALUES ($1, $2, 'pending-approval', 'medium', $3, $4, 'resource_return', $5, $6, FALSE, '/user/my-resources')
        `,
        [
          `ntf-${Date.now()}-rejected`,
          requesterId,
          "Return Rejected",
          `Your return request was rejected.`,
          returnId,
          now,
        ]
      );

      await client.query(
        `
          INSERT INTO activity_logs (
            id, type, title, description, user_id, user_name, entity_type, entity_id, timestamp
          ) VALUES ($1, 'return-rejected', $2, $3, $4, $5, 'resource_return', $6, $7)
        `,
        [
          `act-${Date.now()}-rejected`,
          "Return Rejected",
          `${approvedByName || "Admin"} rejected ${row.item_name} return request`,
          approvedById || null,
          approvedByName || "Admin",
          returnId,
          now,
        ]
      );

      await createAuditLog(
        {
          entityType: "return",
          entityId: returnId,
          action: "rejected",
          performedBy: approvedById || null,
          performedByName: approvedByName || "Admin",
          createdAt: now,
          metadata: {
            assignmentId,
            itemId,
            itemName: row.item_name,
            requesterId,
            quantity: row.quantity,
            condition: row.resource_condition,
            reassignedStatus,
          },
        },
        client
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
