import cors from 'cors';
import express from 'express';

import { addressRouter } from './addresses.js';
import { authRouter, requireAuth, requireRole } from './auth.js';
import { ROLES } from './entities/role.js';
import { groceryAdminRouter } from './groceryAdmin.js';
import { groceryRouter } from './groceries.js';
import { auditLogRouter } from './auditLogs.js';
import { categoryRouter } from './categories.js';
import { auditLog } from './middleware/auditLog.js';
import { requirePermission } from './middleware/requirePermission.js';
import { pageRouter } from './pages.js';
import { permissionRouter } from './permissions.js';
import { productRouter } from './products.js';
import { roleRouter } from './roles.js';
import { userRouter } from './users.js';
import { AuthError } from './services/authService.js';

export const app = express();

// Comma-separated: the React admin and the Flutter app running on web.
const origins = process.env.CLIENT_ORIGIN ?? 'http://localhost:5174';
app.use(cors({ origin: origins.split(',') }));
// Before the body parser, so a request it refuses is still recorded.
app.use(auditLog());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/pages', pageRouter);
app.use('/api/products', productRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/groceries', requireAuth, groceryRouter);
app.use(
  '/api/admin/groceries',
  requireAuth,
  requirePermission('groceries'),
  groceryAdminRouter,
);
app.use('/api/addresses', requireAuth, addressRouter);
// Reading the log is not itself logged.
app.use(
  '/api/admin/audit-logs',
  requireAuth,
  requireRole(ROLES.admin),
  auditLogRouter,
);
app.use('/api/roles', requireAuth, requirePermission('roles'), roleRouter);
app.use('/api/users', requireAuth, requirePermission('users'), userRouter);
app.use(
  '/api/permissions',
  requireAuth,
  requireRole(ROLES.admin),
  permissionRouter,
);

// Express 5 sends errors from async routes here.
app.use((err, _req, res, _next) => {
  if (err instanceof AuthError) {
    return res
      .status(err.status)
      .json({ error: err.message, field: err.field });
  }
  console.error(err);
  const status = err.status ?? 500;
  res.status(status).json({
    error: status < 500 ? 'Bad request' : 'Server error',
  });
});
