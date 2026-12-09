import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from './api.js'

const EMPTY = { name: '', category: '', unit: '' }
const FIELDS = [
  ['name', 'Name'],
  ['category', 'Category'],
  ['unit', 'Unit'],
]

function ProductsPage({ onSignOut }) {
  const [products, setProducts] = useState(null)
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
    () => api.get('/products/all').then((res) => setProducts(res.data)),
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

  function startEdit(product) {
    setEditing(product)
    setForm({
      name: product.name,
      category: product.category,
      unit: product.unit,
    })
    setError('')
  }

  function stopEdit() {
    setEditing(null)
    setForm(EMPTY)
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    const saved = await save(() =>
      editing
        ? api.put(`/products/${editing.id}`, form)
        : api.post('/products', form),
    )
    if (saved) stopEdit()
  }

  function setActive(product, isActive) {
    return save(() =>
      isActive
        ? api.put(`/products/${product.id}`, { ...product, isActive })
        : api.delete(`/products/${product.id}`),
    )
  }

  const activeCount = products?.filter((p) => p.isActive).length ?? 0

  return (
    <>
      <h1 className="text-2xl font-semibold">Products</h1>
      <p className="mb-5 text-sm text-gray-500">
        {products === null
          ? 'Manage what shoppers see in the app'
          : `${activeCount} of ${products.length} shown in the app`}
      </p>

      <section className="card mb-6 p-5">
        <h2 className="mb-3 font-semibold">
          {editing ? `Edit ${editing.name}` : 'Add a product'}
        </h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
          {FIELDS.map(([key, label]) => (
            <label key={key} className="field flex-1 basis-40">
              {label}
              <input
                className="input"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                maxLength={100}
                required
              />
            </label>
          ))}
          <button className="btn btn-primary" disabled={busy}>
            {editing ? 'Save changes' : 'Add product'}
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
        {products === null ? (
          <p className="p-5 text-sm text-gray-500">
            {error ? 'Products could not be loaded' : 'Loading…'}
          </p>
        ) : products.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No products yet</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Unit</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-green-50/50">
                  <td
                    className={`px-5 py-3 font-medium ${product.isActive ? '' : 'text-gray-400'}`}
                  >
                    {product.name}
                  </td>
                  <td className="px-5 py-3">{product.category}</td>
                  <td className="px-5 py-3">{product.unit}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        product.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {product.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="space-x-2 px-5 py-2 text-right whitespace-nowrap">
                    <button
                      className="btn btn-secondary py-1.5"
                      onClick={() => startEdit(product)}
                      disabled={busy}
                    >
                      Edit
                    </button>
                    <button
                      className={`btn btn-secondary py-1.5 ${product.isActive ? 'text-red-700' : 'text-green-700'}`}
                      onClick={() => setActive(product, !product.isActive)}
                      disabled={busy}
                    >
                      {product.isActive ? 'Deactivate' : 'Activate'}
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

export default ProductsPage
