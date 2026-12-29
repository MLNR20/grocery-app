import { Router } from 'express';

import { requireAuth } from './auth.js';
import { requirePermission } from './middleware/requirePermission.js';
import { categoryRepository } from './repositories/categoryRepository.js';
import { productRepository } from './repositories/productRepository.js';
import {
  exportHandler,
  pageHandler,
} from './services/paginationService.js';
import { writeUniqueCategory } from './validation/uniqueCategory.js';

export const categoryRouter = Router();

// Admins, and roles granted the matching permission on categories.
const staffOnly = [requireAuth, requirePermission('categories')];

function parseCategory(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) {
    return {
      error: 'name is required, up to 100 characters',
      field: 'name',
    };
  }
  const description =
    body.description === undefined ? '' : body.description;
  if (typeof description !== 'string' || description.trim().length > 255) {
    return {
      error: 'description must be text of up to 255 characters',
      field: 'description',
    };
  }
  const fields = { name, description: description.trim() };
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      return { error: 'isActive must be true or false' };
    }
    fields.isActive = body.isActive;
  }
  return { fields };
}

/**
 * Answers 409 and returns true while active products are still filed under
 * the category, so deactivating it would leave them without one.
 */
async function refuseIfInUse(res, id) {
  const count = await productRepository.countActiveIn(id);
  if (!count) return false;
  res.status(409).json({
    error: `${count} active ${count === 1 ? 'product is' : 'products are'} still in this category. Move ${count === 1 ? 'it' : 'them'} to another category first.`,
  });
  return true;
}

categoryRouter.param('id', (req, res, next, value) => {
  if (!/^[1-9]\d{0,8}$/.test(value)) {
    return res.status(404).json({ error: 'Not found' });
  }
  next();
});

// Anyone can browse, A to Z. Deactivated categories are hidden.
categoryRouter.get('/', async (_req, res) => {
  const active = await categoryRepository.findAll({ isActive: true });
  res.json(active.sort((a, b) => a.name.localeCompare(b.name)));
});

// One page of active categories for the admin site, A to Z.
categoryRouter.get(
  '/page',
  staffOnly,
  pageHandler(categoryRepository, { orderBy: 'name' }),
);

categoryRouter.get(
  '/export',
  requireAuth,
  requirePermission('categories', 'canExportPdf'),
  exportHandler(categoryRepository, { orderBy: 'name' }),
);

categoryRouter.post('/', staffOnly, async (req, res) => {
  const { fields, error, field } = parseCategory(req.body);
  if (error) return res.status(400).json({ error, field });
  await writeUniqueCategory(res, 201, fields, () =>
    categoryRepository.create(fields),
  );
});

categoryRouter.put('/:id', staffOnly, async (req, res) => {
  const { fields, error, field } = parseCategory(req.body);
  if (error) return res.status(400).json({ error, field });
  const id = Number(req.params.id);
  if (fields.isActive === false && (await refuseIfInUse(res, id))) return;

  await writeUniqueCategory(res, 200, { ...fields, id }, async () => {
    const updated = await categoryRepository.update(id, fields);
    // Products keep a copy of the name, so a rename reaches them too.
    if (updated) await productRepository.renameCategory(id, updated.name);
    return updated;
  });
});

// Soft delete: the row stays, with isActive = false.
categoryRouter.delete('/:id', staffOnly, async (req, res) => {
  const id = Number(req.params.id);
  if (await refuseIfInUse(res, id)) return;
  const deleted = await categoryRepository.delete(id);
  if (!deleted) return res.status(404).json({ error: 'Not found' });
  res.json(deleted);
});
