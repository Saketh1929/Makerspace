import { NextResponse } from "next/server";
import { isDbAvailable, query, getClient } from "@/lib/db";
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

async function restoreProjectAllocation(client: any, allocation: any) {
  const invRes = await client.query("SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE", [allocation.resource_id]);
  if (invRes.rows.length === 0) return;

  const item = invRes.rows[0];
  if (item.type === "tool-pool") {
    await client.query(`
      UPDATE inventory_items
      SET available_quantity = COALESCE(available_quantity, 0) + $1,
          allocated_quantity = GREATEST(COALESCE(allocated_quantity, 0) - $1, 0),
          updated_at = $2
      WHERE id = $3
    `, [allocation.quantity, new Date(), item.id]);
  } else if (item.type === "consumable") {
    await client.query(`
      UPDATE inventory_items
      SET quantity = COALESCE(quantity, 0) + $1,
          allocated_quantity = GREATEST(COALESCE(allocated_quantity, 0) - $1, 0),
          updated_at = $2
      WHERE id = $3
    `, [allocation.quantity, new Date(), item.id]);
  } else if (item.type === "asset") {
    await client.query(`
      UPDATE inventory_items
      SET status = 'available',
          allocated_quantity = GREATEST(COALESCE(allocated_quantity, 0) - 1, 0),
          updated_at = $1
      WHERE id = $2
    `, [new Date(), item.id]);
  }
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

async function syncProjectAllocations(client: any, projectId: string, allocations: unknown, allocatedByUserId: string | null) {
  const existingRes = await client.query(
    "SELECT * FROM project_allocations WHERE project_id = $1 AND COALESCE(allocation_status, 'allocated') != 'released'",
    [projectId]
  );

  for (const allocation of existingRes.rows) {
    await restoreProjectAllocation(client, allocation);
  }

  await client.query("DELETE FROM project_allocations WHERE project_id = $1", [projectId]);
  return applyProjectAllocations(client, projectId, allocations, allocatedByUserId);
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  const { id } = await params;

  try {
    const projectRes = await query(`
      SELECT
        p.*,
        lead_user.id AS lead_id,
        lead_user.name AS lead_name,
        lead_user.email AS lead_email
      FROM projects p
      LEFT JOIN users lead_user
        ON lead_user.id = p.lead_user_id
        OR (p.lead_user_id IS NULL AND lead_user.name = p.lead)
      WHERE p.id = $1
      LIMIT 1
    `, [id]);

    if (projectRes.rows.length === 0) {
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }

    const row = projectRes.rows[0];
    const project = {
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      status: row.status,
      progress: row.progress,
      resources: row.resources,
      teamMembers: row.team_members,
      alerts: row.alerts,
      lead: row.lead_name || row.lead,
      leadUserId: row.lead_id || row.lead_user_id || undefined,
      startDate: row.start_date,
      endDate: row.end_date,
    };

    const lead = row.lead_id
      ? {
          id: row.lead_id,
          name: row.lead_name,
          email: row.lead_email,
          initials: initials(row.lead_name),
        }
      : null;

    const membersRes = await query(`
      SELECT
        pm.user_id AS id,
        pm.role,
        u.name,
        u.email
      FROM project_members pm
      JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = $1
      ORDER BY CASE WHEN pm.role = 'lead' THEN 0 ELSE 1 END, u.name ASC
    `, [id]);

    const members = membersRes.rows.map((member) => ({
      id: member.id,
      name: member.name,
      role: member.role === "lead" ? "Project Lead" : "Project Member",
      email: member.email,
      initials: initials(member.name),
      isLead: member.id === project.leadUserId || member.role === "lead",
    }));

    const allocationsRes = await query(`
      SELECT
        pa.id,
        pa.resource_id,
        pa.resource_name,
        pa.quantity,
        pa.allocation_status,
        i.name AS inventory_name,
        i.category,
        i.type,
        i.status AS inventory_status
      FROM project_allocations pa
      LEFT JOIN inventory_items i ON i.id = pa.resource_id
      WHERE pa.project_id = $1
        AND COALESCE(pa.allocation_status, 'allocated') != 'released'
      ORDER BY COALESCE(pa.resource_name, i.name) ASC
    `, [id]);

    const allocations = allocationsRes.rows.map((allocation) => ({
      id: allocation.id,
      resourceId: allocation.resource_id,
      name: allocation.resource_name || allocation.inventory_name || "Unknown resource",
      category: allocation.category || allocation.type || "Inventory",
      quantity: allocation.quantity,
      usage: 100,
      status: "in-use",
      allocationStatus: allocation.allocation_status || "allocated",
    }));

    return NextResponse.json({
      project,
      lead,
      members,
      allocations,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  const input = await req.json();
  const { action, allocations } = input;
  const now = new Date();

  const userRes = await query("SELECT name FROM users WHERE id = $1 LIMIT 1", [auth.session.id]);
  const actorName = userRes.rows.length > 0 ? userRes.rows[0].name : "Unknown User";

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // 1. Fetch current project
      const projRes = await client.query("SELECT * FROM projects WHERE id = $1", [id]);
      if (projRes.rows.length === 0) {
        throw new Error("Project not found");
      }
      const proj = projRes.rows[0];

      // 2. Action: Allocate Resources to Project
      if (action === "allocate") {
        const appliedAllocations = await applyProjectAllocations(client, id, allocations, auth.session.id);
        const totalQty = appliedAllocations.reduce((sum, allocation) => sum + allocation.quantity, 0);
        await client.query("UPDATE projects SET resources = resources + $1 WHERE id = $2", [totalQty, id]);
        
        const actId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'project', 'Project Updated', $2, $3, $4, $5)
        `, [actId, `Resources allocated for ${proj.name}`, actorName, auth.session.id, now]);
      } 
      // 3. Action: Complete Project (Return reserved items!)
      else if (action === "complete") {
        if (proj.status === "completed") {
          await client.query("COMMIT");
          return NextResponse.json({ success: true });
        }

        await client.query("UPDATE projects SET status = 'completed', progress = 100 WHERE id = $1", [id]);

        // Find all active project allocations and return them!
        const allocsRes = await client.query(
          "SELECT * FROM project_allocations WHERE project_id = $1 AND COALESCE(allocation_status, 'allocated') != 'released'",
          [id]
        );
        
        for (const alloc of allocsRes.rows) {
          await restoreProjectAllocation(client, alloc);
        }
        await client.query("UPDATE project_allocations SET allocation_status = 'released' WHERE project_id = $1", [id]);

        // Reset project resources count to 0 (since they are returned)
        await client.query("UPDATE projects SET resources = 0 WHERE id = $1", [id]);

        // Create Notification
        const ntfId = `ntf-${Date.now()}`;
        await client.query(`
          INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
          VALUES ($1, NULL, 'maintenance', 'low', $2, $3, $4, FALSE, '/projects')
        `, [ntfId, `Project Completed: ${proj.name}`, `Resources returned to the general inventory pool.`, now]);

        const actId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'project', 'Project Completed', $2, $3, $4, $5)
        `, [actId, proj.name, actorName, auth.session.id, now]);
      } 
      // 4. Standard Edit Update
      else {
        const fields: string[] = [];
        const values: any[] = [];
        let index = 1;
        const mapping: Record<string, string> = {
          name: "name",
          description: "description",
          category: "category",
          progress: "progress",
          status: "status",
          lead: "lead",
          leadUserId: "lead_user_id",
          teamMembers: "team_members",
          resources: "resources",
          startDate: "start_date",
          endDate: "end_date",
        };

        for (const [key, value] of Object.entries(input)) {
          const columnName = mapping[key];
          if (columnName && value !== undefined) {
            fields.push(`${columnName} = $${index}`);
            values.push(value);
            index++;
          }
        }

        if (fields.length > 0) {
          values.push(id);
          await client.query(`
            UPDATE projects 
            SET ${fields.join(", ")}
            WHERE id = $${index}
          `, values);
        }

        if (Array.isArray(input.memberIds)) {
          const memberIds = uniqueMemberIds(input.memberIds, input.leadUserId || proj.lead_user_id);
          await client.query("DELETE FROM project_members WHERE project_id = $1", [id]);

          for (const userId of memberIds) {
            await client.query(`
              INSERT INTO project_members (id, project_id, user_id, role)
              VALUES ($1, $2, $3, $4)
              ON CONFLICT (project_id, user_id) DO NOTHING
            `, [
              `PM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              id,
              userId,
              userId === (input.leadUserId || proj.lead_user_id) ? "lead" : "member"
            ]);
          }
        }

        if (Array.isArray(input.allocations)) {
          const appliedAllocations = await syncProjectAllocations(client, id, input.allocations, auth.session.id);
          const totalQty = appliedAllocations.reduce((sum, allocation) => sum + allocation.quantity, 0);
          await client.query("UPDATE projects SET resources = $1 WHERE id = $2", [totalQty, id]);
        }
        
        const actId = `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await client.query(`
          INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
          VALUES ($1, 'project', 'Project Updated', $2, $3, $4, $5)
        `, [actId, proj.name, actorName, auth.session.id, now]);
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database project update failed:", err);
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
      await query("DELETE FROM projects WHERE id = $1", [id]);
      return NextResponse.json({ success: true });
    } catch (err: any) {
      return NextResponse.json({ success: false }, { status: 500 });
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
