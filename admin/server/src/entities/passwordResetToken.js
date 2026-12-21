import { BaseEntity } from './baseEntity.js';

/** A forgotten-password link. isActive = false means used or replaced. */
export class PasswordResetToken extends BaseEntity {
  static table = 'password_reset_tokens';
  static fields = {
    ...BaseEntity.fields,
    userId: 'user_id',
    tokenHash: 'token_hash',
    expiresAt: 'expires_at',
  };
}
