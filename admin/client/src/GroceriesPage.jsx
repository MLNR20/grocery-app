import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'
import Card from './Card.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import FormBuilder from './FormBuilder.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

const PATH = '/admin/groceries'
const ITEM_FIELDS = [
  { name: 'name', label: 'Name', required: true },
  {
    name: 'quantity',
    label: 'Quantity',
    type: 'number',
    required: true,
    min: 1,
    max: 1000000,
    defaultValue: 1,
    className: 'w-28',
  },
  { name: 'isBought', label: 'Bought', type: 'checkbox' },
]

function GroceriesPage({ onSignOut }) {
  const [owners, setOwners] = useState([])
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

  const list = usePagedList(PATH, fail)
  const items = list.items

  const { reload } = list
  const loadOwners = useCallback(
    () => api.get(`${PATH}/owners`).then((res) => setOwners(res.data)),
    [],
  )
  const load = () => Promise.all([reload(), loadOwners()])

  useEffect(() => {
    loadOwners().catch(fail)
  }, [loadOwners, fail])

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

  function ownerName(id) {
    const owner = owners.find((o) => o.id === id)
    return owner ? `${owner.firstName} ${owner.lastName}` : `User ${id}`
  }

  const pdfColumns = [
    { label: 'Name', value: (item) => item.name },
    { label: 'Owner', value: (item) => ownerName(item.userId) },
    { label: 'Quantity', value: (item) => item.quantity },
    { label: 'Bought', value: (item) => (item.isBought ? 'Yes' : 'No') },
  ]

  // An item keeps its owner, so only a new one asks for it.
  const fields = editing
    ? ITEM_FIELDS
    : [
        {
          name: 'userId',
          label: 'Owner',
          type: 'select',
          required: true,
          options: [
            { value: '', label: 'Choose a user' },
            ...owners.map((o) => ({
              value: o.id,
              label: `${o.firstName} ${o.lastName} (${o.email})`,
            })),
          ],
        },
        ...ITEM_FIELDS,
      ]

  function startEdit(item) {
    setEditing(item)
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
        ? api.put(`${PATH}/${editing.id}`, values)
        : api.post(PATH, { ...values, userId: Number(values.userId) }))
      if (!editing) list.showFirst()
      stopEdit()
      await load().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  function remove(item) {
    return save(async () => {
      await api.delete(`${PATH}/${item.id}`)
      if (editing?.id === item.id) stopEdit()
    })
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Groceries</h1>
      <p className="mb-5 text-sm text-gray-500">
        Manage everyone&apos;s grocery lists
      </p>

      <Card
        className="mb-6"
        title={
          editing
            ? `Edit ${editing.name} for ${ownerName(editing.userId)}`
            : 'Add an item'
        }
      >
        <FormBuilder
          key={editing?.id ?? 'new'}
          fields={fields}
          initialValues={editing}
          onSubmit={submit}
          submitLabel={editing ? 'Save changes' : 'Add item'}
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
        <SearchBox list={list} label="Search item name" />
        <ExportPdfButton
          path={PATH}
          list={list}
          title="Groceries"
          columns={pdfColumns}
          onError={fail}
          className="mb-3"
        />
      </div>
      <Card className="overflow-x-auto">
        {items === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Groceries could not be loaded' : 'Loading…'}
          </p>
        ) : items.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            {list.search ? 'Nothing matches your search' : 'No grocery items yet'}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Owner</th>
                <th className="px-5 py-3">Quantity</th>
                <th className="px-5 py-3">Bought</th>
                                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-green-50/50">
                  <td className="px-5 py-3 font-medium">
                    {item.name}
                  </td>
                  <td className="px-5 py-3">{ownerName(item.userId)}</td>
                  <td className="px-5 py-3">{item.quantity}</td>
                  <td className="px-5 py-3">{item.isBought ? 'Yes' : 'No'}</td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    <button
                      className="btn btn-secondary py-1.5"
                      onClick={() => startEdit(item)}
                      disabled={busy}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary py-1.5 text-red-700"
                      onClick={() => remove(item)}
                      disabled={busy}
                    >
                      Deactivate
                    </button>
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

export default GroceriesPage
