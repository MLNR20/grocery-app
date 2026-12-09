import { BaseEntity } from './baseEntity.js';

export const ROLES = { admin: 'admin', customer: 'customer' };

export class Role extends BaseEntity {
  static table = 'roles';
  static fields = { ...BaseEntity.fields, name: 'name' };
}
