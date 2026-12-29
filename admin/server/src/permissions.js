import { Router } from 'express';

import { FLAGS, RESOURCES } from './entities/permission.js';
import { ROLES } from './entities/role.js';
import { permissionRepository } from './repositories/permissionRepository.js';
import { roleRepository } from './repositories/roleRepository.js';
import { GUID } from './roles.js';
import {
  exportHandler,
  pageHandler,
} from './services/paginationService.js';

// Mounted for admins only: whoever edits permissions can grant themselves any.
export const permissionRouter = Router();

/** The flags (and isActive) in a request body. Anything left out is not set. */
function parseFlags(body) {
  const fields = {};
  for (const key of [...FLAGS, 'isActive']) {
    if (body?.[key] === undefined) continue;
    if (typeof body[key] !== 'boolean') {
      return { error: `${key} must be true or false` };
    }
    fields[key] = body[key];
  }
  return { fields };
}

/** Why a role cannot be given permissions, or null. */
function refusal(role) {
  if (!role?.isActive) return 'Choose an active role';
  if (role.name === ROLES.admin) {
    return 'The admin role already has every permission';
  }
  // Anyone can sign up as a customer.
  if (role.name === ROLES.customer) {
    return 'The customer role cannot be given permissions';
  }
  return null;
}

// Loads req.permission for every route that names one.
permissionRouter.param('id', async (req, res, next, value) => {
  req.permission = GUID.test(value)
    ? await permissionRepository.findById(value)
    : null;
  if (!req.permission) return res.status(404).json({ error: 'Not found' });
  next();
});

permissionRouter.get('/', async (_req, res) => {
  res.json(await permissionRepository.findAll());
});

// One page of active permissions, newest first. Must come before /:id.
permissionRouter.get(
  '/page',
  pageHandler(permissionRepository, {
    orderBy: 'dateCreated',
    descending: true,
  }),
);

permissionRouter.get(
  '/export',
  exportHandler(permissionRepository, {
    orderBy: 'dateCreated',
    descending: true,
  }),
);

permissionRouter.get('/:id', (req, res) => res.json(req.permission));

permissionRouter.post('/', async (req, res) => {
  const { roleId, resource } = req.body ?? {};
  if (!RESOURCES.includes(resource)) {
    return res
      .status(400)
      .json({ error: `resource must be one of: ${RESOURCES.join(', ')}` });
  }
  const { fields, error } = parseFlags(req.body);
  if (error) return res.status(400).json({ error });
  const role = GUID.test(roleId) ? await roleRepository.findById(roleId) : null;
  const refused = refusal(role);
  if (refused) return res.status(400).json({ error: refused });

  try {
    res
      .status(201)
      .json(
        await permissionRepository.create({ ...fields, roleId, resource }),
      );
  } catch (err) {
    // 23505: unique violation on role and resource.
    if (err.code !== '23505') throw err;
    res
      .status(409)
      .json({
        error: 'That role already has a permission for this resource',
        field: 'resource',
      });
  }
});

/** The admin role's rows are seeded, and changing them would change nothing. */
async function keepAdminRows(req, res, next) {
  const role = await roleRepository.findById(req.permission.roleId);
  if (role.name === ROLES.admin) {
    return res.status(400).json({ error: refusal(role) });
  }
  next();
}

// The role and resource are fixed; only what is allowed can change.
permissionRouter.put('/:id', keepAdminRows, async (req, res) => {
  const { fields, error } = parseFlags(req.body);
  if (error) return res.status(400).json({ error });
  res.json(await permissionRepository.update(req.permission.id, fields));
});

// Soft delete: the row stays, with isActive = false.
permissionRouter.delete('/:id', keepAdminRows, async (req, res) => {
  res.json(await permissionRepository.delete(req.permission.id));
});
