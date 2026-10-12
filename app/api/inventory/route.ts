import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireApiRole } from "@/lib/auth/api-auth";

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        i.*,
        COALESCE((
          SELECT SUM(ra.quantity) 
          FROM resource_assignments ra 
          WHERE ra.item_id = i.id 
            AND ra.status != 'returned'
        ), 0)::integer as active_assignments_qty,
        COALESCE((
          SELECT SUM(ea.quantity - COALESCE(ea.returned_quantity, 0)) 
          FROM event_allocations ea
          WHERE ea.resource_id = i.id
            AND ea.allocation_status != 'released'
        ), 0)::integer as active_allocations_qty,
        COALESCE((
          SELECT SUM(pa.quantity)
          FROM project_allocations pa
          WHERE pa.resource_id = i.id
            AND pa.allocation_status != 'released'
        ), 0)::integer as active_project_allocations_qty,
        COALESCE((
          SELECT COUNT(*) 
          FROM maintenance_tasks mt 
          WHERE mt.item_id = i.id 
            AND mt.status NOT IN ('Completed', 'Returned To Inventory')
        ), 0)::integer as active_maintenance_qty
      FROM inventory_items i
      ORDER BY i.id ASC
    `);

    const items = res.rows.map((row: any) => {
      const activeAssignments = row.active_assignments_qty || 0;
      const activeAllocations = row.active_allocations_qty || 0;
      const activeProjectAllocations = row.active_project_allocations_qty || 0;
      const activeMaintenance = row.active_maintenance_qty || 0;

      // Available quantity logic:
      let calculatedAvailable = 0;
      if (row.type === "asset") {
        calculatedAvailable = (row.status === "available" && activeAssignments === 0 && activeAllocations === 0 && activeProjectAllocations === 0 && activeMaintenance === 0) ? 1 : 0;
      } else if (row.type === "consumable") {
        calculatedAvailable = Math.max(0, (row.quantity || 0) - activeAllocations - activeProjectAllocations - activeMaintenance);
      } else if (row.type === "tool-pool") {
        calculatedAvailable = Math.max(0, (row.total_quantity || 0) - activeAssignments - activeAllocations - activeProjectAllocations - activeMaintenance);
      }

      const item: any = {
        id: row.id,
        name: row.name,
        type: row.type,
        category: row.category,
        status: row.status,
        location: row.location,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        allocatedQuantity: row.allocated_quantity || 0,
        availableQuantity: calculatedAvailable,
      };

      if (row.type === "asset") {
        item.assetId = row.asset_id;
        item.qrCode = row.qr_code;
        item.warranty = row.warranty;
        item.serialNumber = row.serial_number;
        item.purchaseDate = row.purchase_date;
      } else if (row.type === "consumable") {
        item.quantity = row.quantity;
        item.unit = row.unit;
        item.threshold = row.threshold;
        item.reorderLevel = row.reorder_level;
      } else if (row.type === "tool-pool") {
        item.totalQuantity = row.total_quantity;
        item.availableQuantity = calculatedAvailable;
        item.damagedQuantity = row.damaged_quantity;
      }
      return item;
    });
    return NextResponse.json(items);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const input = await req.json();
  const now = new Date();

  try {
    await query(`
        INSERT INTO inventory_items (
          id, name, type, category, status, location,
          asset_id, qr_code, warranty, serial_number, purchase_date,
          quantity, unit, threshold, reorder_level,
          total_quantity, available_quantity, allocated_quantity, damaged_quantity,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15,
          $16, $17, $18, $19,
          $20, $21
        )
      `, [
        input.id, input.name, input.type, input.category || input.type, input.status || "available", input.location,
        input.assetId || null, input.qrCode || null, input.warranty || null, input.serialNumber || null, input.purchaseDate || null,
        input.quantity !== undefined ? input.quantity : null, input.unit || null, input.threshold !== undefined ? input.threshold : null, input.reorderLevel !== undefined ? input.reorderLevel : null,
        input.totalQuantity !== undefined ? input.totalQuantity : null, input.availableQuantity !== undefined ? input.availableQuantity : null, input.allocatedQuantity || 0, input.damagedQuantity !== undefined ? input.damagedQuantity : null,
        now, now
      ]);

    return NextResponse.json({ success: true, item: input });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
