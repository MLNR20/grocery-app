import { User } from '../entities/user.js';
import { EntityRepository } from './entityRepository.js';
import { roleRepository } from './roleRepository.js';

class UserRepository extends EntityRepository {
  constructor() {
    super(User);
  }

  findByEmail(email) {
    return this.findOneBy('email', email.trim().toLowerCase());
  }

  /** Names and emails for these user ids, as a Map by id. */
  async findNames(ids) {
    const wanted = [...new Set(ids)];
    if (!wanted.length) return new Map();
    const { rows } = await this.db.query(
      `SELECT id, first_name AS "firstName", last_name AS "lastName", email
       FROM users WHERE id = ANY($1)`,
      [wanted],
    );
    return new Map(rows.map((row) => [row.id, row]));
  }

  /** Adds the user's role object. Passes null through. */
  async withRole(user) {
    if (user) user.role = await roleRepository.findById(user.roleId);
    return user;
  }
}

export const userRepository = new UserRepository();
