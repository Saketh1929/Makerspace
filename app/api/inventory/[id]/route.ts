import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireApiRole } from "@/lib/auth/api-auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const { id } = await params;
  const updates = await req.json();
  const now = new Date();

  try {
      // Formulate dynamic SQL query based on keys in updates
      const fields: string[] = [];
      const values: any[] = [];
      let index = 1;

      // Mapping rules: camelCase to snake_case
      const mapping: Record<string, string> = {
        name: "name",
        type: "type",
        status: "status",
        location: "location",
        assetId: "asset_id",
        qrCode: "qr_code",
        warranty: "warranty",
        serialNumber: "serial_number",
        purchaseDate: "purchase_date",
        quantity: "quantity",
        unit: "unit",
        threshold: "threshold",
        reorderLevel: "reorder_level",
        totalQuantity: "total_quantity",
        availableQuantity: "available_quantity",
        damagedQuantity: "damaged_quantity",
        allocatedQuantity: "allocated_quantity",
        category: "category",
      };

      for (const [key, val] of Object.entries(updates)) {
        const columnName = mapping[key];
        if (columnName) {
          fields.push(`${columnName} = $${index}`);
          values.push(val);
          index++;
        }
      }

      if (fields.length > 0) {
        fields.push(`updated_at = $${index}`);
        values.push(now);
        index++;

        values.push(id);
        const queryText = `
          UPDATE inventory_items 
          SET ${fields.join(", ")}
          WHERE id = $${index}
        `;

        await query(queryText, values);
      }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const { id } = await params;

  try {
    const checkRes = await query(`
      SELECT 
        (SELECT COUNT(*) FROM resource_assignments WHERE item_id = $1) as assignments_count,
        (SELECT COUNT(*) FROM request_items WHERE item_id = $1) as requests_count,
        (SELECT COUNT(*) FROM event_allocations WHERE resource_id = $1) as event_allocs_count,
        (SELECT COUNT(*) FROM project_allocations WHERE resource_id = $1) as project_allocs_count,
        (SELECT COUNT(*) FROM maintenance_tasks WHERE item_id = $1) as maintenance_count
    `, [id]);

    const counts = checkRes.rows[0];
    const totalRelations = 
      (parseInt(counts.assignments_count, 10) || 0) +
      (parseInt(counts.requests_count, 10) || 0) +
      (parseInt(counts.event_allocs_count, 10) || 0) +
      (parseInt(counts.project_allocs_count, 10) || 0) +
      (parseInt(counts.maintenance_count, 10) || 0);

    if (totalRelations > 0) {
      // Archive instead of physical delete!
      await query("UPDATE inventory_items SET status = 'archived', updated_at = NOW() WHERE id = $1", [id]);
      return NextResponse.json({ success: true, archived: true });
    } else {
      // Physical delete
      await query("DELETE FROM inventory_items WHERE id = $1", [id]);
      return NextResponse.json({ success: true });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
