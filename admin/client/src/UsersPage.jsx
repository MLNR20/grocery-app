import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'
import Card from './Card.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

function UsersPage({ admin, onSignOut }) {
  const [roles, setRoles] = useState([])
  // Roles picked but not saved yet: { userId: roleId }
  const [picked, setPicked] = useState({})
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

  const list = usePagedList('/users', fail)
  const users = list.items

  const { reload } = list
  const loadRoles = useCallback(
    () => api.get('/roles').then((res) => setRoles(res.data)),
    [],
  )
  const load = () => Promise.all([reload(), loadRoles()])

  useEffect(() => {
    loadRoles().catch(fail)
  }, [loadRoles, fail])

  function forget(userId) {
    setPicked((current) => {
      const rest = { ...current }
      delete rest[userId]
      return rest
    })
  }

  async function save(user) {
    setBusy(true)
    setError('')
    try {
      await api.put(`/users/${user.id}/role`, { roleId: picked[user.id] })
      forget(user.id)
    } catch (err) {
      fail(err)
    }
    // Reload either way, in case the roles changed meanwhile.
    await load().catch(fail)
    setBusy(false)
  }

  const pdfColumns = [
    { label: 'Name', value: (user) => `${user.firstName} ${user.lastName}` },
    { label: 'Email', value: (user) => user.email },
    {
      label: 'Role',
      value: (user) => roles.find((r) => r.id === user.roleId)?.name,
    },
  ]

  return (
    <>
      <h1 className="text-2xl font-semibold">Users</h1>
      <p className="mb-5 text-sm text-gray-500">
        Choose each person's role. Only the admin role can open this admin site.
      </p>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-x-3">
        <SearchBox list={list} label="Search name or email" />
        <ExportPdfButton
          path="/users"
          list={list}
          title="Users"
          columns={pdfColumns}
          onError={fail}
          className="mb-3"
        />
      </div>
      <Card className="overflow-x-auto">
        {users === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Users could not be loaded' : 'Loading…'}
          </p>
        ) : users.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            Nothing matches your search
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => {
                const isMe = user.id === admin.id
                const roleId = picked[user.id] ?? user.roleId
                return (
                  <tr key={user.id} className="hover:bg-green-50/50">
                    <td className="px-5 py-3 font-medium">
                      {user.firstName} {user.lastName}
                      {isMe && <span className="text-gray-400"> (you)</span>}
                    </td>
                    <td className="px-5 py-3">{user.email}</td>
                    <td className="px-5 py-2">
                      <select
                        className="input py-1.5 text-sm"
                        aria-label={`Role for ${user.email}`}
                        value={roleId}
                        disabled={isMe || busy}
                        onChange={(e) =>
                          e.target.value === user.roleId
                            ? forget(user.id)
                            : setPicked({
                                ...picked,
                                [user.id]: e.target.value,
                              })
                        }
                      >
                        {roles
                          // An inactive role shows only for whoever has it.
                          .filter((r) => r.isActive || r.id === user.roleId)
                          .map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                              {r.isActive ? '' : ' (inactive)'}
                            </option>
                          ))}
                      </select>
                    </td>
                    <td className="px-5 py-2 text-right">
                      {picked[user.id] && (
                        <button
                          className="btn btn-primary py-1.5"
                          onClick={() => save(user)}
                          disabled={busy}
                        >
                          Save
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>
      <Pager list={list} />
    </>
  )
}

export default UsersPage
