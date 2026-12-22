/**
 * Runs `write` and sends what it returns, unless `isDuplicate()` says the
 * result would repeat a name that must be unique.
 *
 * A second request that arrives at the same moment passes isDuplicate() too, so
 * the table also has a unique index; its 23505 error is answered the same way.
 */
export async function writeUnique(
  res,
  status,
  { message, isDuplicate, write, field = 'name' },
) {
  const refuse = () => res.status(409).json({ error: message, field });
  if (await isDuplicate()) return refuse();
  try {
    const written = await write();
    if (!written) return res.status(404).json({ error: 'Not found' });
    res.status(status).json(written);
  } catch (err) {
    if (err.code !== '23505') throw err;
    refuse();
  }
}
