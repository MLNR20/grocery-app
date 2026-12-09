import { Role } from '../entities/role.js';
import { EntityRepository } from './entityRepository.js';

class RoleRepository extends EntityRepository {
  constructor() {
    super(Role);
  }

  findByName(name) {
    return this.findOneBy('name', name);
  }
}

export const roleRepository = new RoleRepository();
