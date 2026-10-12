import { NextResponse } from "next/server";
import { getApiSession } from "@/lib/auth/api-auth";
import { query } from "@/lib/db";

export async function GET() {
  const session = await getApiSession();
  
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const res = await query(
      `SELECT id, name, email, role, department, avatar
       FROM users
       WHERE id = $1 AND status = 'active'
       LIMIT 1`,
      [session.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: res.rows[0]
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
