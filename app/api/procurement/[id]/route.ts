import { NextResponse } from "next/server";
import { isDbAvailable, query, getClient } from "@/lib/db";
import { requireApiRole } from "@/lib/auth/api-auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const { id } = await params;
  const input = await req.json();
  const { status } = input;
  const now = new Date();
  const dateFieldByStatus: Record<string, string> = {
    created: "created_date",
    ordered: "ordered_date",
    shipped: "shipped_date",
    delivered: "delivered_date",
    verified: "verified_date",
    "inventory-updated": "verified_date",
    cancelled: "created_date",
  };

  if (!dateFieldByStatus[status]) {
    return NextResponse.json({ success: false, error: "Invalid procurement status" }, { status: 400 });
  }

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // 1. Fetch procurement order
      const poRes = await client.query("SELECT * FROM procurement_orders WHERE id = $1", [id]);
      if (poRes.rows.length === 0) {
        throw new Error("Procurement order not found");
      }
      const po = poRes.rows[0];

      // Update date based on state
      const dateField = dateFieldByStatus[status];

      await client.query(`
        UPDATE procurement_orders 
        SET status = $1, ${dateField} = $2 
        WHERE id = $3
      `, [status, now, id]);

      // If inventory-updated (verified):
      if (status === "inventory-updated") {
        if (po.item_id) {
          // Fetch existing inventory item
          const invRes = await client.query("SELECT * FROM inventory_items WHERE id = $1", [po.item_id]);
          
          if (invRes.rows.length > 0) {
            const item = invRes.rows[0];
            
            if (item.type === "consumable") {
              const newQty = (item.quantity || 0) + po.quantity;
              await client.query("UPDATE inventory_items SET quantity = $1, updated_at = $2 WHERE id = $3", [newQty, now, item.id]);

              // Automatically clear low-stock alert notifications!
              await client.query(`
                UPDATE notifications 
                SET read = TRUE 
                WHERE category = 'low-stock' AND title ILIKE $1
              `, [`%${item.name}%`]);
            } else if (item.type === "tool-pool") {
              const newTotal = (item.total_quantity || 0) + po.quantity;
              const newAvailable = (item.available_quantity || 0) + po.quantity;
              await client.query("UPDATE inventory_items SET total_quantity = $1, available_quantity = $2, updated_at = $3 WHERE id = $4", [newTotal, newAvailable, now, item.id]);
            }
          }
        }

        // Add Notification
        const ntfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, NULL, 'pending-approval', 'medium', $2, $3, $4, FALSE, '/procurement')
        `, [ntfId, `Procurement Order Verified: ${po.order_number}`, `Added ${po.quantity} ${po.unit} of ${po.item_name} to inventory stock.`, now]);

        // Add Activity Log
        const actId = `act-${Date.now()}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'returned', 'Procurement Verified', $2, $3, NULL, $4)
        `, [
          actId, `Verified delivery of ${po.quantity} ${po.unit} of ${po.item_name}`,
          po.requested_by, now
        ]);
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database procurement update failed:", err);
      return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    } finally {
      client.release();
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const { id } = await params;
  if (isDbAvailable()) {
    try {
      await query("DELETE FROM procurement_orders WHERE id = $1", [id]);
      return NextResponse.json({ success: true });
    } catch (err: any) {
      return NextResponse.json({ success: false }, { status: 500 });
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
