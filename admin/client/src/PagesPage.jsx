import { useCallback, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { api, errorMessage } from './api.js'
import DataTable from './DataTable.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import { usePagedList } from './usePagedList.js'

const when = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const date = (value) => when.format(new Date(value))

const COLUMNS = [
  { key: 'title', label: 'Title', sortable: true, className: 'font-medium' },
  {
    key: 'name',
    label: 'Name',
    sortable: true,
    className: 'font-mono text-xs text-gray-500',
  },
  {
    key: 'dateCreated',
    label: 'First shown',
    className: 'text-gray-500 whitespace-nowrap',
    render: (page) => date(page.dateCreated),
  },
  {
    key: 'dateUpdated',
    label: 'Last shown',
    className: 'text-gray-500 whitespace-nowrap',
    render: (page) => date(page.dateUpdated),
  },
]

const PDF_COLUMNS = [
  { label: 'Title', value: (page) => page.title },
  { label: 'Name', value: (page) => page.name },
  { label: 'First shown', value: (page) => date(page.dateCreated) },
  { label: 'Last shown', value: (page) => date(page.dateUpdated) },
]

// The order the list starts in.
const BY_TITLE = { sort: 'title', dir: 'asc' }

/** The screens this app has shown. They add themselves when first opened. */
function PagesPage({ onSignOut }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const fail = useCallback(
    (err) => {
      // The session could not be refreshed, so go back to sign-in.
      if (err.response?.status === 401) onSignOut()
      else setError(errorMessage(err))
    },
    [onSignOut],
  )

  const list = usePagedList('/pages', fail, BY_TITLE)

  function refresh() {
    setError('')
    list.reload().catch(fail)
  }

  async function remove(page) {
    setBusy(true)
    setError('')
    try {
      await api.delete(`/pages/${page.id}`)
      await list.reload()
    } catch (err) {
      fail(err)
    }
    setBusy(false)
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pages</h1>
          <p className="mb-5 text-sm text-gray-500">
            Screens this app has shown. A new one is added when first opened.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary flex items-center gap-2 py-1.5"
          onClick={refresh}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <DataTable
        list={list}
        columns={COLUMNS}
        searchLabel="Search title or name"
        emptyMessage="No pages yet"
        tools={
          <ExportPdfButton
            path="/pages"
            list={list}
            title="Pages"
            columns={PDF_COLUMNS}
            onError={fail}
          />
        }
        failed={Boolean(error)}
        actions={(page) => (
          <button
            type="button"
            className="btn btn-secondary py-1.5 text-red-700"
            onClick={() => remove(page)}
            disabled={busy}
          >
            Deactivate
          </button>
        )}
      />
    </>
  )
}

export default PagesPage
