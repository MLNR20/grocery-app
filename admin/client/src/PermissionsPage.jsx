import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'
import Card from './Card.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import FormBuilder from './FormBuilder.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

// Mirrors the server: what can be granted, and which roles cannot be.
const RESOURCES = ['categories', 'groceries', 'products', 'roles', 'users']
const FLAGS = [
  ['canRead', 'View'],
  ['canWrite', 'Create'],
  ['canUpdate', 'Update'],
  ['canDelete', 'Delete'],
  ['canDeactivate', 'Deactivate'],
  ['canExportPdf', 'Export PDF'],
]
const BUILT_IN = ['admin', 'customer']

const FLAG_FIELDS = FLAGS.map(([name, label]) => ({
  name,
  label,
  type: 'checkbox',
}))

const allowed = (permission) =>
  FLAGS.filter(([key]) => permission[key])
    .map(([, label]) => label)
    .join(', ') || 'Nothing'

function PermissionsPage({ onSignOut }) {
  const [roles, setRoles] = useState([])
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

  const list = usePagedList('/permissions', fail)
  const permissions = list.items

  const { reload } = list
  // Every role, for the names in the table and the choices in the form.
  const loadRoles = useCallback(
    () => api.get('/roles').then((res) => setRoles(res.data)),
    [],
  )
  const load = () => Promise.all([reload(), loadRoles()])

  useEffect(() => {
    loadRoles().catch(fail)
  }, [loadRoles, fail])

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

  const pdfColumns = [
    { label: 'Role', value: (permission) => roleName(permission.roleId) },
    { label: 'Resource', value: (permission) => permission.resource },
    { label: 'Allowed', value: allowed },
  ]

  // The role and resource are fixed once a permission exists.
  const fields = editing
    ? FLAG_FIELDS
    : [
        {
          name: 'roleId',
          label: 'Role',
          type: 'select',
          required: true,
          options: [
            { value: '', label: 'Choose a role' },
            ...choices.map((r) => ({ value: r.id, label: r.name })),
          ],
        },
        {
          name: 'resource',
          label: 'Resource',
          type: 'select',
          defaultValue: RESOURCES[0],
          options: RESOURCES.map((r) => ({ value: r, label: r })),
        },
        ...FLAG_FIELDS,
      ]

  function startEdit(permission) {
    setEditing(permission)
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
        ? api.put(`/permissions/${editing.id}`, values)
        : api.post('/permissions', values))
      if (!editing) list.showFirst()
      stopEdit()
      await load().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  function remove(permission) {
    return save(async () => {
      await api.delete(`/permissions/${permission.id}`)
      if (editing?.id === permission.id) stopEdit()
    })
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Permissions</h1>
      <p className="mb-5 text-sm text-gray-500">
        Choose what each staff role may do. Admins can already do everything.
        Delete is not used yet: nothing is permanently deleted.
      </p>

      <Card
        className="mb-6"
        title={
          editing
            ? `Edit ${roleName(editing.roleId)} on ${editing.resource}`
            : 'Add a permission'
        }
      >
        <FormBuilder
          key={editing?.id ?? 'new'}
          fields={fields}
          initialValues={editing}
          onSubmit={submit}
          submitLabel={editing ? 'Save changes' : 'Add permission'}
          onCancel={editing ? stopEdit : undefined}
          onSignOut={onSignOut}
          disabled={busy}
        />
        {!editing && permissions !== null && choices.length === 0 && (
          <p className="mt-3 text-sm text-gray-500">
            Add a role on the Roles page first.
          </p>
        )}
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
        <SearchBox list={list} label="Search resource" />
        <ExportPdfButton
          path="/permissions"
          list={list}
          title="Permissions"
          columns={pdfColumns}
          onError={fail}
          className="mb-3"
        />
      </div>
      <Card className="overflow-x-auto">
        {permissions === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Permissions could not be loaded' : 'Loading…'}
          </p>
        ) : permissions.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            {list.search ? 'Nothing matches your search' : 'No permissions yet'}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Resource</th>
                <th className="px-5 py-3">Allowed</th>
                                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {permissions.map((permission) => (
                <tr key={permission.id} className="hover:bg-green-50/50">
                  <td className="px-5 py-3 font-medium">
                    {roleName(permission.roleId)}
                  </td>
                  <td className="px-5 py-3">{permission.resource}</td>
                  <td className="px-5 py-3">{allowed(permission)}</td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    {roleName(permission.roleId) === 'admin' ? (
                      <span className="text-gray-400">Built in</span>
                    ) : (
                      <>
                        <button
                          className="btn btn-secondary py-1.5"
                          onClick={() => startEdit(permission)}
                          disabled={busy}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary py-1.5 text-red-700"
                          onClick={() => remove(permission)}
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

export default PermissionsPage
