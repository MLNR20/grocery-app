import { Category } from '../entities/category.js';
import { EntityRepository } from './entityRepository.js';

export const categoryRepository = new EntityRepository(Category);
