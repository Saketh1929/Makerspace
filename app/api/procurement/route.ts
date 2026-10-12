import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { requireApiRole } from "@/lib/auth/api-auth";

function mapProcurementOrder(row: any) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    itemName: row.item_name,
    itemId: row.item_id || undefined,
    quantity: row.quantity,
    unit: row.unit,
    status: row.status,
    priority: row.priority,
    estimatedCost: parseFloat(row.estimated_cost),
    totalAmount: parseFloat(row.estimated_cost),
    vendor: row.vendor,
    requestedBy: row.requested_by,
    items: [],
    createdDate: new Date(row.created_date),
    orderedDate: row.ordered_date ? new Date(row.ordered_date) : undefined,
    shippedDate: row.shipped_date ? new Date(row.shipped_date) : undefined,
    deliveredDate: row.delivered_date ? new Date(row.delivered_date) : undefined,
    verifiedDate: row.verified_date ? new Date(row.verified_date) : undefined,
    inventoryUpdatedDate: row.verified_date ? new Date(row.verified_date) : undefined,
    dates: {
      created: new Date(row.created_date),
      ordered: row.ordered_date ? new Date(row.ordered_date) : undefined,
      shipped: row.shipped_date ? new Date(row.shipped_date) : undefined,
      delivered: row.delivered_date ? new Date(row.delivered_date) : undefined,
      verified: row.verified_date ? new Date(row.verified_date) : undefined,
      inventoryUpdated: row.verified_date ? new Date(row.verified_date) : undefined
    },
    notes: row.notes || undefined
  };
}

export async function GET() {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  try {
    const res = await query("SELECT * FROM procurement_orders ORDER BY created_date DESC");
    const mapped = res.rows.map(mapProcurementOrder);
    return NextResponse.json(mapped);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const userRes = await query("SELECT name FROM users WHERE id = $1 LIMIT 1", [auth.session.id]);
  const actorName = userRes.rows.length > 0 ? userRes.rows[0].name : "Unknown Admin";

  const input = await req.json();
  const now = new Date();
  const id = `PO-${Date.now()}`;
  const orderNumber = `PO-${now.getFullYear()}-${String(Date.now()).slice(-4)}`;

  const client = await getClient();
  try {
    await client.query("BEGIN");

    await client.query(`
        INSERT INTO procurement_orders (
          id, order_number, item_name, item_id, quantity, unit, status, priority,
          estimated_cost, vendor, requested_by, created_date
        ) VALUES ($1, $2, $3, $4, $5, $6, 'created', $7, $8, $9, $10, $11)
      `, [
        id, orderNumber, input.itemName, input.itemId || null, input.quantity, input.unit,
        input.priority, input.estimatedCost, input.vendor, input.requestedBy || actorName, now
      ]);

    // Add Notification
    const ntfId = `ntf-${Date.now()}`;
    await client.query(`
      INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
      VALUES ($1, NULL, 'pending-approval', $2, $3, $4, $5, FALSE, '/procurement')
    `, [ntfId, input.priority === "high" ? "critical" : "medium", `New Procurement Order: ${orderNumber}`, `Order for ${input.quantity} ${input.unit} of ${input.itemName} placed by ${actorName}`, now]);

    // Add Activity Log
    const actId = `act-${Date.now()}`;
    await client.query(`
      INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
      VALUES ($1, 'procurement', 'Procurement Created', $2, $3, $4, $5)
    `, [actId, `Created order ${orderNumber} for ${input.itemName}`, actorName, auth.session.id, now]);

    await client.query("COMMIT");

    const created = {
      id,
      orderNumber,
      itemName: input.itemName,
      itemId: input.itemId,
      quantity: input.quantity,
      unit: input.unit,
      status: "created",
      priority: input.priority,
      estimatedCost: input.estimatedCost,
      totalAmount: input.estimatedCost,
      vendor: input.vendor,
      requestedBy: input.requestedBy || actorName,
      items: [],
      createdDate: now,
      dates: { created: now }
    };

    return NextResponse.json(created);
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
