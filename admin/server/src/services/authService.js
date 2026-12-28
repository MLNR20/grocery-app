import { createHash, randomBytes } from 'node:crypto';

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { ROLES } from '../entities/role.js';
import { passwordResetRepository } from '../repositories/passwordResetRepository.js';
import { refreshTokenRepository } from '../repositories/refreshTokenRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { sendPasswordReset } from './mailer.js';
import {
  checkNewUser,
  checkPassword,
  createUser,
  hashPassword,
} from './userService.js';

const ACCESS_TOKEN_LIFETIME = '15m';
const REFRESH_TOKEN_DAYS = 7;
const RESET_TOKEN_MINUTES = 30;

/** An error whose message is safe to send to the client. */
export class AuthError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

// Only the hash is stored, so a database leak does not leak sessions.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const isUsable = (user) => Boolean(user?.isActive && user.role?.isActive);

async function loadUser(id) {
  return userRepository.withRole(await userRepository.findById(id));
}

const newToken = () => randomBytes(48).toString('base64url');

/** The token is in the fragment, which browsers never send to a server. */
function resetLink(token) {
  const origins = process.env.CLIENT_ORIGIN ?? 'http://localhost:5174';
  const base = process.env.RESET_URL ?? origins.split(',')[0];
  return `${base}/#reset=${token}`;
}

/** A short-lived JWT plus a random, single-use refresh token. */
async function startSession(user) {
  const accessToken = jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: ACCESS_TOKEN_LIFETIME,
  });

  const refreshToken = newToken();
  await refreshTokenRepository.create({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_DAYS * 86_400_000),
  });

  return { accessToken, refreshToken, user };
}

export const authService = {
  /** Public sign-up always creates a customer, whatever the request says. */
  async register(details) {
    const error = checkNewUser(details);
    if (error) throw new AuthError(400, error);

    try {
      return await startSession(await createUser(details, ROLES.customer));
    } catch (err) {
      // 23505: unique violation on email.
      if (err.code !== '23505') throw err;
      throw new AuthError(409, 'That email is already registered', 'email');
    }
  },

  async login({ email, password }) {
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new AuthError(400, 'Email and password are required');
    }

    const user = await userRepository.withRole(
      await userRepository.findByEmail(email),
    );
    // Same message for every case, so it doesn't reveal which emails exist.
    if (!isUsable(user) || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AuthError(401, 'Wrong email or password');
    }
    return startSession(user);
  },

  /** Trades a refresh token for a new pair. The old one stops working. */
  async refresh(refreshToken) {
    const expired = new AuthError(401, 'Please sign in again');
    if (typeof refreshToken !== 'string' || !refreshToken) throw expired;

    const hash = hashToken(refreshToken);
    const userId = await refreshTokenRepository.consume(hash);
    if (userId === null) {
      // A used token coming back may have been stolen: end every session.
      const old = await refreshTokenRepository.findByHash(hash);
      if (old && !old.isActive) {
        await refreshTokenRepository.revokeAllForUser(old.userId);
      }
      throw expired;
    }

    const user = await loadUser(userId);
    if (!isUsable(user)) throw expired;
    return startSession(user);
  },

  async logout(refreshToken) {
    if (typeof refreshToken !== 'string' || !refreshToken) return;
    await refreshTokenRepository.consume(hashToken(refreshToken));
  },

  /**
   * Sends a reset link if the email has a usable account. The caller is not
   * told whether it did, so this does not reveal which emails exist.
   */
  async forgotPassword(email) {
    if (typeof email !== 'string' || !email.trim()) {
      throw new AuthError(400, 'Email is required', 'email');
    }
    const user = await userRepository.withRole(
      await userRepository.findByEmail(email),
    );
    if (!isUsable(user)) return;

    // Only the newest link works.
    await passwordResetRepository.revokeAllForUser(user.id);
    const token = newToken();
    await passwordResetRepository.create({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
    });
    await sendPasswordReset(user.email, resetLink(token));
  },

  /**
   * Tells whose password a reset link changes, without using the link up.
   */
  async verifyResetToken(token) {
    const invalid = new AuthError(400, 'That reset link is invalid or has expired');
    if (typeof token !== 'string' || !token) throw invalid;
    const userId = await passwordResetRepository.findUsableUserId(
      hashToken(token),
    );
    const user = userId === null ? null : await loadUser(userId);
    if (!isUsable(user)) throw invalid;
    return { email: user.email };
  },

  /** Sets a new password from a reset link, and ends every session. */
  async resetPassword({ token, password }) {
    // Checked first, so a password that is refused does not use up the link.
    const weak = checkPassword(password);
    if (weak) throw new AuthError(400, weak, 'password');

    const invalid = new AuthError(400, 'That reset link is invalid or has expired');
    if (typeof token !== 'string' || !token) throw invalid;
    const userId = await passwordResetRepository.consume(hashToken(token));
    if (userId === null || !isUsable(await loadUser(userId))) throw invalid;

    await userRepository.update(userId, {
      passwordHash: await hashPassword(password),
    });
    await refreshTokenRepository.revokeAllForUser(userId);
  },

  /**
   * Soft delete: the row is kept with isActive = false. The user can no longer
   * sign in, and their sessions end at once.
   */
  async deactivate(userId) {
    const notFound = new AuthError(404, 'User not found');
    if (!Number.isInteger(userId) || userId < 1 || userId > 2_147_483_647) {
      throw notFound;
    }

    const user = await userRepository.delete(userId);
    if (!user) throw notFound;
    await refreshTokenRepository.revokeAllForUser(userId);
    return userRepository.withRole(user);
  },

  /** The user an access token belongs to. */
  async authenticate(accessToken) {
    let payload;
    try {
      payload = jwt.verify(accessToken, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new AuthError(401, 'Session expired or invalid');
    }

    const user = await loadUser(Number(payload.sub));
    if (!isUsable(user)) throw new AuthError(401, 'Account is not active');
    return user;
  },
};
