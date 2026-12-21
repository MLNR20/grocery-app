import { pool } from '../db.js';

/**
 * Generic CRUD for one table that has an "id" primary key.
 *
 * `fields` maps property names to column names. Only mapped names ever reach
 * the SQL text, and values are always sent as parameters.
 *
 * A `scope` such as { userId: 5 } limits a query to matching rows.
 */
export class BaseRepository {
  constructor({ table, fields, db = pool }) {
    this.table = table;
    this.fields = { id: 'id', ...fields };
    this.db = db;
  }

  async findAll(scope = {}) {
    const entries = Object.entries(scope);
    const where = entries.length
      ? `WHERE ${this.conditions(entries, 1)}`
      : '';
    const { rows } = await this.db.query(
      `SELECT ${this.columns()} FROM ${this.table} ${where} ORDER BY id`,
      entries.map(([, value]) => value),
    );
    return rows;
  }

  /**
   * One page of the rows in `scope`, and how many there are in all. `search`
   * keeps rows holding that text, ignoring case, in any of `searchIn`.
   */
  async findPage({
    scope = {},
    search = '',
    searchIn = [],
    limit,
    offset = 0,
    orderBy = 'id',
    descending = false,
  }) {
    const entries = Object.entries(scope);
    const values = entries.map(([, value]) => value);
    const clauses = entries.length ? [this.conditions(entries, 1)] : [];
    if (search) {
      // % and _ are ordinary characters in what someone searches for.
      values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
      const matches = searchIn.map(
        (property) => `${this.column(property)} ILIKE $${values.length}`,
      );
      // A table with nothing to search matches nothing, not everything.
      clauses.push(matches.length ? `(${matches.join(' OR ')})` : 'false');
      if (!matches.length) values.pop();
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

    const count = await this.db.query(
      `SELECT count(*)::int AS total FROM ${this.table} ${where}`,
      values,
    );
    const { rows } = await this.db.query(
      `SELECT ${this.columns()} FROM ${this.table} ${where}
       ORDER BY ${this.column(orderBy)} ${descending ? 'DESC' : 'ASC'}, id
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    );
    return { rows, total: count.rows[0].total };
  }

  findById(id) {
    return this.findOneBy('id', id);
  }

  async findOneBy(property, value) {
    const { rows } = await this.db.query(
      `SELECT ${this.columns()} FROM ${this.table}
       WHERE ${this.column(property)} = $1 LIMIT 1`,
      [value],
    );
    return rows[0] ?? null;
  }

  async create(data) {
    const entries = this.writable(data);
    const names = entries.map(([column]) => column).join(', ');
    const params = entries.map((_, i) => `$${i + 1}`).join(', ');

    const { rows } = await this.db.query(
      `INSERT INTO ${this.table} (${names}) VALUES (${params})
       RETURNING ${this.columns()}`,
      entries.map(([, value]) => value),
    );
    return rows[0];
  }

  async update(id, data, scope = {}) {
    const entries = this.writable(data);
    if (entries.length === 0) {
      return (await this.findAll({ ...scope, id }))[0] ?? null;
    }
    const filters = Object.entries({ ...scope, id });
    const changes = entries
      .map(([column], i) => `${column} = $${i + 1}`)
      .join(', ');

    const { rows } = await this.db.query(
      `UPDATE ${this.table} SET ${changes}
       WHERE ${this.conditions(filters, entries.length + 1)}
       RETURNING ${this.columns()}`,
      [...entries, ...filters].map(([, value]) => value),
    );
    return rows[0] ?? null;
  }

  /**
   * Soft delete: the row stays, with isActive = false. Returns it, or null when
   * nothing matched. Reads still include it unless their scope says otherwise.
   */
  async delete(id, scope = {}) {
    // Throws for a table without isActive, which update() would silently skip.
    this.column('isActive');
    return this.update(id, { isActive: false }, scope);
  }

  /** "a = $1 AND b = $2", numbering parameters from `first`. */
  conditions(entries, first) {
    return entries
      .map(([property, value], i) => {
        // An undefined value would silently match nothing, so fail loudly.
        if (value === undefined) throw new Error(`No value for ${property}`);
        return `${this.column(property)} = $${first + i}`;
      })
      .join(' AND ');
  }

  columns() {
    return Object.entries(this.fields)
      .map(([property, column]) => `${column} AS "${property}"`)
      .join(', ');
  }

  column(property) {
    if (!Object.hasOwn(this.fields, property)) {
      throw new Error(`Unknown field "${property}" on ${this.table}`);
    }
    return this.fields[property];
  }

  /** [column, value] pairs that may be written. Unknown keys are ignored. */
  writable(data) {
    return Object.entries(data)
      .filter(
        ([property, value]) =>
          property !== 'id' &&
          Object.hasOwn(this.fields, property) &&
          value !== undefined,
      )
      .map(([property, value]) => [this.fields[property], value]);
  }
}
