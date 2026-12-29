import { BaseEntity } from './baseEntity.js';

/**
 * What permissions can be granted on. "groceries" means everyone's lists; users
 * need no permission for their own.
 */
export const RESOURCES = [
  'categories',
  'groceries',
  'products',
  'roles',
  'users',
];

/**
 * Shown as View, Create, Update, Delete, Deactivate and Export PDF. Nothing is
 * permanently deleted, so canDelete guards no request yet.
 */
export const FLAGS = [
  'canRead',
  'canWrite',
  'canUpdate',
  'canDelete',
  'canDeactivate',
  'canExportPdf',
];

/** What one role may do with one resource. */
export class Permission extends BaseEntity {
  static table = 'permissions';
  static searchable = ['resource'];
  static fields = {
    ...BaseEntity.fields,
    roleId: 'role_id',
    resource: 'resource',
    canRead: 'can_read',
    canWrite: 'can_write',
    canUpdate: 'can_update',
    canDelete: 'can_delete',
    canDeactivate: 'can_deactivate',
    canExportPdf: 'can_export_pdf',
  };
}
