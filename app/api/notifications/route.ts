import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiSession } from "@/lib/auth/api-auth";

export async function GET() {
  const user = await getApiSession();
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    let sql = "SELECT * FROM notifications";
    const params: any[] = [];

    if (user.role === "admin" || user.role === "super-admin") {
      sql += " WHERE user_id = $1 OR user_id IS NULL";
      params.push(user.id);
    } else {
      sql += " WHERE user_id = $1";
      params.push(user.id);
    }

    sql += " ORDER BY timestamp DESC LIMIT 100";
    const res = await query(sql, params);

    const mapped = res.rows.map((row) => ({
      id: row.id,
      userId: row.user_id || undefined,
      category: row.category,
      priority: row.priority,
      title: row.title,
      description: row.description,
      timestamp: new Date(row.timestamp),
      read: row.read,
      actionUrl: row.action_url || undefined
    }));
    return NextResponse.json(mapped);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const user = await getApiSession();
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const input = await req.json();
  const { id, readAll } = input;

  try {
    if (readAll) {
      if (user.role === "admin" || user.role === "super-admin") {
        await query(
          "UPDATE notifications SET read = TRUE WHERE (user_id = $1 OR user_id IS NULL) AND read = FALSE",
          [user.id]
        );
      } else {
        await query(
          "UPDATE notifications SET read = TRUE WHERE user_id = $1 AND read = FALSE",
          [user.id]
        );
      }
      return NextResponse.json({ success: true });
    } else if (id) {
      // Check ownership
      const checkRes = await query("SELECT user_id FROM notifications WHERE id = $1", [id]);
      if (checkRes.rows.length === 0) {
        return NextResponse.json({ success: false, error: "Notification not found" }, { status: 404 });
      }
      const ownerId = checkRes.rows[0].user_id;

      if (user.role === "admin" || user.role === "super-admin") {
        if (ownerId !== null && ownerId !== user.id) {
          return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }
      } else {
        if (ownerId !== user.id) {
          return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }
      }

      await query("UPDATE notifications SET read = TRUE WHERE id = $1", [id]);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "Invalid parameters" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// Clear read notifications
export async function DELETE() {
  const user = await getApiSession();
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (user.role === "admin" || user.role === "super-admin") {
      await query(
        "DELETE FROM notifications WHERE (user_id = $1 OR user_id IS NULL) AND read = TRUE",
        [user.id]
      );
    } else {
      await query(
        "DELETE FROM notifications WHERE user_id = $1 AND read = TRUE",
        [user.id]
      );
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// Retain compatibility with legacy POST calls if any (but make it secure)
export async function POST() {
  const user = await getApiSession();
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (user.role === "admin" || user.role === "super-admin") {
      await query("DELETE FROM notifications WHERE (user_id = $1 OR user_id IS NULL)", [user.id]);
    } else {
      await query("DELETE FROM notifications WHERE user_id = $1", [user.id]);
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
