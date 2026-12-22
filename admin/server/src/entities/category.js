import { BaseEntity } from './baseEntity.js';

export class Category extends BaseEntity {
  static table = 'categories';
  static searchable = ['name', 'description'];
  static fields = {
    ...BaseEntity.fields,
    name: 'name',
    description: 'description',
  };
}
