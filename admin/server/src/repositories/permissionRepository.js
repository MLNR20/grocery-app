import { Permission } from '../entities/permission.js';
import { EntityRepository } from './entityRepository.js';

class PermissionRepository extends EntityRepository {
  constructor() {
    super(Permission);
  }

  /** The permission in force for a role on a resource, or null. */
  async findActive(roleId, resource) {
    const [permission] = await this.findAll({
      roleId,
      resource,
      isActive: true,
    });
    return permission ?? null;
  }
}

export const permissionRepository = new PermissionRepository();
