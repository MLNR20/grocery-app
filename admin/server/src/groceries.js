import { Router } from 'express';

import { groceryRepository } from './repositories/groceryRepository.js';

// Every query is limited to the signed-in user (set by requireAuth).
export const groceryRouter = Router();

// Deleted items stay in the table but are never shown or changed again.
const ownedBy = (req) => ({ userId: req.user.id, isActive: true });

function parseItem(body) {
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
  const created = await groceryRepository.create({ ...item, ...ownedBy(req) });
  res.status(201).json(created);
});

groceryRouter.put('/:id', async (req, res) => {
  const { item, error } = parseItem(req.body);
  if (error) return res.status(400).json({ error });

  const updated = await groceryRepository.update(
    Number(req.params.id),
    item,
    ownedBy(req),
  );
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json(updated);
});

// Soft delete: the row stays, with isActive = false.
groceryRouter.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!(await groceryRepository.delete(id, ownedBy(req)))) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.status(204).end();
});
