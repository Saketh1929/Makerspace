import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAuthentication } from "@/lib/auth/api-auth";

const MAX_LIMIT = 100;

function encodeCursor(row: any) {
  if (!row) return null;
  return Buffer.from(
    JSON.stringify({
      createdAt: row.created_at,
      id: row.id,
    })
  ).toString("base64url");
}

function decodeCursor(cursor: string | null) {
  if (!cursor) return null;
  try {
    return JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function getEntityName(row: any) {
  const metadata = row.metadata || {};
  return (
    metadata.title ||
    metadata.requestNumber ||
    metadata.itemName ||
    metadata.eventTitle ||
    metadata.projectName ||
    metadata.name ||
    row.entity_id
  );
}

function getDescription(row: any) {
  const metadata = row.metadata || {};
  const actor = row.performed_by_name || "System";
  const entityName = getEntityName(row);

  if (row.entity_type === "request") {
    if (row.action === "created") return `${actor} requested ${entityName}`;
    if (row.action === "approved") return `${actor} approved Request ${metadata.requestNumber || row.entity_id}`;
    if (row.action === "rejected") return `${actor} rejected Request ${metadata.requestNumber || row.entity_id}`;
  }

  if (row.entity_type === "return") {
    if (row.action === "submitted") return `${actor} submitted Return Request`;
    if (row.action === "approved") return `${actor} approved Return`;
    if (row.action === "rejected") return `${actor} rejected Return`;
  }

  if (row.entity_type === "inventory" && row.action === "low-stock") {
    return `Low stock detected for ${entityName}`;
  }

  return `${actor} ${row.action} ${entityName}`;
}

function mapActivity(row: any) {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    entityName: getEntityName(row),
    action: row.action,
    performedBy: row.performed_by,
    performedByName: row.performed_by_name || "System",
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    description: getDescription(row),
    metadata: row.metadata || {},
  };
}

export async function GET(req: Request) {
  const auth = await requireAuthentication();
  if (auth.response) return auth.response;

  try {
    const url = new URL(req.url);
    const requestedLimit = Number(url.searchParams.get("limit") || MAX_LIMIT);
    const limit = Math.min(Math.max(requestedLimit || MAX_LIMIT, 1), MAX_LIMIT);
    const cursor = decodeCursor(url.searchParams.get("cursor"));

    const params: any[] = [];
    let whereClause = "";

    if (cursor?.createdAt && cursor?.id) {
      params.push(cursor.createdAt, cursor.id);
      whereClause = "WHERE (created_at < $1 OR (created_at = $1 AND id < $2))";
    }

    params.push(limit + 1);
    const limitParam = `$${params.length}`;

    const res = await query(
      `
        SELECT id, entity_type, entity_id, action, performed_by, performed_by_name, created_at, metadata
        FROM audit_logs
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT ${limitParam}
      `,
      params
    );

    const rows = res.rows.slice(0, limit);
    const hasMore = res.rows.length > limit;

    return NextResponse.json({
      records: rows.map(mapActivity),
      nextCursor: hasMore ? encodeCursor(rows[rows.length - 1]) : null,
      hasMore,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
