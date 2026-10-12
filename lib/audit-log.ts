import type { PoolClient } from "pg";
import { query } from "@/lib/db";

export interface AuditLogInput {
  entityType: string;
  entityId: string;
  action: string;
  performedBy?: string | null;
  performedByName?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

function createAuditId() {
  return `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createAuditLog(
  input: AuditLogInput,
  executor?: Pick<PoolClient, "query">
) {
  const activeQuery = executor?.query.bind(executor) ?? query;
  const createdAt = input.createdAt ?? new Date();

  await activeQuery(
    `
      INSERT INTO audit_logs (
        id,
        entity_type,
        entity_id,
        action,
        performed_by,
        performed_by_name,
        created_at,
        metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
    `,
    [
      createAuditId(),
      input.entityType,
      input.entityId,
      input.action,
      input.performedBy ?? null,
      input.performedByName ?? null,
      createdAt,
      JSON.stringify(input.metadata ?? {}),
    ]
  );
}
