import { ROLES } from '../entities/role.js';
import { permissionRepository } from '../repositories/permissionRepository.js';

/** The flag each kind of request needs. Other methods are refused. */
const NEEDS = {
  GET: 'canRead',
  HEAD: 'canRead',
  POST: 'canWrite',
  PUT: 'canUpdate',
  PATCH: 'canUpdate',
  DELETE: 'canDeactivate',
};

/**
 * Lets a request through only if the user's role may do this to `resource`.
 * `also` names flags needed on top of the method's, such as canExportPdf.
 * Use after requireAuth. The admin role may do everything.
 */
export const requirePermission = (resource, ...also) => async (req, res, next) => {
  if (req.user.role.name === ROLES.admin) return next();

  const needed = [NEEDS[req.method], ...also];
  // Setting isActive = false is a soft delete, whatever the method.
  if (req.body?.isActive === false) needed.push('canDeactivate');

  const permission = await permissionRepository.findActive(
    req.user.roleId,
    resource,
  );
  if (!permission || !needed.every((flag) => permission[flag] === true)) {
    return res.status(403).json({ error: 'You do not have access' });
  }
  next();
};
