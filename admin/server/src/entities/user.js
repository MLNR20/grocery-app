import { BaseEntity } from './baseEntity.js';

export class User extends BaseEntity {
  static table = 'users';
  static searchable = ['firstName', 'lastName', 'email'];
  static fields = {
    ...BaseEntity.fields,
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    passwordHash: 'password_hash',
    roleId: 'role_id',
  };

  // The password hash must never leave the server.
  toJSON() {
    const { passwordHash, ...safe } = this;
    return safe;
  }
}
