import { Router } from 'express';

import { ROLES } from './entities/role.js';
import { requirePermission } from './middleware/requirePermission.js';
import { roleRepository } from './repositories/roleRepository.js';
import { userRepository } from './repositories/userRepository.js';
import {
  exportHandler,
  pageHandler,
} from './services/paginationService.js';

// Mounted behind the roles permission.
export const roleRouter = Router();

export const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Sign-up and admin checks look these up by name.
const isBuiltIn = (role) => Object.values(ROLES).includes(role.name);

function parseRole(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 50) {
    return { error: 'name is required, up to 50 characters' };
  }
  const fields = { name };
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      return { error: 'isActive must be true or false' };
    }
    fields.isActive = body.isActive;
  }
  return { fields };
}

/** Sends the written role, or explains why it could not be written. */
async function reply(res, status, write) {
  try {
    res.status(status).json(await write());
  } catch (err) {
    // 23505: unique violation on name, ignoring capitals.
    if (err.code !== '23505') throw err;
    res
      .status(409)
      .json({ error: 'A role with that name already exists', field: 'name' });
  }
}

/** Runs `write` on an existing role, if changing it to `fields` is allowed. */
async function change(req, res, fields, write) {
  const role = req.role;
  if (isBuiltIn(role)) {
    return res
      .status(400)
      .json({ error: `The ${role.name} role is built in and cannot change` });
  }
  // Users cannot sign in with an inactive role, so do not strand them.
  if (fields.isActive === false) {
    const users = await userRepository.findAll({
      roleId: role.id,
      isActive: true,
    });
    if (users.length) {
      return res.status(409).json({ error: 'Users still have this role' });
    }
  }
  await reply(res, 200, write);
}

// Loads req.role for every route that names one.
roleRouter.param('id', async (req, res, next, value) => {
  req.role = GUID.test(value) ? await roleRepository.findById(value) : null;
  if (!req.role) return res.status(404).json({ error: 'Not found' });
  next();
});

roleRouter.get('/', async (_req, res) => {
  const roles = await roleRepository.findAll();
  // GUIDs have no useful order.
  res.json(roles.sort((a, b) => a.name.localeCompare(b.name)));
});

// One page of active roles by name. Must come before /:id.
roleRouter.get('/page', pageHandler(roleRepository, { orderBy: 'name' }));

roleRouter.get(
  '/export',
  requirePermission('roles', 'canExportPdf'),
  exportHandler(roleRepository, { orderBy: 'name' }),
);

roleRouter.get('/:id', (req, res) => res.json(req.role));

roleRouter.post('/', async (req, res) => {
  const { fields, error } = parseRole(req.body);
  if (error) return res.status(400).json({ error });
  await reply(res, 201, () => roleRepository.create(fields));
});

roleRouter.put('/:id', async (req, res) => {
  const { fields, error } = parseRole(req.body);
  if (error) return res.status(400).json({ error });
  await change(req, res, fields, () =>
    roleRepository.update(req.role.id, fields),
  );
});

// Soft delete: the row stays, with isActive = false.
roleRouter.delete('/:id', async (req, res) => {
  await change(req, res, { isActive: false }, () =>
    roleRepository.delete(req.role.id),
  );
});
