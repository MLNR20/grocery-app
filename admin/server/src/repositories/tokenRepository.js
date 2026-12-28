import { EntityRepository } from './entityRepository.js';

/**
 * Single-use tokens that expire. The table holds user_id, token_hash and
 * expires_at; isActive = false means used or revoked.
 */
export class TokenRepository extends EntityRepository {
  findByHash(tokenHash) {
    return this.findOneBy('tokenHash', tokenHash);
  }

  /** The user id of a usable token, or null. Leaves the token unused. */
  async findUsableUserId(tokenHash) {
    const { rows } = await this.db.query(
      `SELECT user_id AS "userId" FROM ${this.table}
       WHERE token_hash = $1 AND is_active AND expires_at > now()`,
      [tokenHash],
    );
    return rows[0]?.userId ?? null;
  }

  /**
   * Marks a usable token as used and returns its user id, or null.
   * One statement, so two requests cannot both use the same token.
   */
  async consume(tokenHash) {
    const { rows } = await this.db.query(
      `UPDATE ${this.table} SET is_active = false, date_updated = now()
       WHERE token_hash = $1 AND is_active AND expires_at > now()
       RETURNING user_id AS "userId"`,
      [tokenHash],
    );
    return rows[0]?.userId ?? null;
  }

  async revokeAllForUser(userId) {
    await this.db.query(
      `UPDATE ${this.table} SET is_active = false, date_updated = now()
       WHERE user_id = $1 AND is_active`,
      [userId],
    );
  }
}
