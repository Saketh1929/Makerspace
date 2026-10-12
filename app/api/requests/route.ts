import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { createAuditLog } from "@/lib/audit-log";
import { getApiSession, requireAuthentication, isAdminRole } from "@/lib/auth/api-auth";

export async function GET() {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    let requestsRes;
    if (auth.session.role === "admin" || auth.session.role === "super-admin") {
      requestsRes = await query("SELECT * FROM requests ORDER BY created_date DESC");
    } else {
      requestsRes = await query("SELECT * FROM requests WHERE requested_by_id = $1 ORDER BY created_date DESC", [auth.session.id]);
    }
    const requests = [];

      for (const row of requestsRes.rows) {
        const itemsRes = await query("SELECT * FROM request_items WHERE request_id = $1", [row.id]);
        const commentsRes = await query("SELECT * FROM request_comments WHERE request_id = $1 ORDER BY created_date ASC", [row.id]);

        requests.push({
          id: row.id,
          requestNumber: row.request_number,
          type: row.type,
          title: row.title,
          description: row.description,
          status: row.status,
          priority: row.priority,
          requestedBy: {
            id: row.requested_by_id,
            name: row.requested_by_name,
            email: row.requested_by_email,
            department: row.requested_by_dept
          },
          createdDate: new Date(row.created_date),
          updatedDate: new Date(row.updated_date),
          reviewedDate: row.reviewed_date ? new Date(row.reviewed_date) : undefined,
          completedDate: row.completed_date ? new Date(row.completed_date) : undefined,
          notes: row.notes || undefined,
          estimatedCost: row.estimated_cost ? parseFloat(row.estimated_cost) : undefined,
          department: row.department,
          quantity: row.quantity || undefined,
          association: row.association_kind ? {
            kind: row.association_kind,
            name: row.association_name
          } : undefined,
          items: itemsRes.rows.map((item) => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            estimatedCost: item.estimated_cost ? parseFloat(item.estimated_cost) : undefined
          })),
          comments: commentsRes.rows.map((comment) => ({
            id: comment.id,
            author: comment.author,
            authorRole: comment.author_role || undefined,
            message: comment.message,
            createdDate: new Date(comment.created_date),
            statusChange: comment.status_change || undefined
          }))
        });
      }
    return NextResponse.json(requests);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  const userRes = await query("SELECT name, email, department FROM users WHERE id = $1 AND status = 'active' LIMIT 1", [auth.session.id]);
  if (userRes.rows.length === 0) {
    return NextResponse.json({ success: false, error: "User profile not found." }, { status: 400 });
  }
  const requester = userRes.rows[0];

  const input = await req.json();
  const now = new Date();
  const id = `REQ-${Date.now()}`;
  const requestNumber = `REQ-${now.getFullYear()}-${String(Date.now()).slice(-4)}`;

  const client = await getClient();
  try {
    await client.query("BEGIN");

      // Insert request
      await client.query(`
        INSERT INTO requests (
          id, request_number, type, title, description, status, priority,
          requested_by_id, requested_by_name, requested_by_email, requested_by_dept,
          created_date, updated_date, estimated_cost, department, quantity,
          association_kind, association_name
        ) VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      `, [
        id, requestNumber, input.type, input.title, input.description, input.priority,
        auth.session.id, requester.name, requester.email, requester.department,
        now, now, input.estimatedCost || null, input.department, input.quantity || null,
        input.association?.kind || null, input.association?.name || null
      ]);

      // Insert items
      if (input.items && input.items.length > 0) {
        for (const item of input.items) {
          let resolvedItemId = item.itemId || item.item_id || item.id || null;
          
          if (!resolvedItemId) {
            throw new Error(`Item ID is required for requested item: ${item.name}`);
          }
          
          const itemId = `ITEM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await client.query(`
            INSERT INTO request_items (id, request_id, item_id, name, quantity, unit, estimated_cost)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [itemId, id, resolvedItemId, item.name, item.quantity, item.unit, item.estimatedCost || null]);
        }
      }

      // Add Admin Notification
      const ntfId = `ntf-${Date.now()}`;
      await client.query(`
        INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
        VALUES ($1, NULL, 'pending-approval', $2, $3, $4, $5, FALSE, '/requests')
      `, [ntfId, input.priority === "urgent" ? "critical" : input.priority, `New ${input.type} Request: ${input.title}`, `Requested by ${requester.name}`, now]);

      // Add Activity Log
      const actId = `act-${Date.now()}`;
      await client.query(`
        INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
        VALUES ($1, 'request', 'Request Submitted', $2, $3, $4, $5)
      `, [actId, input.title, requester.name, auth.session.id, now]);

      await createAuditLog(
        {
          entityType: "request",
          entityId: id,
          action: "created",
          performedBy: auth.session.id,
          performedByName: requester.name,
          createdAt: now,
          metadata: {
            requestNumber,
            title: input.title,
            type: input.type,
            priority: input.priority,
            status: "pending",
            itemCount: input.items?.length ?? 0,
          },
        },
        client
      );

      await client.query("COMMIT");

      const createdRequest = {
        id,
        requestNumber,
        type: input.type,
        title: input.title,
        description: input.description,
        status: "pending",
        priority: input.priority,
        requestedBy: {
          id: auth.session.id,
          name: requester.name,
          email: requester.email,
          department: requester.department
        },
        createdDate: now,
        updatedDate: now,
        department: input.department,
        estimatedCost: input.estimatedCost,
        items: input.items || [],
        notes: input.notes,
        quantity: input.quantity,
        association: input.association,
        comments: []
      };

    return NextResponse.json(createdRequest);
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
