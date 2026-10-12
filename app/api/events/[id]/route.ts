import { NextResponse } from "next/server";
import { getClient, initDb, isDbAvailable, query } from "@/lib/db";
import { getApiSession, requireAuthentication, requireApiRole } from "@/lib/auth/api-auth";

function mapEvent(row: any, allocations: any[], registrationCount: number, isUserRegistered = false) {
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
        error: "PostgreSQL is required for event details and is not connected.",
      },
      { status: 503 }
    );
  }

  return null;
}

async function insertActivity(
  client: any,
  id: string,
  title: string,
  description: string,
  userName: string,
  userId: string | null,
  type = "event"
) {
  await client.query(
    `
      INSERT INTO activity_logs (id, type, title, description, user_name, user_id, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `,
    [
      `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      `[Event ID: ${id}] ${description}`,
      userName,
      userId,
      new Date(),
    ]
  );
}

async function insertNotification(
  client: any,
  userId: string | null,
  priority: "low" | "medium" | "high",
  title: string,
  description: string,
  actionUrl: string
) {
  await client.query(
    `
      INSERT INTO notifications (id, user_id, category, priority, title, description, timestamp, read, action_url)
      VALUES ($1, $2, 'event', $3, $4, $5, $6, FALSE, $7)
    `,
    [
      `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      priority,
      title,
      description,
      new Date(),
      actionUrl,
    ]
  );
}

async function restoreAllocationToInventory(client: any, allocation: any) {
  const invRes = await client.query(
    "SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE",
    [allocation.resource_id]
  );
  if (invRes.rows.length === 0) return;

  const item = invRes.rows[0];
  if (item.type === "tool-pool") {
    await client.query(
      `
        UPDATE inventory_items
        SET available_quantity = COALESCE(available_quantity, 0) + $1,
            allocated_quantity = GREATEST(COALESCE(allocated_quantity, 0) - $1, 0),
            updated_at = $2
        WHERE id = $3
      `,
      [allocation.quantity, new Date(), item.id]
    );
  } else if (item.type === "consumable") {
    await client.query(
      `
        UPDATE inventory_items
        SET quantity = COALESCE(quantity, 0) + $1,
            allocated_quantity = GREATEST(COALESCE(allocated_quantity, 0) - $1, 0),
            updated_at = $2
        WHERE id = $3
      `,
      [allocation.quantity, new Date(), item.id]
    );
  } else if (item.type === "asset") {
    await client.query(
      `
        UPDATE inventory_items
        SET status = 'available',
            allocated_quantity = GREATEST(COALESCE(allocated_quantity, 0) - 1, 0),
            updated_at = $1
        WHERE id = $2
      `,
      [new Date(), item.id]
    );
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const dbError = await requireDb();
  if (dbError) return dbError;

  const { id } = await params;

  try {
    const auth = await requireAuthentication();
    if (auth.response) return auth.response;
    const session = auth.session;
    const userId = session.id;

    const eventRes = await query("SELECT * FROM events WHERE id = $1", [id]);
    if (eventRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "Event not found" },
        { status: 404 }
      );
    }

    const [regsRes, allocsRes, logsRes] = await Promise.all([
      query(
        "SELECT * FROM event_registrations WHERE event_id = $1 ORDER BY registered_at DESC",
        [id]
      ),
      query("SELECT * FROM event_allocations WHERE event_id = $1", [id]),
      query(
        "SELECT * FROM activity_logs WHERE description LIKE $1 ORDER BY timestamp DESC",
        [`%[Event ID: ${id}]%`]
      ),
    ]);

    const registrations = regsRes.rows.map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      name: r.user_name,
      email: r.email,
      department: r.department,
      registeredAt: r.registered_at,
      status: r.status,
    }));

    const allocations = allocsRes.rows.map((alloc: any) => ({
      id: alloc.id,
      resourceId: alloc.resource_id,
      resourceName: alloc.resource_name,
      quantity: alloc.quantity,
    }));

    const activityLogs = logsRes.rows.map((log: any) => ({
      id: log.id,
      type: log.type,
      title: log.title,
      description: log.description,
      userName: log.user_name,
      userId: log.user_id,
      timestamp: log.timestamp,
    }));

    const isUserRegistered = userId ? registrations.some((r) => r.userId === userId) : false;

    return NextResponse.json({
      success: true,
      event: mapEvent(eventRes.rows[0], allocations, registrations.length, isUserRegistered),
      registrations,
      allocations,
      activityLogs,
    });
  } catch (err: any) {
    console.error("Database query event detail failed:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  const dbError = await requireDb();
  if (dbError) return dbError;

  const { id } = await params;
  const input = await req.json();
  
  if (input.action !== "register" && input.action !== "cancel") {
    if (auth.session.role !== "admin" && auth.session.role !== "super-admin") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
  }
  const {
    action,
    userId,
    userName,
    email,
    department,
    status,
    resourceId,
    quantity,
    allocationId,
  } = input;
  const now = new Date();

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const eventRes = await client.query("SELECT * FROM events WHERE id = $1", [
      id,
    ]);
    if (eventRes.rows.length === 0) {
      throw new Error("Event not found");
    }
    const event = eventRes.rows[0];

    if (action === "allocate") {
      const qty = parseInt(quantity, 10) || 0;
      if (qty <= 0) throw new Error("Quantity must be greater than zero");

      const invRes = await client.query(
        "SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE",
        [resourceId]
      );
      if (invRes.rows.length === 0) {
        throw new Error("Resource not found in inventory");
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

      if (available < qty) {
        await insertNotification(
          client,
          null,
          "high",
          `Event Resource Conflict: ${event.title}`,
          `${item.name} has ${available} available, but ${qty} was requested.`,
          `/events/${id}`
        );
        await client.query("COMMIT");
        return NextResponse.json(
          {
            success: false,
            error: `Insufficient available quantity for ${item.name}. Available: ${available}`,
          },
          { status: 400 }
        );
      }

      const allocId = `ALL-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      await client.query(
        `
          INSERT INTO event_allocations (id, event_id, resource_id, resource_name, quantity)
          VALUES ($1, $2, $3, $4, $5)
        `,
        [allocId, id, resourceId, item.name, qty]
      );

      if (item.type === "tool-pool") {
        await client.query(
          `
            UPDATE inventory_items
            SET available_quantity = available_quantity - $1,
                allocated_quantity = COALESCE(allocated_quantity, 0) + $1,
                updated_at = $2
            WHERE id = $3
          `,
          [qty, now, resourceId]
        );
      } else if (item.type === "consumable") {
        await client.query(
          `
            UPDATE inventory_items
            SET quantity = quantity - $1,
                allocated_quantity = COALESCE(allocated_quantity, 0) + $1,
                updated_at = $2
            WHERE id = $3
          `,
          [qty, now, resourceId]
        );
      } else if (item.type === "asset") {
        await client.query(
          `
            UPDATE inventory_items
            SET status = 'in-use',
                allocated_quantity = COALESCE(allocated_quantity, 0) + 1,
                updated_at = $1
            WHERE id = $2
          `,
          [now, resourceId]
        );
      }

      await insertActivity(
        client,
        id,
        "Resource Allocated",
        `Allocated ${qty} unit(s) of ${item.name}`,
        input.actorName || "Admin",
        input.actorId || null
      );
    } else if (action === "deallocate") {
      const allocRes = await client.query(
        "SELECT * FROM event_allocations WHERE id = $1 AND event_id = $2",
        [allocationId, id]
      );
      if (allocRes.rows.length === 0) {
        throw new Error("Allocation record not found");
      }
      const allocation = allocRes.rows[0];

      await client.query("DELETE FROM event_allocations WHERE id = $1", [
        allocationId,
      ]);
      await restoreAllocationToInventory(client, allocation);

      await insertActivity(
        client,
        id,
        "Resource Removed",
        `Removed allocation of ${allocation.resource_name}`,
        input.actorName || "Admin",
        input.actorId || null
      );
    } else if (action === "register") {
      if (event.status !== "scheduled" && event.status !== "in-progress") {
        throw new Error("Registration is closed");
      }

      const isAdmin = auth.session.role === "admin" || auth.session.role === "super-admin";
      let targetUserId = (isAdmin && userId) ? userId : auth.session.id;
      let targetUserName = userName;
      let targetEmail = email;
      let targetDept = department;

      const targetUserRes = await client.query(
        "SELECT name, email, department FROM users WHERE id = $1 LIMIT 1",
        [targetUserId]
      );
      if (targetUserRes.rows.length > 0) {
        targetUserName = targetUserRes.rows[0].name;
        targetEmail = targetUserRes.rows[0].email;
        targetDept = targetUserRes.rows[0].department;
      }

      const existingRes = await client.query(
        "SELECT id FROM event_registrations WHERE event_id = $1 AND user_id = $2",
        [id, targetUserId]
      );
      if (existingRes.rows.length > 0) {
        await client.query("COMMIT");
        return NextResponse.json({ success: true });
      }

      const countRes = await client.query(
        "SELECT COUNT(*) FROM event_registrations WHERE event_id = $1 AND status = 'confirmed'",
        [id]
      );
      const currentRegistrations = parseInt(countRes.rows[0].count, 10) || 0;
      if (currentRegistrations >= event.max_attendees) {
        throw new Error("Event capacity reached");
      }

      await client.query(
        `
          INSERT INTO event_registrations (id, event_id, user_id, user_name, email, department, registered_at, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed')
        `,
        [
          `reg-${id}-${Date.now()}`,
          id,
          targetUserId,
          targetUserName,
          targetEmail,
          targetDept,
          now,
        ]
      );

      await client.query(
        "UPDATE events SET expected_attendees = $1 WHERE id = $2",
        [currentRegistrations + 1, id]
      );

      await insertNotification(
        client,
        targetUserId,
        "medium",
        `Registration Confirmed: ${event.title}`,
        `Your registration for ${event.title} is confirmed.`,
        `/events/${id}`
      );
      await insertNotification(
        client,
        targetUserId,
        "low",
        `Event Reminder: ${event.title}`,
        `${event.title} starts on ${new Date(event.start_date).toLocaleString()}.`,
        `/events/${id}`
      );
      await insertNotification(
        client,
        null,
        "medium",
        `New Registration: ${event.title}`,
        `${targetUserName} registered for ${event.title}.`,
        `/events/${id}`
      );

      if (currentRegistrations + 1 >= event.max_attendees) {
        await insertNotification(
          client,
          null,
          "high",
          `Capacity Reached: ${event.title}`,
          `The event has reached its maximum capacity of ${event.max_attendees}.`,
          `/events/${id}`
        );
      }

      await insertActivity(
        client,
        id,
        "Registration Added",
        `${userName} registered for ${event.title}`,
        userName,
        userId,
        "registration"
      );
    } else if (action === "cancel") {
      const isAdmin = auth.session.role === "admin" || auth.session.role === "super-admin";
      const targetUserId = (isAdmin && userId) ? userId : auth.session.id;

      const deleteRes = await client.query(
        "DELETE FROM event_registrations WHERE event_id = $1 AND user_id = $2 RETURNING *",
        [id, targetUserId]
      );

      const countRes = await client.query(
        "SELECT COUNT(*) FROM event_registrations WHERE event_id = $1 AND status = 'confirmed'",
        [id]
      );
      await client.query("UPDATE events SET expected_attendees = $1 WHERE id = $2", [
        parseInt(countRes.rows[0].count, 10) || 0,
        id,
      ]);

      if (deleteRes.rows.length > 0) {
        await insertNotification(
          client,
          targetUserId,
          "medium",
          `Registration Cancelled: ${event.title}`,
          `Your registration for ${event.title} has been cancelled.`,
          `/events/${id}`
        );
        await insertActivity(
          client,
          id,
          "Registration Cancelled",
          `${userName || "Student"} cancelled registration for ${event.title}`,
          userName || "Student",
          targetUserId,
          "cancellation"
        );
      }
    } else if (status && !input.title) {
      await client.query("UPDATE events SET status = $1 WHERE id = $2", [
        status,
        id,
      ]);

      if (status === "cancelled" || status === "completed") {
        const allocsRes = await client.query(
          "SELECT * FROM event_allocations WHERE event_id = $1",
          [id]
        );
        for (const allocation of allocsRes.rows) {
          await restoreAllocationToInventory(client, allocation);
        }
        await client.query("DELETE FROM event_allocations WHERE event_id = $1", [
          id,
        ]);
      }

      if (status === "cancelled") {
        const regs = await client.query(
          "SELECT user_id FROM event_registrations WHERE event_id = $1",
          [id]
        );
        for (const reg of regs.rows) {
          await insertNotification(
            client,
            reg.user_id,
            "high",
            `Event Cancelled: ${event.title}`,
            `The event "${event.title}" has been cancelled.`,
            `/events/${id}`
          );
        }
      }

      const activityTitle = status === "registration-closed"
        ? "Event Closed"
        : status === "scheduled"
          ? "Registration Opened"
          : "Event Updated";

      const activityDesc = status === "registration-closed"
        ? "Registration closed"
        : status === "scheduled"
          ? "Registration opened"
          : `Event status updated to ${status}`;

      await insertActivity(
        client,
        id,
        activityTitle,
        activityDesc,
        input.actorName || "Admin",
        input.actorId || null
      );
    } else {
      await client.query(
        `
          UPDATE events
          SET title = $1,
              description = $2,
              category = $3,
              start_date = $4,
              end_date = $5,
              location = $6,
              max_attendees = $7
          WHERE id = $8
        `,
        [
          input.title,
          input.description,
          input.category,
          input.startDate,
          input.endDate,
          input.location,
          input.maxAttendees,
          id,
        ]
      );

      await insertActivity(
        client,
        id,
        "Event Updated",
        "Event details updated",
        input.actorName || "Admin",
        input.actorId || null
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err: any) {
    await client.query("ROLLBACK");
    console.error("Database event update failed:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 400 }
    );
  } finally {
    client.release();
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin", "super-admin"]);
  if (auth.response) return auth.response;

  const dbError = await requireDb();
  if (dbError) return dbError;

  const { id } = await params;
  const client = await getClient();

  try {
    await client.query("BEGIN");
    const allocsRes = await client.query(
      "SELECT * FROM event_allocations WHERE event_id = $1",
      [id]
    );
    for (const allocation of allocsRes.rows) {
      await restoreAllocationToInventory(client, allocation);
    }
    await client.query("DELETE FROM events WHERE id = $1", [id]);
    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err: any) {
    await client.query("ROLLBACK");
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
