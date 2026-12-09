import { Product } from '../entities/product.js';
import { EntityRepository } from './entityRepository.js';

export const productRepository = new EntityRepository(Product);
