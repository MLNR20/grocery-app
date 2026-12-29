import { Router } from 'express';

import { auditLogRepository } from './repositories/auditLogRepository.js';
import { userRepository } from './repositories/userRepository.js';
import { exportRows, paginate } from './services/paginationService.js';

// Mounted behind the admin role. It only reads: the log is never edited.
export const auditLogRouter = Router();

const NEWEST = { orderBy: 'id', descending: true };

/** Each entry with who made it (null if nobody was signed in). */
async function withPeople(entries) {
  const people = await userRepository.findNames(
    entries.map((entry) => entry.userId).filter((id) => id !== null),
  );
  return entries.map((entry) => ({
    ...entry,
    user: people.get(entry.userId) ?? null,
  }));
}

// The newest entries first.
auditLogRouter.get('/page', async (req, res) => {
  const { page, limit, search } = req.query;
  const result = await paginate(auditLogRepository, {
    page,
    limit,
    search,
    ...NEWEST,
  });
  res.json({ ...result, items: await withPeople(result.items) });
});

auditLogRouter.get('/export', async (req, res) => {
  const result = await exportRows(auditLogRepository, req.query, NEWEST);
  res.json({ ...result, items: await withPeople(result.items) });
});
