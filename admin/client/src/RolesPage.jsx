import { useCallback, useState } from 'react'
import { api, errorMessage } from './api.js'
import Card from './Card.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import FormBuilder from './FormBuilder.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

// The server refuses to change these.
const BUILT_IN = ['admin', 'customer']
const FIELDS = [
  { name: 'name', label: 'Role name', required: true, maxLength: 50 },
]

const PDF_COLUMNS = [
  { label: 'Role name', value: (role) => role.name },
  { label: 'Role ID', value: (role) => role.id },
]

function RolesPage({ onSignOut }) {
  const [editing, setEditing] = useState(null)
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

  const list = usePagedList('/roles', fail)
  const roles = list.items

  const load = list.reload

  // Runs a change, then reloads. Returns whether the change was saved.
  async function save(change) {
    setBusy(true)
    setError('')
    try {
      await change()
    } catch (err) {
      fail(err)
      setBusy(false)
      return false
    }
    await load().catch(fail)
    setBusy(false)
    return true
  }

  function startEdit(role) {
    setEditing(role)
    setError('')
  }

  function stopEdit() {
    setEditing(null)
    setError('')
  }

  // A refused save throws, and the form shows why.
  async function submit(values) {
    setBusy(true)
    setError('')
    try {
      await (editing
        ? api.put(`/roles/${editing.id}`, values)
        : api.post('/roles', values))
      if (!editing) list.showFirst()
      stopEdit()
      await load().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  function remove(role) {
    return save(async () => {
      await api.delete(`/roles/${role.id}`)
      if (editing?.id === role.id) stopEdit()
    })
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Roles</h1>
      <p className="mb-5 text-sm text-gray-500">
        The admin and customer roles are built in
      </p>

      <Card
        className="mb-6"
        title={
          editing ? `Edit ${editing.name}` : 'Add a role'
        }
      >
        <FormBuilder
          key={editing?.id ?? 'new'}
          fields={FIELDS}
          initialValues={editing}
          onSubmit={submit}
          submitLabel={editing ? 'Save changes' : 'Add role'}
          onCancel={editing ? stopEdit : undefined}
          onSignOut={onSignOut}
          disabled={busy}
        />
      </Card>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-x-3">
        <SearchBox list={list} label="Search role name" />
        <ExportPdfButton
          path="/roles"
          list={list}
          title="Roles"
          columns={PDF_COLUMNS}
          onError={fail}
          className="mb-3"
        />
      </div>
      <Card className="overflow-x-auto">
        {roles === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Roles could not be loaded' : 'Loading…'}
          </p>
        ) : roles.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            Nothing matches your search
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Role name</th>
                <th className="px-5 py-3">Role ID</th>
                                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {roles.map((role) => (
                <tr key={role.id} className="hover:bg-green-50/50">
                  <td className="px-5 py-3 font-medium">
                    {role.name}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-gray-500">
                    {role.id}
                  </td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    {BUILT_IN.includes(role.name) ? (
                      <span className="text-gray-400">Built in</span>
                    ) : (
                      <>
                        <button
                          className="btn btn-secondary py-1.5"
                          onClick={() => startEdit(role)}
                          disabled={busy}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary py-1.5 text-red-700"
                          onClick={() => remove(role)}
                          disabled={busy}
                        >
                          Deactivate
                        </button>
                      </>
                    )}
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

export default RolesPage
