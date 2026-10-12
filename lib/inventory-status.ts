import type { PoolClient } from "pg";
import { query } from "@/lib/db";

type QueryExecutor = Pick<PoolClient, "query">;

export async function syncInventoryItemStatus(
  itemId: string,
  client?: QueryExecutor
) {
  const executor = client || { query };

  const itemRes = await executor.query(
    "SELECT id, name, type, status FROM inventory_items WHERE id = $1",
    [itemId]
  );
  if (itemRes.rows.length === 0) return;

  const item = itemRes.rows[0];
  if (item.type !== "asset" || item.status === "archived") return;

  const maintenanceRes = await executor.query(
    `
      SELECT COUNT(*) FROM maintenance_tasks
      WHERE item_id = $1
        AND status IN ('Maintenance Scheduled', 'In Progress', 'scheduled', 'in-progress')
    `,
    [itemId]
  );
  if ((parseInt(maintenanceRes.rows[0].count, 10) || 0) > 0) {
    await executor.query(
      "UPDATE inventory_items SET status = 'maintenance', updated_at = NOW() WHERE id = $1",
      [itemId]
    );
    return;
  }

  const damageRes = await executor.query(
    `
      SELECT COUNT(*) FROM damage_reports
      WHERE item_id = $1
        AND status IN ('Reported', 'Under Review', 'Maintenance Scheduled', 'In Progress', 'reported', 'under-review')
    `,
    [itemId]
  );
  if ((parseInt(damageRes.rows[0].count, 10) || 0) > 0) {
    await executor.query(
      "UPDATE inventory_items SET status = 'damaged', updated_at = NOW() WHERE id = $1",
      [itemId]
    );
    return;
  }

  const assignmentRes = await executor.query(
    `
      SELECT COUNT(*) FROM resource_assignments
      WHERE item_id = $1
        AND status IN ('Assigned', 'assigned', 'in-use', 'due-soon', 'overdue')
    `,
    [itemId]
  );
  if ((parseInt(assignmentRes.rows[0].count, 10) || 0) > 0) {
    await executor.query(
      "UPDATE inventory_items SET status = 'assigned', updated_at = NOW() WHERE id = $1",
      [itemId]
    );
    return;
  }

  await executor.query(
    "UPDATE inventory_items SET status = 'available', updated_at = NOW() WHERE id = $1",
    [itemId]
  );
}
