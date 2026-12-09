import { BaseEntity } from './baseEntity.js';

export class Product extends BaseEntity {
  static table = 'products';
  static fields = {
    ...BaseEntity.fields,
    name: 'name',
    category: 'category',
    unit: 'unit',
  };
}
