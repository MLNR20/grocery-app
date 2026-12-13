import { GroceryItem } from '../entities/groceryItem.js';
import { EntityRepository } from './entityRepository.js';

export const groceryRepository = new EntityRepository(GroceryItem);
