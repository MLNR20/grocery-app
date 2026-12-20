import { BaseEntity } from './baseEntity.js';

export class GroceryItem extends BaseEntity {
  static table = 'groceries';
  static searchable = ['name'];
  static fields = {
    ...BaseEntity.fields,
    userId: 'user_id',
    name: 'name',
    quantity: 'quantity',
    isBought: 'is_bought',
  };
}
