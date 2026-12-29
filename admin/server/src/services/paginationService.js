// Paging and search for any entity. Pass it a repository; the entity says which
// of its fields are searched, in `static searchable`.

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;
export const MAX_EXPORT = 5000;

/** A whole number from 1 up to `max`, or `fallback` for anything else. */
function positive(value, fallback, max) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1
    ? Math.min(number, max)
    : fallback;
}

/**
 * One page of a repository's active records.
 *
 * page, limit and search may come straight from a query string. scope narrows
 * the records further, such as { userId: 5 }; it cannot bring back inactive
 * ones.
 *
 * Returns { items, page, limit, total, totalPages }.
 */
export async function paginate(
  repository,
  { page, limit, search, scope = {}, orderBy, descending } = {},
) {
  const current = positive(page, DEFAULT_PAGE, 1_000_000_000);
  const size = positive(limit, DEFAULT_LIMIT, MAX_LIMIT);

  const { rows, total } = await repository.findPage({
    scope: { ...scope, isActive: true },
    search: typeof search === 'string' ? search.trim() : '',
    searchIn: repository.Entity.searchable ?? [],
    limit: size,
    offset: (current - 1) * size,
    orderBy,
    descending,
  });

  return {
    items: rows,
    page: current,
    limit: size,
    total,
    totalPages: Math.ceil(total / size),
  };
}

// Only searchable fields can be sorted by, so a password hash never can.
const sorting = (repository, { sort, dir }, order) =>
  repository.Entity.searchable?.includes(sort)
    ? { orderBy: sort, descending: dir === 'desc' }
    : order;

/**
 * A GET handler for ?page=&limit=&search=&sort=&dir=. Nothing else is taken
 * from the request; `order` is the { orderBy, descending } used without a sort.
 */
export const pageHandler = (repository, order) => async (req, res) => {
  const { page, limit, search } = req.query;
  const chosen = sorting(repository, req.query, order);
  res.json(await paginate(repository, { page, limit, search, ...chosen }));
};

/**
 * Every active record matching ?search=, in ?sort=&dir= order, for an export:
 * { items, total }. It stops at MAX_EXPORT items; total counts them all.
 */
export async function exportRows(repository, query, order) {
  const { search } = query;
  const { rows, total } = await repository.findPage({
    scope: { isActive: true },
    search: typeof search === 'string' ? search.trim() : '',
    searchIn: repository.Entity.searchable ?? [],
    limit: MAX_EXPORT,
    ...sorting(repository, query, order),
  });
  return { items: rows, total };
}

export const exportHandler = (repository, order) => async (req, res) => {
  res.json(await exportRows(repository, req.query, order));
};
