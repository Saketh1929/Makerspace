import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiSession } from "@/lib/auth/api-auth";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getApiSession();
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 1. Fetch notification details for authorization checks
    const checkRes = await query("SELECT user_id FROM notifications WHERE id = $1", [id]);
    if (checkRes.rows.length === 0) {
      return NextResponse.json({ success: false, error: "Notification not found" }, { status: 404 });
    }
    const ownerId = checkRes.rows[0].user_id;

    // 2. Validate ownership permissions (server-side only)
    if (user.role === "admin" || user.role === "super-admin") {
      if (ownerId !== null && ownerId !== user.id) {
        return NextResponse.json({ success: false, error: "Forbidden: You cannot delete notifications assigned to another user" }, { status: 403 });
      }
    } else {
      if (ownerId !== user.id) {
        return NextResponse.json({ success: false, error: "Forbidden: You cannot delete notifications assigned to another user" }, { status: 403 });
      }
    }

    // 3. Execute delete
    await query("DELETE FROM notifications WHERE id = $1", [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
