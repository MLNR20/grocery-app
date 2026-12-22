import { categoryRepository } from '../repositories/categoryRepository.js';
import { writeUnique } from './writeUnique.js';

// Only one active category per name, ignoring case. Deactivated ones do not
// count, so their name can be used again.
const DUPLICATE = 'A category with that name already exists';

/** Whether another active category has this name. */
export async function hasActiveDuplicate({ name, id }) {
  const active = await categoryRepository.findAll({ isActive: true });
  const wanted = name.toLowerCase();
  return active.some(
    (category) => category.id !== id && category.name.toLowerCase() === wanted,
  );
}

/**
 * Runs `write` and sends the category it returns, unless that would leave two
 * active categories with the same name. The categories_one_active_name index
 * catches two requests at once.
 *
 * category: what is being saved. Leave out `id` for a new one.
 */
export function writeUniqueCategory(res, status, category, write) {
  return writeUnique(res, status, {
    message: DUPLICATE,
    write,
    isDuplicate: async () =>
      category.isActive !== false && (await hasActiveDuplicate(category)),
  });
}
