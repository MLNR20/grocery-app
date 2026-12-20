import { OrderItem } from '../entities/orderItem.js';
import { EntityRepository } from './entityRepository.js';

export const orderItemRepository = new EntityRepository(OrderItem);
