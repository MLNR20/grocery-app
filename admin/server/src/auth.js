import { Router } from 'express';

import { ROLES } from './entities/role.js';
import { authService } from './services/authService.js';

export const authRouter = Router();

/** Requires a valid "Bearer <access token>" header for an active user. */
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Not signed in' });
  }
  req.user = await authService.authenticate(token);
  next();
}

export const requireRole = (name) => (req, res, next) => {
  if (req.user.role.name !== name) {
    return res.status(403).json({ error: 'You do not have access' });
  }
  next();
};

authRouter.post('/register', async (req, res) => {
  res.status(201).json(await authService.register(req.body ?? {}));
});

authRouter.post('/login', async (req, res) => {
  res.json(await authService.login(req.body ?? {}));
});

authRouter.post('/refresh', async (req, res) => {
  res.json(await authService.refresh(req.body?.refreshToken));
});

authRouter.post('/logout', async (req, res) => {
  await authService.logout(req.body?.refreshToken);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => res.json(req.user));

// Admin only. Deactivates rather than deletes.
authRouter.delete(
  '/users/:id',
  requireAuth,
  requireRole(ROLES.admin),
  async (req, res) => {
    const userId = Number(req.params.id);
    // Stops an admin from locking themselves out.
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'You cannot deactivate yourself' });
    }
    res.json(await authService.deactivate(userId));
  },
);
