import { groceryRepository } from '../repositories/groceryRepository.js';
import { writeUnique } from './writeUnique.js';

// A product is on a user's list once: only one active item per name, ignoring
// case. Deleted items do not count, so the name can be added again.
const DUPLICATE = 'That item is already on the list';

/** Whether the user has another active item with this name. */
export async function hasActiveDuplicate({ userId, name, id }) {
  const active = await groceryRepository.findAll({ userId, isActive: true });
  const wanted = name.toLowerCase();
  return active.some(
    (item) => item.id !== id && item.name.toLowerCase() === wanted,
  );
}

/**
 * Runs `write` and sends the item it returns, unless that would leave the
 * owner with two active items of the same name. The groceries_one_active_name
 * index catches two requests at once.
 *
 * item: what is being saved. Leave out `id` for a new item.
 */
export function writeUniqueGrocery(res, status, item, write) {
  return writeUnique(res, status, {
    message: DUPLICATE,
    write,
    // An inactive item cannot clash with anything.
    isDuplicate: async () =>
      item.isActive !== false && (await hasActiveDuplicate(item)),
  });
}
