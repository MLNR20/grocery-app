import { Router } from 'express';

import { ROLES } from './entities/role.js';
import { requirePermission } from './middleware/requirePermission.js';
import { userRepository } from './repositories/userRepository.js';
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
  const session = await authService.register(req.body ?? {});
  res.locals.auditUserId = session.user.id;
  res.status(201).json(session);
});

authRouter.post('/login', async (req, res) => {
  const session = await authService.login(req.body ?? {});
  res.locals.auditUserId = session.user.id;
  res.json(session);
});

authRouter.post('/refresh', async (req, res) => {
  res.json(await authService.refresh(req.body?.refreshToken));
});

authRouter.post('/logout', async (req, res) => {
  await authService.logout(req.body?.refreshToken);
  res.status(204).end();
});

// The answer is the same whether or not the email has an account.
authRouter.post('/forgot-password', async (req, res) => {
  await authService.forgotPassword(req.body?.email);
  res.json({ message: 'If that email has an account, a reset link was sent' });
});

// Checks a reset link before the app asks for the new password.
authRouter.post('/verify-reset-token', async (req, res) => {
  res.json(await authService.verifyResetToken(req.body?.token));
});

authRouter.post('/reset-password', async (req, res) => {
  await authService.resetPassword(req.body ?? {});
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => res.json(req.user));

// Needs deactivate on users. Deactivates rather than deletes.
authRouter.delete(
  '/users/:id',
  requireAuth,
  requirePermission('users'),
  async (req, res) => {
    const userId = Number(req.params.id);
    // Stops an admin from locking themselves out.
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'You cannot deactivate yourself' });
    }
    // Only an admin may deactivate an admin. deactivate() rejects bad ids.
    const validId = /^[1-9]\d{0,8}$/.test(req.params.id);
    if (validId && req.user.role.name !== ROLES.admin) {
      const target = await userRepository.withRole(
        await userRepository.findById(userId),
      );
      if (target?.role.name === ROLES.admin) {
        return res
          .status(403)
          .json({ error: 'Only an admin can deactivate an admin' });
      }
    }
    res.json(await authService.deactivate(userId));
  },
);
