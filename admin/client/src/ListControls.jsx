// The search box above a paged table and the page buttons below it. Both take
// the list that usePagedList returns.

export function SearchBox({ list, label, className = 'mb-3 w-full sm:max-w-xs' }) {
  return (
    <input
      type="search"
      className={`input ${className}`}
      value={list.search}
      onChange={(e) => list.setSearch(e.target.value)}
      placeholder={label}
      aria-label={label}
    />
  )
}

export function Pager({ list }) {
  if (list.items === null) return null
  return (
    <nav
      className="mt-3 flex items-center justify-between gap-3 text-sm text-gray-500"
      aria-label="Pages"
    >
      <p>
        {list.total} {list.total === 1 ? 'record' : 'records'}
        {list.totalPages > 0 && ` · page ${list.page} of ${list.totalPages}`}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-secondary py-1.5"
          onClick={() => list.setPage(list.page - 1)}
          disabled={list.page <= 1}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary py-1.5"
          onClick={() => list.setPage(list.page + 1)}
          disabled={list.page >= list.totalPages}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
