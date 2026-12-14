import { ROLES } from '../entities/role.js';
import { permissionRepository } from '../repositories/permissionRepository.js';

/** The flag each kind of request needs. Other methods are refused. */
const NEEDS = {
  GET: 'canRead',
  HEAD: 'canRead',
  POST: 'canWrite',
  PUT: 'canUpdate',
  PATCH: 'canUpdate',
  DELETE: 'canDelete',
};

/**
 * Lets a request through only if the user's role may do this to `resource`.
 * Use after requireAuth. The admin role may do everything.
 */
export const requirePermission = (resource) => async (req, res, next) => {
  if (req.user.role.name === ROLES.admin) return next();

  const needed = [NEEDS[req.method]];
  // Setting isActive = false is a soft delete, whatever the method.
  if (req.body?.isActive === false) needed.push('canDelete');

  const permission = await permissionRepository.findActive(
    req.user.roleId,
    resource,
  );
  if (!permission || !needed.every((flag) => permission[flag] === true)) {
    return res.status(403).json({ error: 'You do not have access' });
  }
  next();
};
