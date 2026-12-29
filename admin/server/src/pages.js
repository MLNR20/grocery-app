import { Router } from 'express';

import { requireAuth, requireRole } from './auth.js';
import { ROLES } from './entities/role.js';
import { trackPage } from './middleware/trackPage.js';
import { pageRepository } from './repositories/pageRepository.js';
import {
  exportHandler,
  pageHandler,
} from './services/paginationService.js';

export const pageRouter = Router();

// Open to everyone: the sign-in and password screens are pages too.
pageRouter.post('/visit', trackPage(), (_req, res) => res.status(204).end());

const adminOnly = [requireAuth, requireRole(ROLES.admin)];

// One page of active pages by name.
pageRouter.get(
  '/page',
  adminOnly,
  pageHandler(pageRepository, { orderBy: 'name' }),
);

pageRouter.get(
  '/export',
  adminOnly,
  exportHandler(pageRepository, { orderBy: 'name' }),
);

// Soft delete: the row stays, with isActive = false.
pageRouter.delete('/:id', adminOnly, async (req, res) => {
  const validId = /^[1-9]\d{0,8}$/.test(req.params.id);
  const page = validId
    ? await pageRepository.delete(Number(req.params.id))
    : null;
  if (!page) return res.status(404).json({ error: 'Not found' });
  res.json(page);
});
