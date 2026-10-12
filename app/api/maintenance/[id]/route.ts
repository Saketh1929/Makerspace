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
  const { status, progress } = input;
  const now = new Date();

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // Fetch task details
      const taskRes = await client.query("SELECT * FROM maintenance_tasks WHERE id = $1", [id]);
      if (taskRes.rows.length === 0) {
        throw new Error("Task not found");
      }
      const task = taskRes.rows[0];

      // Update task progress and status
      await client.query(`
        UPDATE maintenance_tasks 
        SET status = $1, progress = $2,
            completed_date = CASE WHEN $3 = 'completed' THEN $4 ELSE completed_date END
        WHERE id = $5
      `, [status, progress || (status === "completed" ? 100 : task.progress), status, now, id]);

      // If completed: Restore inventory availability!
      if (status === "completed") {
        if (task.item_id) {
          // If linked to a damage report or inventory item
          if (task.item_id.startsWith("DMG-")) {
            // Linked to damage report: Mark report resolved
            await client.query(`
              UPDATE damage_reports 
              SET status = 'resolved', updated_date = $1, resolved_date = $1 
              WHERE id = $2
            `, [now, task.item_id]);

            // Add System Comment to report
            const commentId = `cmt-${Date.now()}`;
            await client.query(`
              INSERT INTO damage_comments (id, report_id, author, message, timestamp, system)
              VALUES ($1, $2, 'System', 'Maintenance completed. Equipment returned to service.', $3, TRUE)
            `, [commentId, task.item_id, now]);

            // Fetch equipment name
            const dmgRes = await client.query("SELECT * FROM damage_reports WHERE id = $1", [task.item_id]);
            if (dmgRes.rows.length > 0) {
              const dmg = dmgRes.rows[0];
              const invRes = await client.query("SELECT * FROM inventory_items WHERE name ILIKE $1", [dmg.equipment_name]);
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

              // Notify reporter user
              const uNtfId = `ntf-${Date.now()}`;
              await client.query(`
                INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
                VALUES ($1, $2, 'pending-approval', 'medium', $3, $4, $5, FALSE, '/user-dashboard')
              `, [
                uNtfId, dmg.reported_by_id,
                `Maintenance Completed: ${dmg.equipment_name}`,
                `Maintenance ${id} completed for your damage report ${dmg.report_number}. Equipment returned to service.`,
                now
              ]);
            }
          } else {
            // Direct inventory item link
            const invRes = await client.query("SELECT * FROM inventory_items WHERE id = $1", [task.item_id]);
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
          }
        }

        // Add Notification
        const ntfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, NULL, 'maintenance', 'low', $2, $3, $4, FALSE, '/maintenance')
        `, [ntfId, `Maintenance Completed`, `Regular calibration/maintenance completed for ${task.item_name}.`, now]);

        // Add Activity Log
        const actId = `act-${Date.now()}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'maintenance', 'Maintenance Completed', $2, $3, NULL, $4)
        `, [
          actId, `${task.item_name} calibration complete`,
          task.assigned_to, now
        ]);
      } 
      // If moved back to in-progress or scheduled: Mark inventory back as 'maintenance'
      else if (status === "in-progress" || status === "scheduled") {
        if (task.item_id) {
          if (task.item_id.startsWith("DMG-")) {
            const dmgRes = await client.query("SELECT * FROM damage_reports WHERE id = $1", [task.item_id]);
            if (dmgRes.rows.length > 0) {
              const dmg = dmgRes.rows[0];
              const invRes = await client.query("SELECT * FROM inventory_items WHERE name ILIKE $1", [dmg.equipment_name]);
              if (invRes.rows.length > 0) {
                const item = invRes.rows[0];
                if (item.type === "asset") {
                  await syncInventoryItemStatus(item.id, client);
                } else if (item.type === "tool-pool" && task.status === "completed") {
                  const newAvail = Math.max(0, (item.available_quantity || 0) - 1);
                  const newDmg = (item.damaged_quantity || 0) + 1;
                  await client.query("UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4", [newAvail, newDmg, now, item.id]);
                }
              }
            }
          } else {
            const invRes = await client.query("SELECT * FROM inventory_items WHERE id = $1", [task.item_id]);
            if (invRes.rows.length > 0) {
              const item = invRes.rows[0];
              if (item.type === "asset") {
                await syncInventoryItemStatus(item.id, client);
              } else if (item.type === "tool-pool" && task.status === "completed") {
                const newAvail = Math.max(0, (item.available_quantity || 0) - 1);
                const newDmg = (item.damaged_quantity || 0) + 1;
                await client.query("UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4", [newAvail, newDmg, now, item.id]);
              }
            }
          }
        }
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database maintenance update failed:", err);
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
  const now = new Date();

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // Fetch task details
      const taskRes = await client.query("SELECT * FROM maintenance_tasks WHERE id = $1", [id]);
      if (taskRes.rows.length > 0) {
        const task = taskRes.rows[0];

        let targetItemId = task.item_id;
        if (task.item_id && task.item_id.startsWith("DMG-")) {
          const dmgRes = await client.query("SELECT equipment_name FROM damage_reports WHERE id = $1", [task.item_id]);
          if (dmgRes.rows.length > 0) {
            const invRes = await client.query("SELECT id FROM inventory_items WHERE name ILIKE $1", [dmgRes.rows[0].equipment_name]);
            if (invRes.rows.length > 0) {
              targetItemId = invRes.rows[0].id;
            }
          }
        }

        await client.query("DELETE FROM maintenance_tasks WHERE id = $1", [id]);

        if (targetItemId) {
          const itemRes = await client.query("SELECT type, total_quantity, available_quantity FROM inventory_items WHERE id = $1", [targetItemId]);
          if (itemRes.rows.length > 0) {
            const item = itemRes.rows[0];
            if (item.type === "asset") {
              await syncInventoryItemStatus(targetItemId, client);
            } else if (item.type === "tool-pool" && task.status !== "completed") {
              const newAvail = Math.min(item.total_quantity, (item.available_quantity || 0) + 1);
              const newDmg = Math.max(0, (item.damaged_quantity || 0) - 1);
              await client.query("UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4", [newAvail, newDmg, now, targetItemId]);
            }
          }
        }
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database maintenance task deletion failed:", err);
      return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    } finally {
      client.release();
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
