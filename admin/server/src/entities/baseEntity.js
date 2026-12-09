/** Columns every audited table has. Entities extend this. */
export class BaseEntity {
  static fields = {
    id: 'id',
    dateCreated: 'date_created',
    dateUpdated: 'date_updated',
    isActive: 'is_active',
  };

  constructor(row) {
    Object.assign(this, row);
  }
}
