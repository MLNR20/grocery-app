import { groceryRepository } from '../repositories/groceryRepository.js';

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
 * owner with two active items of the same name.
 *
 * item: what is being saved. Leave out `id` for a new item.
 */
export async function writeUniqueGrocery(res, status, item, write) {
  const refuse = () => res.status(409).json({ error: DUPLICATE, field: 'name' });
  // An inactive item cannot clash with anything.
  if (item.isActive !== false && (await hasActiveDuplicate(item))) {
    return refuse();
  }
  try {
    const written = await write();
    if (!written) return res.status(404).json({ error: 'Not found' });
    res.status(status).json(written);
  } catch (err) {
    // 23505: two requests at once both passed the check above, and the
    // groceries_one_active_name index stopped the second.
    if (err.code !== '23505') throw err;
    refuse();
  }
}
