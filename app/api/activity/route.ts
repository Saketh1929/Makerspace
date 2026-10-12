import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAuthentication } from "@/lib/auth/api-auth";

export async function GET() {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    const res = await query("SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 30");
    const mapped = res.rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      description: row.description,
      userName: row.user_name,
      userId: row.user_id || undefined,
      timestamp: new Date(row.timestamp)
    }));
    return NextResponse.json(mapped);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
