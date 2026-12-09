import { RefreshToken } from '../entities/refreshToken.js';
import { EntityRepository } from './entityRepository.js';

class RefreshTokenRepository extends EntityRepository {
  constructor() {
    super(RefreshToken);
  }

  findByHash(tokenHash) {
    return this.findOneBy('tokenHash', tokenHash);
  }

  /**
   * Marks a usable token as used and returns its user id, or null.
   * One statement, so two requests cannot both use the same token.
   */
  async consume(tokenHash) {
    const { rows } = await this.db.query(
      `UPDATE refresh_tokens SET is_active = false, date_updated = now()
       WHERE token_hash = $1 AND is_active AND expires_at > now()
       RETURNING user_id AS "userId"`,
      [tokenHash],
    );
    return rows[0]?.userId ?? null;
  }

  async revokeAllForUser(userId) {
    await this.db.query(
      `UPDATE refresh_tokens SET is_active = false, date_updated = now()
       WHERE user_id = $1 AND is_active`,
      [userId],
    );
  }
}

export const refreshTokenRepository = new RefreshTokenRepository();
