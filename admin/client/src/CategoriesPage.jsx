import { useCallback, useState } from 'react'
import { api, errorMessage } from './api.js'
import Card from './Card.jsx'
import FormBuilder from './FormBuilder.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

const FIELDS = [
  { name: 'name', label: 'Name', required: true, maxLength: 100 },
  { name: 'description', label: 'Description', maxLength: 255 },
]

function CategoriesPage({ onSignOut }) {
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

  const list = usePagedList('/categories', fail)
  const categories = list.items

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

  function startEdit(category) {
    setEditing(category)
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
        ? api.put(`/categories/${editing.id}`, values)
        : api.post('/categories', values))
      if (!editing) list.showFirst()
      stopEdit()
      await load().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  // The server refuses while active products are still in the category.
  function remove(category) {
    return save(async () => {
      await api.delete(`/categories/${category.id}`)
      if (editing?.id === category.id) stopEdit()
    })
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Categories</h1>
      <p className="mb-5 text-sm text-gray-500">
        What products are filed under
      </p>

      <Card
        className="mb-6"
        title={editing ? `Edit ${editing.name}` : 'Add a category'}
      >
        <FormBuilder
          key={editing?.id ?? 'new'}
          fields={FIELDS}
          initialValues={editing}
          onSubmit={submit}
          submitLabel={editing ? 'Save changes' : 'Add category'}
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

      <SearchBox list={list} label="Search name or description" />
      <Card className="overflow-x-auto">
        {categories === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Categories could not be loaded' : 'Loading…'}
          </p>
        ) : categories.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            {list.search ? 'Nothing matches your search' : 'No categories yet'}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-green-50/50">
                  <td className="px-5 py-3 font-medium">{category.name}</td>
                  <td className="px-5 py-3 text-gray-500">
                    {category.description || '—'}
                  </td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    <button
                      className="btn btn-secondary py-1.5"
                      onClick={() => startEdit(category)}
                      disabled={busy}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary py-1.5 text-red-700"
                      onClick={() => remove(category)}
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

export default CategoriesPage
