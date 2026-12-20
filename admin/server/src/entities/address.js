import { BaseEntity } from './baseEntity.js';

export class Address extends BaseEntity {
  static table = 'addresses';
  static searchable = ['label', 'address'];
  static fields = {
    ...BaseEntity.fields,
    userId: 'user_id',
    label: 'label',
    address: 'address',
    latitude: 'latitude',
    longitude: 'longitude',
  };
}
