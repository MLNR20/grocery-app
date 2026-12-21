import { Router } from 'express';

import { requireAuth } from './auth.js';
import { requirePermission } from './middleware/requirePermission.js';
import { productRepository } from './repositories/productRepository.js';
import { pageHandler } from './services/paginationService.js';

export const productRouter = Router();

// Admins, and roles granted the matching permission on products.
const staffOnly = [requireAuth, requirePermission('products')];

function parseProduct(body) {
  const fields = {};
  for (const key of ['name', 'category', 'unit']) {
    const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
    if (!value || value.length > 100) {
      return { error: `${key} is required, up to 100 characters` };
    }
    fields[key] = value;
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      return { error: 'isActive must be true or false' };
    }
    fields.isActive = body.isActive;
  }
  return { fields };
}

/** Sends the written product, or explains why it could not be written. */
async function reply(res, status, write) {
  try {
    const product = await write();
    if (!product) return res.status(404).json({ error: 'Not found' });
    res.status(status).json(product);
  } catch (err) {
    // 23505: unique violation on name.
    if (err.code !== '23505') throw err;
    res
      .status(409)
      .json({ error: 'A product with that name already exists', field: 'name' });
  }
}

productRouter.param('id', (req, res, next, value) => {
  if (!/^[1-9]\d{0,8}$/.test(value)) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
});

// Anyone can browse. Deactivated products are hidden.
productRouter.get('/', async (_req, res) => {
  res.json(await productRepository.findAll({ isActive: true }));
});

// One page of active products for the admin site, newest first.
productRouter.get(
  '/page',
  staffOnly,
  pageHandler(productRepository, { descending: true }),
);

productRouter.get('/all', staffOnly, async (_req, res) => {
  res.json(await productRepository.findAll());
});

productRouter.post('/', staffOnly, async (req, res) => {
  const { fields, error } = parseProduct(req.body);
  if (error) return res.status(400).json({ error });
  await reply(res, 201, () => productRepository.create(fields));
});

productRouter.put('/:id', staffOnly, async (req, res) => {
  const { fields, error } = parseProduct(req.body);
  if (error) return res.status(400).json({ error });
  const id = Number(req.params.id);
  await reply(res, 200, () => productRepository.update(id, fields));
});

// Soft delete: the row stays, with isActive = false.
productRouter.delete('/:id', staffOnly, async (req, res) => {
  const id = Number(req.params.id);
  await reply(res, 200, () => productRepository.delete(id));
});
