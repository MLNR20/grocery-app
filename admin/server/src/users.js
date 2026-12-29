import { Router } from 'express';

import { ROLES } from './entities/role.js';
import { requirePermission } from './middleware/requirePermission.js';
import { roleRepository } from './repositories/roleRepository.js';
import { userRepository } from './repositories/userRepository.js';
import {
  exportHandler,
  pageHandler,
} from './services/paginationService.js';
import { GUID } from './roles.js';

// Mounted behind the users permission.
export const userRouter = Router();

userRouter.get('/', async (_req, res) => {
  const [users, roles] = await Promise.all([
    userRepository.findAll(),
    roleRepository.findAll(),
  ]);
  const byId = new Map(roles.map((role) => [role.id, role]));
  for (const user of users) user.role = byId.get(user.roleId);
  // The password hash is dropped by User.toJSON.
  res.json(users);
});

// One page of active users, newest first.
userRouter.get('/page', pageHandler(userRepository, { descending: true }));

userRouter.get(
  '/export',
  requirePermission('users', 'canExportPdf'),
  exportHandler(userRepository, { descending: true }),
);

userRouter.put('/:id/role', async (req, res) => {
  const { id } = req.params;
  const user = /^[1-9]\d{0,8}$/.test(id)
    ? await userRepository.findById(Number(id))
    : null;
  if (!user) return res.status(404).json({ error: 'Not found' });
  // Stops an admin from locking themselves out.
  if (user.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot change your own role' });
  }

  const roleId = req.body?.roleId;
  const role = GUID.test(roleId) ? await roleRepository.findById(roleId) : null;
  // A user with an inactive role could not sign in.
  if (!role?.isActive) {
    return res.status(400).json({ error: 'Choose an active role' });
  }

  // Otherwise the users permission would be a way to make or unmake admins.
  if (req.user.role.name !== ROLES.admin) {
    const current = await roleRepository.findById(user.roleId);
    if ([current.name, role.name].includes(ROLES.admin)) {
      return res
        .status(403)
        .json({ error: 'Only an admin can change who is an admin' });
    }
  }

  // Takes effect on their next request: roles are read each time.
  const updated = await userRepository.update(user.id, { roleId: role.id });
  updated.role = role;
  res.json(updated);
});
