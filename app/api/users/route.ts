import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { allPermissions } from "@/components/users/user-permissions";
import { TimelineEvent } from "@/components/users/user-types";
import { requireApiRole } from "@/lib/auth/api-auth";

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

export async function GET() {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  try {
      // 1. Fetch all users
      const usersRes = await query("SELECT * FROM users ORDER BY created_at ASC");
      const users = [];

      for (const row of usersRes.rows) {
        const userId = row.id;

        // Fetch total/approved requests counts
        const reqCountRes = await query(`
          SELECT 
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE status = 'approved') as approved
          FROM requests 
          WHERE requested_by_id = $1
        `, [userId]);

        const totalRequests = parseInt(reqCountRes.rows[0].total) || 0;
        const approvedRequests = parseInt(reqCountRes.rows[0].approved) || 0;

        // Fetch activity logs
        const actLogsRes = await query("SELECT * FROM activity_logs WHERE user_id = $1 ORDER BY timestamp DESC LIMIT 10", [userId]);
        const activityLogs = actLogsRes.rows.map((log) => ({
          id: log.id,
          action: log.title,
          description: log.description,
          timestamp: new Date(log.timestamp),
          module: log.type
        }));

        // Fetch assigned resources
        const asgRes = await query("SELECT * FROM resource_assignments WHERE assigned_to_id = $1 ORDER BY start_date DESC", [userId]);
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
        `, [userId]);
        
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
            id: `reg-${userId}`,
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

        users.push({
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
        });
      }

    return NextResponse.json(users);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireApiRole(["super-admin"]);
  if (auth.response) return auth.response;

  const input = await req.json();
  const id = input.id || `USR-${Date.now()}`;
  const now = new Date();

  try {
    await query(`
        INSERT INTO users (id, name, email, role, department, avatar, status, phone, bio, skills, created_at, last_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [
        id, input.name, input.email, input.role || "user", input.department || "General",
        input.avatar || null, input.status || "active", input.phone || null, input.bio || null,
        input.skills ? input.skills.join(",") : null, now, now
      ]);

    return NextResponse.json({
      success: true,
      user: {
        ...input,
        id,
        joinDate: now,
        lastActive: now,
        permissions: generatePermissions(input.role || "user"),
        activityLogs: [],
        assignedResources: [],
        eventParticipations: [],
        projects: [],
        timeline: [],
        totalRequests: 0,
        approvedRequests: 0
      }
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
