import { NextResponse } from "next/server";
import { isDbAvailable, getClient } from "@/lib/db";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const input = await req.json();
  const { author, authorRole, message } = input;
  const now = new Date();

  if (isDbAvailable()) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // 1. Verify request exists
      const requestRes = await client.query("SELECT id FROM requests WHERE id = $1", [id]);
      if (requestRes.rows.length === 0) {
        throw new Error("Request not found");
      }

      const commentId = `cmt-${Date.now()}`;
      const authorName = author || "Admin";
      const roleName = authorRole || "Admin";
      const cMessage = message || "";

      // 2. Insert comment
      const insertRes = await client.query(`
        INSERT INTO request_comments (id, request_id, author, author_role, message, created_date)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [commentId, id, authorName, roleName, cMessage, now]);

      await client.query("COMMIT");

      return NextResponse.json({ success: true, comment: insertRes.rows[0] });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Database update failed, rolling back:", err);
      return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    } finally {
      client.release();
    }
  }

  return NextResponse.json({ success: false, error: "Database unavailable" }, { status: 503 });
}
