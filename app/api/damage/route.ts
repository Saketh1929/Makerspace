import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { syncInventoryItemStatus } from "@/lib/inventory-status";
import { requireAuthentication } from "@/lib/auth/api-auth";

export async function GET() {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    let reportsRes;
    if (auth.session.role === "admin" || auth.session.role === "super-admin") {
      reportsRes = await query("SELECT * FROM damage_reports ORDER BY reported_date DESC");
    } else {
      reportsRes = await query("SELECT * FROM damage_reports WHERE reported_by_id = $1 ORDER BY reported_date DESC", [auth.session.id]);
    }
    const reports = [];

      for (const row of reportsRes.rows) {
        const commentsRes = await query("SELECT * FROM damage_comments WHERE report_id = $1 ORDER BY timestamp ASC", [row.id]);
        
        reports.push({
          id: row.id,
          reportNumber: row.report_number,
          equipmentName: row.equipment_name,
          category: row.category,
          severity: row.severity,
          description: row.description,
          status: row.status,
          reportedBy: {
            id: row.reported_by_id,
            name: row.reported_by_name,
            email: row.reported_by_email,
            department: row.reported_by_dept
          },
          reportedDate: new Date(row.reported_date),
          updatedDate: new Date(row.updated_date),
          reviewedDate: row.reviewed_date ? new Date(row.reviewed_date) : undefined,
          resolvedDate: row.resolved_date ? new Date(row.resolved_date) : undefined,
          additionalComments: row.additional_comments || undefined,
          comments: commentsRes.rows.map((comment) => ({
            id: comment.id,
            author: comment.author,
            message: comment.message,
            timestamp: new Date(comment.timestamp),
            system: comment.system
          }))
        });
      }
    return NextResponse.json(reports);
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
  const reporter = userRes.rows[0];

  const input = await req.json();
  const now = new Date();
  const id = `DMG-${Date.now()}`;
  const reportNumber = `DMG-${now.getFullYear()}-${String(Date.now()).slice(-4)}`;

  const client = await getClient();
  try {
    await client.query("BEGIN");

      // Lookup inventory item
      const invRes = await client.query("SELECT * FROM inventory_items WHERE name ILIKE $1", [input.equipmentName]);
      const itemId = invRes.rows.length > 0 ? invRes.rows[0].id : null;

      // Insert damage report
      await client.query(`
        INSERT INTO damage_reports (
          id, report_number, item_id, equipment_name, category, severity, description, status,
          reported_by_id, reported_by_name, reported_by_email, reported_by_dept,
          reported_date, updated_date, additional_comments
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'reported', $8, $9, $10, $11, $12, $13, $14)
      `, [
        id, reportNumber, itemId, input.equipmentName, input.category, input.severity, input.description,
        auth.session.id, reporter.name, reporter.email, reporter.department,
        now, now, input.additionalComments || null
      ]);

      // If additional comments present, insert initial comment
      if (input.additionalComments?.trim()) {
        const commentId = `c-${Date.now()}`;
        await client.query(`
          INSERT INTO damage_comments (id, report_id, author, message, timestamp, system)
          VALUES ($1, $2, $3, $4, $5, FALSE)
        `, [commentId, id, reporter.name, input.additionalComments.trim(), now]);
      }

      // Sync inventory item
      if (invRes.rows.length > 0) {
        const item = invRes.rows[0];
        if (item.type === "asset") {
          await syncInventoryItemStatus(item.id, client);
        } else if (item.type === "tool-pool") {
          const newAvail = Math.max(0, (item.available_quantity || 0) - 1);
          const newDmg = (item.damaged_quantity || 0) + 1;
          await client.query("UPDATE inventory_items SET available_quantity = $1, damaged_quantity = $2, updated_at = $3 WHERE id = $4", [newAvail, newDmg, now, item.id]);
        }
      }

      // Add Admin Notification
      const ntfId = `ntf-${Date.now()}`;
      await client.query(`
        INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
        VALUES ($1, NULL, 'damage', $2, $3, $4, $5, FALSE, '/dashboard')
      `, [
        ntfId, input.severity === "severe" ? "critical" : "high",
        `New Damage Report: ${input.equipmentName}`,
        `${input.reportedBy.name} reported ${input.severity} severity damage.`,
        now
      ]);

      // Add Activity Log
      const actId = `act-${Date.now()}`;
      await client.query(`
        INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
        VALUES ($1, 'damage', 'Damage Reported', $2, $3, $4, $5)
      `, [actId, `${input.equipmentName} - ${input.severity} severity`, reporter.name, auth.session.id, now]);

      await client.query("COMMIT");

      const created = {
        id,
        reportNumber,
        equipmentName: input.equipmentName,
        category: input.category,
        severity: input.severity,
        description: input.description,
        status: "reported",
        reportedBy: {
          id: auth.session.id,
          name: reporter.name,
          email: reporter.email,
          department: reporter.department
        },
        reportedDate: now,
        updatedDate: now,
        additionalComments: input.additionalComments || undefined,
        comments: input.additionalComments?.trim() ? [{
          id: `c-${Date.now()}`,
          author: reporter.name,
          message: input.additionalComments.trim(),
          timestamp: now
        }] : []
      };

    return NextResponse.json(created);
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
