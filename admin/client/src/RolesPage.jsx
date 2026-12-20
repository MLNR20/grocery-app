import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'
import FormBuilder from './FormBuilder.jsx'

// The server refuses to change these.
const BUILT_IN = ['admin', 'customer']
const FIELDS = [
  { name: 'name', label: 'Role name', required: true, maxLength: 50 },
]

function RolesPage({ onSignOut }) {
  const [roles, setRoles] = useState(null)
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

  const load = useCallback(
    () => api.get('/roles').then((res) => setRoles(res.data)),
    [],
  )

  useEffect(() => {
    load().catch(fail)
  }, [load, fail])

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
      stopEdit()
      await load().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  function setActive(role, isActive) {
    return save(() =>
      isActive
        ? api.put(`/roles/${role.id}`, { name: role.name, isActive })
        : api.delete(`/roles/${role.id}`),
    )
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Roles</h1>
      <p className="mb-5 text-sm text-gray-500">
        The admin and customer roles are built in
      </p>

      <section className="card mb-6 p-5">
        <h2 className="mb-3 font-semibold">
          {editing ? `Edit ${editing.name}` : 'Add a role'}
        </h2>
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
      </section>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section className="card overflow-x-auto">
        {roles === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Roles could not be loaded' : 'Loading…'}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Role name</th>
                <th className="px-5 py-3">Role ID</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {roles.map((role) => (
                <tr key={role.id} className="hover:bg-green-50/50">
                  <td
                    className={`px-5 py-3 font-medium ${role.isActive ? '' : 'text-gray-400'}`}
                  >
                    {role.name}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-gray-500">
                    {role.id}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        role.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {role.isActive ? 'Active' : 'Inactive'}
                    </span>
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
                          className={`btn btn-secondary py-1.5 ${role.isActive ? 'text-red-700' : 'text-green-700'}`}
                          onClick={() => setActive(role, !role.isActive)}
                          disabled={busy}
                        >
                          {role.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

export default RolesPage
