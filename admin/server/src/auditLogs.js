import { Router } from 'express';

import { auditLogRepository } from './repositories/auditLogRepository.js';
import { userRepository } from './repositories/userRepository.js';
import { paginate } from './services/paginationService.js';

// Mounted behind the admin role. It only reads: the log is never edited.
export const auditLogRouter = Router();

// The newest entries first, each with who made it (null if nobody was signed in).
auditLogRouter.get('/page', async (req, res) => {
  const { page, limit, search } = req.query;
  const result = await paginate(auditLogRepository, {
    page,
    limit,
    search,
    orderBy: 'id',
    descending: true,
  });
  const people = await userRepository.findNames(
    result.items.map((entry) => entry.userId).filter((id) => id !== null),
  );
  res.json({
    ...result,
    items: result.items.map((entry) => ({
      ...entry,
      user: people.get(entry.userId) ?? null,
    })),
  });
});
