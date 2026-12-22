import { BaseEntity } from './baseEntity.js';

/**
 * One request that changed something (or tried to). It holds the names of the
 * fields that were sent, never their values, so no password or token is kept.
 */
export class AuditLog extends BaseEntity {
  static table = 'audit_logs';
  static searchable = ['action', 'method', 'resource', 'entityId', 'path', 'ip'];
  static fields = {
    ...BaseEntity.fields,
    userId: 'user_id',
    action: 'action',
    method: 'method',
    resource: 'resource',
    entityId: 'entity_id',
    path: 'path',
    statusCode: 'status_code',
    fields: 'fields',
    ip: 'ip',
    userAgent: 'user_agent',
    durationMs: 'duration_ms',
  };
}
