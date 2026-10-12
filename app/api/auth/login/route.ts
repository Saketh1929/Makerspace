import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { cookies } from "next/headers";
import { signPayload } from "@/lib/auth/api-auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();

  try {
    const res = await query(
      `
        SELECT id, name, email, role, department, avatar, session_version
        FROM users
        WHERE lower(email) = lower($1)
          AND status = 'active'
          AND password_hash = $2
        LIMIT 1
      `,
      [String(email || "").trim(), password]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await query("UPDATE users SET last_active = NOW() WHERE id = $1", [
      res.rows[0].id,
    ]);

    const user = {
      id: res.rows[0].id,
      name: res.rows[0].name,
      email: res.rows[0].email,
      role: res.rows[0].role,
      department: res.rows[0].department,
      avatar: res.rows[0].avatar || undefined,
    };

    const sessionPayload = {
      id: user.id,
      role: user.role,
      sv: res.rows[0].session_version,
      iat: Date.now(),
    };

    // Set server-side session cookie using signed HMAC
    const cookieStore = await cookies();
    cookieStore.set("makerspace_session", signPayload(sessionPayload), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
