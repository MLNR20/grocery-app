import { BaseRepository } from './baseRepository.js';

export const groceryRepository = new BaseRepository({
  table: 'groceries',
  fields: {
    userId: 'user_id',
    name: 'name',
    quantity: 'quantity',
    isBought: 'is_bought',
  },
});
