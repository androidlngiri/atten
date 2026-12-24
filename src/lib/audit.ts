import crypto from "node:crypto";
import { getDb, nowIso } from "./db";

export function audit(params: {
  tenantId: string | null;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, tenant_id, actor_user_id, action, entity_type, entity_id, before_snapshot, after_snapshot, ip, user_agent, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    crypto.randomUUID(),
    params.tenantId,
    params.actorUserId,
    params.action,
    params.entityType,
    params.entityId ?? null,
    params.before ? JSON.stringify(params.before) : null,
    params.after ? JSON.stringify(params.after) : null,
    params.ip ?? null,
    params.userAgent ?? null,
    nowIso()
  );
}
