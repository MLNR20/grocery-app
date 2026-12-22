import { Product } from '../entities/product.js';
import { EntityRepository } from './entityRepository.js';

class ProductRepository extends EntityRepository {
  constructor() {
    super(Product);
  }

  /** How many active products are filed under the category. */
  async countActiveIn(categoryId) {
    return (await this.findAll({ categoryId, isActive: true })).length;
  }

  /** Products keep a copy of their category's name; renames update the copy. */
  async renameCategory(categoryId, name) {
    await this.db.query(
      'UPDATE products SET category = $1, date_updated = now() WHERE category_id = $2',
      [name, categoryId],
    );
  }
}

export const productRepository = new ProductRepository();
