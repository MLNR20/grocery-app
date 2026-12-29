import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'
import Card from './Card.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import FormBuilder from './FormBuilder.jsx'
import { Pager, SearchBox } from './ListControls.jsx'
import { usePagedList } from './usePagedList.js'

const PDF_COLUMNS = [
  { label: 'Name', value: (product) => product.name },
  { label: 'Category', value: (product) => product.category },
  { label: 'Unit', value: (product) => product.unit },
]

/** The form's fields, with a drop-down of the categories to file it under. */
function productFields(categories, editing) {
  const options = categories.map((c) => ({ value: c.id, label: c.name }))
  // A product keeps showing its category even if that one is gone from the list.
  if (editing?.categoryId && !options.some((o) => o.value === editing.categoryId)) {
    options.push({ value: editing.categoryId, label: editing.category })
  }
  return [
    { name: 'name', label: 'Name', required: true, maxLength: 100 },
    {
      name: 'categoryId',
      label: 'Category',
      type: 'select',
      required: true,
      options: [{ value: '', label: 'Choose a category' }, ...options],
    },
    { name: 'unit', label: 'Unit', required: true, maxLength: 100 },
  ]
}

function ProductsPage({ onSignOut }) {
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

  const [categories, setCategories] = useState([])
  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data))
      .catch(fail)
  }, [fail])

  const list = usePagedList('/products', fail)
  const products = list.items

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

  function startEdit(product) {
    setEditing(product)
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
        ? api.put(`/products/${editing.id}`, values)
        : api.post('/products', values))
      if (!editing) list.showFirst()
      stopEdit()
      await load().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  function remove(product) {
    return save(async () => {
      await api.delete(`/products/${product.id}`)
      if (editing?.id === product.id) stopEdit()
    })
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Products</h1>
      <p className="mb-5 text-sm text-gray-500">
        Manage what shoppers see in the app
      </p>

      <Card
        className="mb-6"
        title={
          editing ? `Edit ${editing.name}` : 'Add a product'
        }
      >
        <FormBuilder
          key={editing?.id ?? 'new'}
          fields={productFields(categories, editing)}
          initialValues={editing}
          onSubmit={submit}
          submitLabel={editing ? 'Save changes' : 'Add product'}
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
        <SearchBox list={list} label="Search name or category" />
        <ExportPdfButton
          path="/products"
          list={list}
          title="Products"
          columns={PDF_COLUMNS}
          onError={fail}
          className="mb-3"
        />
      </div>
      <Card className="overflow-x-auto">
        {products === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Products could not be loaded' : 'Loading…'}
          </p>
        ) : products.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">
            {list.search ? 'Nothing matches your search' : 'No products yet'}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Unit</th>
                                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-green-50/50">
                  <td className="px-5 py-3 font-medium">
                    {product.name}
                  </td>
                  <td className="px-5 py-3">{product.category}</td>
                  <td className="px-5 py-3">{product.unit}</td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    <button
                      className="btn btn-secondary py-1.5"
                      onClick={() => startEdit(product)}
                      disabled={busy}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary py-1.5 text-red-700"
                      onClick={() => remove(product)}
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

export default ProductsPage
