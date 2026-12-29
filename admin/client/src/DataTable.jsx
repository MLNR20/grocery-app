import { ArrowDown, ArrowUp, ArrowUpDown, Plus } from 'lucide-react'
import Card from './Card.jsx'
import { Pager, SearchBox } from './ListControls.jsx'

const PAGE_SIZES = [10, 25, 50, 100]

function SortIcon({ direction }) {
  const Icon =
    direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown
  return (
    <Icon
      className={`size-3.5 ${direction ? 'text-green-700' : 'text-gray-300'}`}
      aria-hidden="true"
    />
  )
}

/**
 * A table of records with a page-size picker, search, an add button, columns
 * that sort when clicked, and page buttons. The server does the searching,
 * sorting and paging.
 *
 * list: what usePagedList returns.
 * columns: [{ key, label, sortable, className, render(row) }]; without render
 *   the cell shows row[key]. A sortable key must be one the server searches.
 * actions(row): buttons for the last column.
 * tools: anything else for the toolbar, such as an export button.
 * failed: the list could not be loaded.
 */
function DataTable({
  list,
  columns,
  actions,
  searchLabel = 'Search',
  addLabel,
  onAdd,
  tools,
  emptyMessage = 'Nothing here yet',
  failed = false,
}) {
  const rows = list.items
  const span = columns.length + (actions ? 1 : 0)
  const note =
    rows === null
      ? failed
        ? 'The list could not be loaded'
        : 'Loading…'
      : rows.length === 0
        ? list.search
          ? 'Nothing matches your search'
          : emptyMessage
        : null

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-500">
          Show
          <select
            className="input py-1.5 text-sm"
            value={list.limit}
            onChange={(e) => list.setLimit(Number(e.target.value))}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          entries
        </label>
        <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
          <SearchBox list={list} label={searchLabel} className="w-full sm:w-64" />
          {tools}
          {onAdd && (
            <button
              type="button"
              className="btn btn-primary flex items-center gap-2"
              onClick={onAdd}
            >
              <Plus className="size-4" aria-hidden="true" />
              {addLabel}
            </button>
          )}
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              {columns.map((column) => {
                const direction =
                  list.sort === column.key ? list.dir : undefined
                return (
                  <th
                    key={column.key}
                    className="px-5 py-3"
                    aria-sort={
                      direction &&
                      (direction === 'asc' ? 'ascending' : 'descending')
                    }
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className="flex cursor-pointer items-center gap-1 uppercase hover:text-gray-800"
                        onClick={() => list.toggleSort(column.key)}
                      >
                        {column.label}
                        <SortIcon direction={direction} />
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                )
              })}
              {actions && <th className="px-5 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {note ? (
              <tr>
                <td colSpan={span} className="p-5 text-gray-500">
                  {note}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-green-50/50">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-5 py-3 ${column.className ?? ''}`}
                    >
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                  {actions && (
                    <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                      {actions(row)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
      <Pager list={list} />
    </>
  )
}

export default DataTable
