import { BaseRepository } from './baseRepository.js';

/** Generic repository for tables whose class extends BaseEntity. */
export class EntityRepository extends BaseRepository {
  constructor(Entity) {
    super({ table: Entity.table, fields: Entity.fields });
    this.Entity = Entity;
  }

  async findAll(scope) {
    return (await super.findAll(scope)).map((row) => new this.Entity(row));
  }

  async findPage(options) {
    const { rows, total } = await super.findPage(options);
    return { rows: rows.map((row) => new this.Entity(row)), total };
  }

  async findOneBy(property, value) {
    return this.toEntity(await super.findOneBy(property, value));
  }

  // The database fills in both dates on insert.
  async create({ dateCreated, dateUpdated, ...data }) {
    return this.toEntity(await super.create(data));
  }

  async update(id, { dateCreated, dateUpdated, ...data }, scope) {
    const stamped = this.writable(data).length
      ? { ...data, dateUpdated: new Date() }
      : data;
    return this.toEntity(await super.update(id, stamped, scope));
  }

  toEntity(row) {
    return row ? new this.Entity(row) : null;
  }
}
