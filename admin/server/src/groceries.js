import { Router } from 'express';

import { groceryRepository } from './repositories/groceryRepository.js';
import { writeUniqueGrocery } from './validation/uniqueGrocery.js';

// Every query is limited to the signed-in user (set by requireAuth).
export const groceryRouter = Router();

// Deleted items stay in the table but are never shown or changed again.
const ownedBy = (req) => ({ userId: req.user.id, isActive: true });

export function parseItem(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const quantity = body?.quantity ?? 1;
  if (!name) return { error: 'name is required' };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) {
    return { error: 'quantity must be a whole number from 1 to 1000000' };
  }
  return { item: { name, quantity, isBought: body?.isBought === true } };
}

// Anything that is not a valid id is treated as "no such item".
groceryRouter.param('id', (req, res, next, value) => {
  if (!/^[1-9]\d{0,8}$/.test(value)) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
});

groceryRouter.get('/', async (req, res) => {
  res.json(await groceryRepository.findAll(ownedBy(req)));
});

groceryRouter.post('/', async (req, res) => {
  const { item, error } = parseItem(req.body);
  if (error) return res.status(400).json({ error });
  const data = { ...item, ...ownedBy(req) };
  await writeUniqueGrocery(res, 201, data, () =>
    groceryRepository.create(data),
  );
});

groceryRouter.put('/:id', async (req, res) => {
  const { item, error } = parseItem(req.body);
  if (error) return res.status(400).json({ error });

  const id = Number(req.params.id);
  // Someone else's item is "Not found", whatever its new name would clash with.
  const [existing] = await groceryRepository.findAll({ ...ownedBy(req), id });
  if (!existing) return res.status(404).json({ error: 'Not found' });

  await writeUniqueGrocery(
    res,
    200,
    { ...item, id, userId: req.user.id },
    () => groceryRepository.update(id, item, ownedBy(req)),
  );
});

// Soft delete: the row stays, with isActive = false.
groceryRouter.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!(await groceryRepository.delete(id, ownedBy(req)))) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.status(204).end();
});
