import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { syncInventoryItemStatus } from "@/lib/inventory-status";
import { requireApiRole } from "@/lib/auth/api-auth";

export async function GET() {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  try {
    const res = await query("SELECT * FROM maintenance_tasks ORDER BY scheduled_date ASC");
    const tasks = res.rows.map((row) => ({
      id: row.id,
      itemName: row.item_name,
      itemId: row.item_id,
      type: row.type,
      status: row.status,
      priority: row.priority,
      description: row.description,
      assignedTo: row.assigned_to,
      location: row.location,
      scheduledDate: new Date(row.scheduled_date),
      estimatedDuration: row.estimated_duration,
      progress: row.progress,
      createdAt: new Date(row.created_at),
      completedDate: row.completed_date ? new Date(row.completed_date) : undefined
    }));
    return NextResponse.json(tasks);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const input = await req.json();
  const now = new Date();
  const id = `MNT-${Date.now().toString().slice(-4)}`;

  const client = await getClient();
  try {
    await client.query("BEGIN");

      await client.query(`
        INSERT INTO maintenance_tasks (
          id, item_name, item_id, type, status, priority, description,
          assigned_to, location, scheduled_date, estimated_duration, progress, created_at
        ) VALUES ($1, $2, $3, $4, 'scheduled', $5, $6, $7, $8, $9, $10, 0, $11)
      `, [
        id, input.itemName, input.itemId || null, input.type, input.priority,
        input.description, input.assignedTo, input.location || "Makerspace Floor",
        input.scheduledDate, input.estimatedDuration || "2 hours", now
      ]);

      // Synchronize inventory status
      if (input.itemId) {
        const itemRes = await client.query("SELECT type, total_quantity, available_quantity, damaged_quantity FROM inventory_items WHERE id = $1", [input.itemId]);
        if (itemRes.rows.length > 0) {
          const item = itemRes.rows[0];
          if (item.type === "asset") {
            await syncInventoryItemStatus(input.itemId, client);
          } else if (item.type === "tool-pool") {
            const newAvail = Math.max(0, (item.available_quantity || 0) - 1);
            const newDmg = (item.damaged_quantity || 0) + 1;
            await client.query(
              "UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4",
              [newAvail, newDmg, now, input.itemId]
            );
          }
        }
      }

      // Add Notification
      const ntfId = `ntf-${Date.now()}`;
      await client.query(`
        INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
        VALUES ($1, NULL, 'maintenance', $2, $3, $4, $5, FALSE, '/maintenance')
      `, [ntfId, input.priority === "critical" ? "critical" : "high", `Maintenance Ticket Scheduled`, `Assigned to ${input.assignedTo} for ${input.itemName}`, now]);

      // Add Activity Log
      const actId = `act-${Date.now()}`;
      await client.query(`
        INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
        VALUES ($1, 'maintenance', 'Maintenance Scheduled', $2, $3, NULL, $4)
      `, [actId, `${input.itemName} - ${input.type}`, input.assignedTo, now]);

      await client.query("COMMIT");

      const created = {
        id,
        itemName: input.itemName,
        itemId: input.itemId,
        type: input.type,
        status: "scheduled",
        priority: input.priority,
        description: input.description,
        assignedTo: input.assignedTo,
        location: input.location || "Makerspace Floor",
        scheduledDate: new Date(input.scheduledDate),
        estimatedDuration: input.estimatedDuration || "2 hours",
        progress: 0,
        createdAt: now
      };

    return NextResponse.json(created);
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
export async function DELETE(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  // Simple delete route for maintenance
  const input = await req.json();
  const { id } = input;
  try {
    await query("DELETE FROM maintenance_tasks WHERE id = $1", [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
