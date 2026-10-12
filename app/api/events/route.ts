import { NextResponse } from "next/server";
import { getClient, initDb, isDbAvailable, query } from "@/lib/db";
import { getApiSession, requireAuthentication, requireApiRole } from "@/lib/auth/api-auth";

function mapEvent(row: any, allocations: any[] = [], registrationCount = 0, isUserRegistered = false) {
  return {
    id: row.id,
    eventNumber: row.event_number,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    location: row.location,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
      department: row.organizer_dept,
    },
    expectedAttendees: registrationCount,
    maxAttendees: row.max_attendees,
    allocations,
    isRegistered: isUserRegistered,
  };
}

async function requireDb() {
  await initDb();

  if (!isDbAvailable()) {
    return NextResponse.json(
      {
        success: false,
        error: "PostgreSQL is required for events and is not connected.",
      },
      { status: 503 }
    );
  }

  return null;
}

export async function GET() {
  const dbError = await requireDb();
  if (dbError) return dbError;

  try {
    const auth = await requireAuthentication();
    if (auth.response) return auth.response;
    const session = auth.session;
    const userId = session.id;

    let userRegIds: string[] = [];
    if (userId) {
      const regs = await query("SELECT event_id FROM event_registrations WHERE user_id = $1 AND status = 'confirmed'", [userId]);
      userRegIds = regs.rows.map(r => r.event_id);
    }

    const eventsRes = await query("SELECT * FROM events ORDER BY start_date ASC");
    const events = [];

    for (const row of eventsRes.rows) {
      const [allocsRes, regsRes] = await Promise.all([
        query("SELECT * FROM event_allocations WHERE event_id = $1", [row.id]),
        query(
          "SELECT COUNT(*) FROM event_registrations WHERE event_id = $1 AND status = 'confirmed'",
          [row.id]
        ),
      ]);

      const allocations = allocsRes.rows.map((alloc: any) => ({
        id: alloc.id,
        resourceId: alloc.resource_id,
        resourceName: alloc.resource_name,
        quantity: alloc.quantity,
      }));

      events.push(
        mapEvent(row, allocations, parseInt(regsRes.rows[0].count, 10) || 0, userRegIds.includes(row.id))
      );
    }

    return NextResponse.json(events);
  } catch (err: any) {
    console.error("Database query failed for events:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const dbError = await requireDb();
  if (dbError) return dbError;

  const input = await req.json();
  const now = new Date();
  const id = input.id || `EVT-${Date.now()}`;

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const countRes = await client.query(
      "SELECT COUNT(*) FROM events WHERE event_number LIKE $1",
      [`EVT-${now.getFullYear()}-%`]
    );
    const eventNumber = `EVT-${now.getFullYear()}-${String(
      (parseInt(countRes.rows[0].count, 10) || 0) + 1
    ).padStart(3, "0")}`;

    await client.query(
      `
        INSERT INTO events (
          id, event_number, title, description, category, status, start_date, end_date,
          location, organizer_id, organizer_name, organizer_email, organizer_dept,
          expected_attendees, max_attendees
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 0, $14)
      `,
      [
        id,
        eventNumber,
        input.title,
        input.description,
        input.category,
        input.status,
        input.startDate,
        input.endDate,
        input.location,
        input.organizer?.id || "system-admin",
        input.organizer?.name || "System Admin",
        input.organizer?.email || "admin@makerspace.io",
        input.organizer?.department || "Administration",
        input.maxAttendees,
      ]
    );

    await client.query(
      `
        INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
        VALUES ($1, NULL, 'event', 'medium', $2, $3, $4, FALSE, $5)
      `,
      [
        `ntf-${Date.now()}`,
        `New Event Created: ${input.title}`,
        `${input.title} was created and is ready for resource allocation.`,
        now,
        `/events/${id}`,
      ]
    );

    await client.query(
      `
        INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
        VALUES ($1, 'event', 'Event Created', $2, $3, $4, $5)
      `,
      [
        `act-${Date.now()}`,
        `[Event ID: ${id}] Event created: ${input.title}`,
        input.organizer?.name || "System Admin",
        input.organizer?.id || "system-admin",
        now,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      mapEvent(
        {
          id,
          event_number: eventNumber,
          title: input.title,
          description: input.description,
          category: input.category,
          status: input.status,
          start_date: input.startDate,
          end_date: input.endDate,
          location: input.location,
          organizer_id: input.organizer?.id || "system-admin",
          organizer_name: input.organizer?.name || "System Admin",
          organizer_email: input.organizer?.email || "admin@makerspace.io",
          organizer_dept: input.organizer?.department || "Administration",
          max_attendees: input.maxAttendees,
        },
        [],
        0
      )
    );
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("Database event create failed:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
