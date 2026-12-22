import { AuditLog } from '../entities/auditLog.js';
import { EntityRepository } from './entityRepository.js';

export const auditLogRepository = new EntityRepository(AuditLog);
