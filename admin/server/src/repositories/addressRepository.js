import { Address } from '../entities/address.js';
import { EntityRepository } from './entityRepository.js';

export const addressRepository = new EntityRepository(Address);
