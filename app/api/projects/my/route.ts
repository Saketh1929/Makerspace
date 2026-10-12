import { NextResponse } from "next/server";
import { requireAuthentication } from "@/lib/auth/api-auth";
import { query } from "@/lib/db";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export async function GET() {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    const projectsRes = await query(
      `
        SELECT DISTINCT
          p.id,
          p.name,
          p.description,
          p.category,
          p.status,
          p.progress,
          p.start_date,
          p.end_date,
          p.lead,
          p.lead_user_id
        FROM projects p
        LEFT JOIN project_members pm ON pm.project_id = p.id
        WHERE p.lead_user_id = $1 OR pm.user_id = $1
        ORDER BY p.name ASC
      `,
      [auth.session.id]
    );

    const projects = [];

    for (const project of projectsRes.rows) {
      const membersRes = await query(
        `
          SELECT
            pm.user_id AS id,
            pm.role,
            u.name,
            u.email,
            u.avatar
          FROM project_members pm
          JOIN users u ON u.id = pm.user_id
          WHERE pm.project_id = $1
          ORDER BY CASE WHEN pm.role = 'lead' THEN 0 ELSE 1 END, u.name ASC
        `,
        [project.id]
      );

      const resourcesRes = await query(
        `
          SELECT
            pa.id,
            pa.resource_id,
            pa.resource_name,
            pa.quantity,
            i.name AS inventory_name
          FROM project_allocations pa
          LEFT JOIN inventory_items i ON i.id = pa.resource_id
          WHERE pa.project_id = $1
            AND COALESCE(pa.allocation_status, 'allocated') != 'released'
          ORDER BY COALESCE(pa.resource_name, i.name) ASC
        `,
        [project.id]
      );

      projects.push({
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        progress: project.progress,
        startDate: project.start_date,
        dueDate: project.end_date,
        teamMembers: membersRes.rows.map((member) => ({
          id: member.id,
          name: member.name,
          role: member.role === "lead" ? "Project Lead" : "Member",
          avatar: member.avatar || undefined,
          initials: initials(member.name),
        })),
        resources: resourcesRes.rows.map((resource) => ({
          id: resource.id,
          name: resource.resource_name || resource.inventory_name || "Unknown resource",
          quantity: resource.quantity,
          status: "in-use",
        })),
        tasks: {
          total: 0,
          completed: 0,
        },
      });
    }

    return NextResponse.json(projects);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
