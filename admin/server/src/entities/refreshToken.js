import { BaseEntity } from './baseEntity.js';

/** A signed-in session. isActive = false means used or revoked. */
export class RefreshToken extends BaseEntity {
  static table = 'refresh_tokens';
  static fields = {
    ...BaseEntity.fields,
    userId: 'user_id',
    tokenHash: 'token_hash',
    expiresAt: 'expires_at',
  };
}
