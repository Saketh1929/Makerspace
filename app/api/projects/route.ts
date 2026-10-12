import { NextResponse } from "next/server";
import { query, getClient } from "@/lib/db";
import { requireAuthentication, requireApiRole } from "@/lib/auth/api-auth";

function uniqueMemberIds(memberIds: unknown, leadUserId?: unknown) {
  const ids = Array.isArray(memberIds)
    ? memberIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];

  if (typeof leadUserId === "string" && leadUserId.trim().length > 0) {
    ids.unshift(leadUserId);
  }

  return Array.from(new Set(ids));
}

function normalizeAllocations(allocations: unknown) {
  if (!Array.isArray(allocations)) return [];

  const byResource = new Map<string, { resourceId: string; resourceName?: string; quantity: number }>();
  for (const allocation of allocations) {
    const resourceId = allocation?.resourceId;
    const quantity = Number(allocation?.quantity ?? 1);

    if (typeof resourceId !== "string" || resourceId.trim().length === 0 || !Number.isFinite(quantity) || quantity <= 0) {
      continue;
    }

    const current = byResource.get(resourceId);
    byResource.set(resourceId, {
      resourceId,
      resourceName: typeof allocation?.resourceName === "string" ? allocation.resourceName : undefined,
      quantity: (current?.quantity || 0) + Math.floor(quantity),
    });
  }

  return Array.from(byResource.values());
}

async function applyProjectAllocations(client: any, projectId: string, allocations: unknown, allocatedByUserId: string | null) {
  const normalized = normalizeAllocations(allocations);

  for (const allocation of normalized) {
    const invRes = await client.query("SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE", [allocation.resourceId]);
    if (invRes.rows.length === 0) {
      throw new Error(`Resource not found in inventory: ${allocation.resourceId}`);
    }

    const item = invRes.rows[0];
    const available =
      item.type === "tool-pool"
        ? item.available_quantity || 0
        : item.type === "consumable"
          ? item.quantity || 0
          : item.status === "available"
            ? 1
            : 0;

    if (available < allocation.quantity) {
      throw new Error(`Insufficient available quantity for ${item.name}. Available: ${available}`);
    }

    const existingAllocRes = await client.query(
      `SELECT * FROM project_allocations
       WHERE project_id = $1 AND resource_id = $2 AND COALESCE(allocation_status, 'allocated') != 'released'
       LIMIT 1 FOR UPDATE`,
      [projectId, allocation.resourceId]
    );

    if (existingAllocRes.rows.length > 0) {
      await client.query(
        "UPDATE project_allocations SET quantity = quantity + $1, resource_name = $2 WHERE id = $3",
        [allocation.quantity, allocation.resourceName || item.name, existingAllocRes.rows[0].id]
      );
    } else {
      await client.query(`
        INSERT INTO project_allocations (
          id, project_id, resource_id, resource_name, quantity, allocated_by_user_id, allocated_by, allocated_at, allocation_status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'allocated')
      `, [
        `PALL-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        projectId,
        allocation.resourceId,
        allocation.resourceName || item.name,
        allocation.quantity,
        allocatedByUserId,
        "Admin",
        new Date(),
      ]);
    }

    if (item.type === "tool-pool") {
      await client.query(`
        UPDATE inventory_items
        SET available_quantity = available_quantity - $1,
            allocated_quantity = COALESCE(allocated_quantity, 0) + $1,
            updated_at = $2
        WHERE id = $3
      `, [allocation.quantity, new Date(), allocation.resourceId]);
    } else if (item.type === "consumable") {
      await client.query(`
        UPDATE inventory_items
        SET quantity = quantity - $1,
            allocated_quantity = COALESCE(allocated_quantity, 0) + $1,
            updated_at = $2
        WHERE id = $3
      `, [allocation.quantity, new Date(), allocation.resourceId]);
    } else if (item.type === "asset") {
      await client.query(`
        UPDATE inventory_items
        SET status = 'in-use',
            allocated_quantity = COALESCE(allocated_quantity, 0) + 1,
            updated_at = $1
        WHERE id = $2
      `, [new Date(), allocation.resourceId]);
    }
  }

  return normalized;
}

export async function GET() {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    const res = await query("SELECT * FROM projects ORDER BY name ASC");
    const mapped = res.rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      status: row.status,
      progress: row.progress,
      resources: row.resources,
      teamMembers: row.team_members,
      alerts: row.alerts,
      lead: row.lead,
      leadUserId: row.lead_user_id || undefined,
      startDate: row.start_date,
      endDate: row.end_date
    }));
    return NextResponse.json(mapped);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const input = await req.json();
  const id = input.id || `PRJ-${Date.now()}`;
  const memberIds = uniqueMemberIds(input.memberIds, input.leadUserId);

  const userRes = await query("SELECT name FROM users WHERE id = $1 LIMIT 1", [auth.session.id]);
  const actorName = userRes.rows.length > 0 ? userRes.rows[0].name : "Unknown User";

  const client = await getClient();
  try {
    await client.query("BEGIN");

    await client.query(`
        INSERT INTO projects (id, name, description, category, status, progress, lead, lead_user_id, start_date, end_date, team_members, resources)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [
        id,
        input.name,
        input.description,
        input.category,
        input.status || 'planning',
        input.progress || 0,
        input.lead,
        input.leadUserId || null,
        input.startDate,
        input.endDate,
        memberIds.length > 0 ? memberIds.length : input.teamMembers ?? 1,
        input.resources ?? 0
      ]);

    for (const userId of memberIds) {
      await client.query(`
        INSERT INTO project_members (id, project_id, user_id, role)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (project_id, user_id) DO NOTHING
      `, [
        `PM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        id,
        userId,
        userId === input.leadUserId ? "lead" : "member"
      ]);
    }

    const allocations = await applyProjectAllocations(client, id, input.allocations, auth.session.id);
    if (allocations.length > 0) {
      const totalQty = allocations.reduce((sum, allocation) => sum + allocation.quantity, 0);
      await client.query("UPDATE projects SET resources = $1 WHERE id = $2", [totalQty, id]);
    }

    const actId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await client.query(`
      INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
      VALUES ($1, 'project', 'Project Created', $2, $3, $4, $5)
    `, [actId, input.name, actorName, auth.session.id, new Date()]);

    await client.query("COMMIT");

    const created = {
      id,
      name: input.name,
      description: input.description,
      category: input.category,
      status: input.status || "planning",
      progress: input.progress || 0,
      resources: allocations.length > 0 ? allocations.reduce((sum, allocation) => sum + allocation.quantity, 0) : input.resources ?? 0,
      teamMembers: memberIds.length > 0 ? memberIds.length : input.teamMembers ?? 1,
      alerts: 0,
      lead: input.lead,
      leadUserId: input.leadUserId,
      startDate: input.startDate,
      endDate: input.endDate
    };

    return NextResponse.json(created);
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
