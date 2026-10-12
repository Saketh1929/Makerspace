import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { allPermissions } from "@/components/users/user-permissions";
import { TimelineEvent } from "@/components/users/user-types";
import { requireApiRole, requireOwnershipOrRole } from "@/lib/auth/api-auth";

function generatePermissions(role: string) {
  const permissions: Record<string, boolean> = {};
  allPermissions.forEach((perm) => {
    if (role === "super-admin") {
      permissions[perm.id] = true;
    } else if (role === "admin") {
      permissions[perm.id] = !perm.id.includes("users.manage") && !perm.id.includes("settings.edit");
    } else {
      permissions[perm.id] = perm.id.includes(".view") || perm.id.includes(".create");
    }
  });
  return permissions;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireOwnershipOrRole(id, ["admin", "super-admin"]);
  if (auth.response) return auth.response;

  try {
      const usersRes = await query("SELECT * FROM users WHERE id = $1", [id]);
      if (usersRes.rows.length === 0) {
        return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
      }

      const row = usersRes.rows[0];

      // Fetch requests counts
      const reqCountRes = await query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'approved') as approved
        FROM requests 
        WHERE requested_by_id = $1
      `, [id]);

      const totalRequests = parseInt(reqCountRes.rows[0].total) || 0;
      const approvedRequests = parseInt(reqCountRes.rows[0].approved) || 0;

      // Fetch activity logs
      const actLogsRes = await query("SELECT * FROM activity_logs WHERE user_id = $1 ORDER BY timestamp DESC LIMIT 20", [id]);
      const activityLogs = actLogsRes.rows.map((log) => ({
        id: log.id,
        action: log.title,
        description: log.description,
        timestamp: new Date(log.timestamp),
        module: log.type
      }));

      // Fetch assigned resources
      const asgRes = await query("SELECT * FROM resource_assignments WHERE assigned_to_id = $1 ORDER BY start_date DESC", [id]);
      const assignedResources = asgRes.rows.map((asg) => ({
        id: asg.id,
        name: asg.item_name,
        type: asg.item_type,
        assignedDate: new Date(asg.start_date),
        returnDate: asg.end_date ? new Date(asg.end_date) : undefined,
        status: asg.status
      }));

      // Fetch event participations
      const evtsRes = await query(`
        SELECT er.*, e.title as event_title, e.start_date as event_start_date 
        FROM event_registrations er 
        JOIN events e ON er.event_id = e.id 
        WHERE er.user_id = $1 
        ORDER BY er.registered_at DESC
      `, [id]);
      
      const eventParticipations = evtsRes.rows.map((evt) => ({
        id: evt.id,
        eventName: evt.event_title,
        eventDate: new Date(evt.event_start_date),
        role: "participant" as const,
        status: evt.status as "registered" | "attended" | "cancelled"
      }));

      // Fetch projects
      const projRes = await query("SELECT * FROM projects WHERE lead = $1 ORDER BY name ASC", [row.name]);
      const projects = projRes.rows.map((p) => ({
        id: p.id,
        name: p.name,
        role: "lead" as const,
        status: p.status as "active" | "completed" | "on-hold",
        startDate: new Date(p.start_date),
        endDate: p.end_date ? new Date(p.end_date) : undefined
      }));

      // Construct timeline
      const timeline: TimelineEvent[] = [
        {
          id: `reg-${id}`,
          type: "registration",
          title: "Joined Makerspace",
          description: "Account registered successfully",
          timestamp: new Date(row.created_at)
        }
      ];

      activityLogs.forEach((log) => {
        timeline.push({
          id: `tl-act-${log.id}`,
          type: "activity" as const,
          title: log.action,
          description: log.description,
          timestamp: log.timestamp
        });
      });

      const user = {
        id: row.id,
        name: row.name,
        email: row.email,
        avatar: row.avatar || undefined,
        role: row.role,
        status: row.status || "active",
        department: row.department,
        phone: row.phone || undefined,
        joinDate: new Date(row.created_at),
        lastActive: new Date(row.last_active || row.created_at),
        permissions: generatePermissions(row.role),
        activityLogs,
        assignedResources,
        eventParticipations,
        projects,
        timeline: timeline.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()),
        totalRequests,
        approvedRequests,
        bio: row.bio || undefined,
        skills: row.skills ? row.skills.split(",").filter(Boolean) : []
      };

    return NextResponse.json(user);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireOwnershipOrRole(id, ["super-admin"]);
  if (auth.response) return auth.response;

  const updates = await req.json();
  const now = new Date();

  if (auth.session.role !== "super-admin") {
    if (updates.role !== undefined || updates.status !== undefined) {
      return NextResponse.json({ success: false, error: "Forbidden: Cannot change role or status." }, { status: 403 });
    }
  }

  try {
    const fields: string[] = [];
      const values: any[] = [];
      let index = 1;

      const mapping: Record<string, string> = {
        name: "name",
        email: "email",
        role: "role",
        status: "status",
        department: "department",
        avatar: "avatar",
        phone: "phone",
        bio: "bio",
      };

      let statusChanged = false;
      for (const [key, val] of Object.entries(updates)) {
        const columnName = mapping[key];
        if (columnName) {
          if (key === "status") {
            statusChanged = true;
          }
          fields.push(`${columnName} = $${index}`);
          values.push(val);
          index++;
        }
      }

      if (statusChanged) {
        fields.push("session_version = session_version + 1");
      }

      if (updates.skills !== undefined) {
        fields.push(`skills = $${index}`);
        values.push(Array.isArray(updates.skills) ? updates.skills.join(",") : updates.skills);
        index++;
      }

      if (fields.length > 0) {
        fields.push(`last_active = $${index}`);
        values.push(now);
        index++;

        values.push(id);
        const queryText = `
          UPDATE users 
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
  const auth = await requireApiRole(["super-admin"]);
  if (auth.response) return auth.response;

  const { id } = await params;

  try {
    await query("DELETE FROM users WHERE id = $1", [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
