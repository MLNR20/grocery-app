import { BaseEntity } from './baseEntity.js';

export class Product extends BaseEntity {
  static table = 'products';
  static searchable = ['name', 'category'];
  static fields = {
    ...BaseEntity.fields,
    name: 'name',
    category: 'category',
    categoryId: 'category_id',
    unit: 'unit',
  };
}
