import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'

// Mirrors the server: what can be granted, and which roles cannot be.
const RESOURCES = ['groceries', 'products', 'roles', 'users']
const FLAGS = [
  ['canRead', 'Read'],
  ['canWrite', 'Write'],
  ['canUpdate', 'Update'],
  ['canDelete', 'Delete'],
]
const BUILT_IN = ['admin', 'customer']

const EMPTY = {
  roleId: '',
  resource: RESOURCES[0],
  canRead: false,
  canWrite: false,
  canUpdate: false,
  canDelete: false,
}

function PermissionsPage({ onSignOut }) {
  const [permissions, setPermissions] = useState(null)
  const [roles, setRoles] = useState([])
  const [form, setForm] = useState(EMPTY)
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
    () =>
      Promise.all([api.get('/permissions'), api.get('/roles')]).then(
        ([permissionList, roleList]) => {
          setPermissions(permissionList.data)
          setRoles(roleList.data)
        },
      ),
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

  const roleName = (id) => roles.find((r) => r.id === id)?.name ?? id
  const choices = roles.filter((r) => r.isActive && !BUILT_IN.includes(r.name))

  function startEdit(permission) {
    setEditing(permission)
    setForm(permission)
    setError('')
  }

  function stopEdit() {
    setEditing(null)
    setForm(EMPTY)
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    const flags = Object.fromEntries(FLAGS.map(([key]) => [key, form[key]]))
    const saved = await save(() =>
      editing
        ? api.put(`/permissions/${editing.id}`, flags)
        : api.post('/permissions', {
            roleId: form.roleId,
            resource: form.resource,
            ...flags,
          }),
    )
    if (saved) stopEdit()
  }

  function setActive(permission, isActive) {
    return save(() =>
      isActive
        ? api.put(`/permissions/${permission.id}`, { isActive })
        : api.delete(`/permissions/${permission.id}`),
    )
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Permissions</h1>
      <p className="mb-5 text-sm text-gray-500">
        Choose what each staff role may do. Admins can already do everything.
      </p>

      <section className="card mb-6 p-5">
        <h2 className="mb-3 font-semibold">
          {editing
            ? `Edit ${roleName(editing.roleId)} on ${editing.resource}`
            : 'Add a permission'}
        </h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
          {!editing && (
            <>
              <label className="field flex-1 basis-40">
                Role
                <select
                  className="input"
                  value={form.roleId}
                  onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                  required
                >
                  <option value="">Choose a role</option>
                  {choices.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field flex-1 basis-40">
                Resource
                <select
                  className="input"
                  value={form.resource}
                  onChange={(e) =>
                    setForm({ ...form, resource: e.target.value })
                  }
                >
                  {RESOURCES.map((resource) => (
                    <option key={resource} value={resource}>
                      {resource}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <fieldset className="flex flex-wrap items-center gap-4 py-2">
            <legend className="sr-only">Allowed actions</legend>
            {FLAGS.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-green-600"
                  checked={form[key]}
                  onChange={(e) =>
                    setForm({ ...form, [key]: e.target.checked })
                  }
                />
                {label}
              </label>
            ))}
          </fieldset>
          <button className="btn btn-primary" disabled={busy}>
            {editing ? 'Save changes' : 'Add permission'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={stopEdit}
            >
              Cancel
            </button>
          )}
        </form>
        {!editing && permissions !== null && choices.length === 0 && (
          <p className="mt-3 text-sm text-gray-500">
            Add a role on the Roles page first.
          </p>
        )}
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
        {permissions === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Permissions could not be loaded' : 'Loading…'}
          </p>
        ) : permissions.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No permissions yet</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Resource</th>
                <th className="px-5 py-3">Allowed</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {permissions.map((permission) => (
                <tr key={permission.id} className="hover:bg-green-50/50">
                  <td
                    className={`px-5 py-3 font-medium ${permission.isActive ? '' : 'text-gray-400'}`}
                  >
                    {roleName(permission.roleId)}
                  </td>
                  <td className="px-5 py-3">{permission.resource}</td>
                  <td className="px-5 py-3">
                    {FLAGS.filter(([key]) => permission[key])
                      .map(([, label]) => label)
                      .join(', ') || 'Nothing'}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        permission.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {permission.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    <button
                      className="btn btn-secondary py-1.5"
                      onClick={() => startEdit(permission)}
                      disabled={busy}
                    >
                      Edit
                    </button>
                    <button
                      className={`btn btn-secondary py-1.5 ${permission.isActive ? 'text-red-700' : 'text-green-700'}`}
                      onClick={() => setActive(permission, !permission.isActive)}
                      disabled={busy}
                    >
                      {permission.isActive ? 'Deactivate' : 'Activate'}
                    </button>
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

export default PermissionsPage
