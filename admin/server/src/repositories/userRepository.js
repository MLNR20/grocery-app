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

  /** Adds the user's role object. Passes null through. */
  async withRole(user) {
    if (user) user.role = await roleRepository.findById(user.roleId);
    return user;
  }
}

export const userRepository = new UserRepository();
