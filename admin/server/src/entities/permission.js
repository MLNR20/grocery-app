import { BaseEntity } from './baseEntity.js';

/** What permissions can be granted on. Groceries and addresses belong to their user. */
export const RESOURCES = ['products', 'roles', 'users'];

export const FLAGS = ['canRead', 'canWrite', 'canUpdate', 'canDelete'];

/** What one role may do with one resource. */
export class Permission extends BaseEntity {
  static table = 'permissions';
  static fields = {
    ...BaseEntity.fields,
    roleId: 'role_id',
    resource: 'resource',
    canRead: 'can_read',
    canWrite: 'can_write',
    canUpdate: 'can_update',
    canDelete: 'can_delete',
  };
}
