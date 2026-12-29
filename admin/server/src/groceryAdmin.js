import { Router } from 'express';

import { parseItem } from './groceries.js';
import { requirePermission } from './middleware/requirePermission.js';
import { groceryRepository } from './repositories/groceryRepository.js';
import { userRepository } from './repositories/userRepository.js';
import {
  exportHandler,
  pageHandler,
} from './services/paginationService.js';
import { writeUniqueGrocery } from './validation/uniqueGrocery.js';

// Everyone's items, for staff. Mounted behind the groceries permission.
export const groceryAdminRouter = Router();

const isId = (value) => /^[1-9]\d{0,8}$/.test(value);

// Loads req.item for every route that names one.
groceryAdminRouter.param('id', async (req, res, next, value) => {
  req.item = isId(value)
    ? await groceryRepository.findById(Number(value))
    : null;
  if (!req.item) return res.status(404).json({ error: 'Not found' });
  next();
});

// Includes deleted items.
groceryAdminRouter.get('/', async (_req, res) => {
  res.json(await groceryRepository.findAll());
});

// One page of active items, newest first. Must come before /:id.
groceryAdminRouter.get(
  '/page',
  pageHandler(groceryRepository, { descending: true }),
);

groceryAdminRouter.get(
  '/export',
  requirePermission('groceries', 'canExportPdf'),
  exportHandler(groceryRepository, { descending: true }),
);

// Who an item can belong to. Must come before /:id.
groceryAdminRouter.get('/owners', async (_req, res) => {
  const users = await userRepository.findAll({ isActive: true });
  res.json(
    users.map(({ id, firstName, lastName, email }) => ({
      id,
      firstName,
      lastName,
      email,
    })),
  );
});

groceryAdminRouter.get('/:id', (req, res) => res.json(req.item));

groceryAdminRouter.post('/', async (req, res) => {
  const { item, error } = parseItem(req.body);
  if (error) return res.status(400).json({ error });

  const userId = req.body.userId;
  const owner =
    Number.isInteger(userId) && isId(String(userId))
      ? await userRepository.findById(userId)
      : null;
  if (!owner?.isActive) {
    return res.status(400).json({ error: 'Choose an active user' });
  }

  const data = { ...item, userId };
  await writeUniqueGrocery(res, 201, data, () =>
    groceryRepository.create(data),
  );
});

// The owner is fixed; isActive = true restores a deleted item.
groceryAdminRouter.put('/:id', async (req, res) => {
  const { item, error } = parseItem(req.body);
  if (error) return res.status(400).json({ error });
  const { isActive } = req.body;
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive must be true or false' });
  }

  const { id, userId } = req.item;
  const next = { ...item, id, userId, isActive: isActive ?? req.item.isActive };
  await writeUniqueGrocery(res, 200, next, () =>
    groceryRepository.update(id, next),
  );
});

// Soft delete: the row stays, with isActive = false.
groceryAdminRouter.delete('/:id', async (req, res) => {
  res.json(await groceryRepository.delete(req.item.id));
});
