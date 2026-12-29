import { useCallback, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { errorMessage } from './api.js'
import Card from './Card.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

const when = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'medium',
})

// Refused and failed requests stand out.
const resultColour = (status) =>
  status >= 400 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'

const PDF_COLUMNS = [
  { label: 'When', value: (e) => when.format(new Date(e.dateCreated)) },
  {
    label: 'Who',
    value: (e) => (e.user ? e.user.email : 'Not signed in'),
  },
  { label: 'Action', value: (e) => e.action },
  { label: 'Method', value: (e) => e.method },
  {
    label: 'Record',
    value: (e) => (e.entityId ? `${e.resource} #${e.entityId}` : e.resource),
  },
  { label: 'Fields', value: (e) => e.fields.join(', ') },
  { label: 'Result', value: (e) => e.statusCode },
  { label: 'IP', value: (e) => e.ip },
]

/** Read-only: every change made through the API, newest first. */
function AuditLogPage({ onSignOut }) {
  const [error, setError] = useState('')

  const fail = useCallback(
    (err) => {
      // The session could not be refreshed, so go back to sign-in.
      if (err.response?.status === 401) onSignOut()
      else setError(errorMessage(err))
    },
    [onSignOut],
  )

  const list = usePagedList('/admin/audit-logs', fail)
  const entries = list.items

  function refresh() {
    setError('')
    list.reload().catch(fail)
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Audit log</h1>
          <p className="mb-5 text-sm text-gray-500">
            Who changed what. Only field names are kept, never what was typed.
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

      <div className="flex flex-wrap items-start justify-between gap-x-3">
        <SearchBox list={list} label="Search action, resource, record or IP" />
        <ExportPdfButton
          path="/admin/audit-logs"
          list={list}
          title="Audit log"
          columns={PDF_COLUMNS}
          onError={fail}
          className="mb-3"
        />
      </div>
      <Card className="overflow-x-auto">
        {entries === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'The log could not be loaded' : 'Loading…'}
          </p>
        ) : entries.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            {list.search ? 'Nothing matches your search' : 'Nothing logged yet'}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">When</th>
                <th className="px-5 py-3">Who</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Record</th>
                <th className="px-5 py-3">Result</th>
                <th className="px-5 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {entries.map((entry) => (
                <tr key={entry.id} className="align-top hover:bg-green-50/50">
                  <td className="px-5 py-3 whitespace-nowrap text-gray-500">
                    {when.format(new Date(entry.dateCreated))}
                  </td>
                  <td className="px-5 py-3">
                    {entry.user ? (
                      <>
                        <p className="font-medium">
                          {entry.user.firstName} {entry.user.lastName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {entry.user.email}
                        </p>
                      </>
                    ) : (
                      <span className="text-gray-400">Not signed in</span>
                    )}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <p className="font-medium">{entry.action}</p>
                    <p className="text-xs text-gray-500">{entry.method}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p>
                      {entry.resource}
                      {entry.entityId && (
                        <span className="ml-1 font-mono text-xs text-gray-500">
                          #{entry.entityId}
                        </span>
                      )}
                    </p>
                    {entry.fields.length > 0 && (
                      <p className="text-xs text-gray-500">
                        {entry.fields.join(', ')}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${resultColour(entry.statusCode)}`}
                    >
                      {entry.statusCode}
                    </span>
                    <span className="ml-2 text-xs text-gray-400">
                      {entry.durationMs} ms
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs whitespace-nowrap text-gray-500">
                    {entry.ip}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Pager list={list} />
    </>
  )
}

export default AuditLogPage
