import { useCallback, useState } from 'react'
import { api, errorMessage } from './api.js'
import DataTable from './DataTable.jsx'
import ExportPdfButton from './ExportPdfButton.jsx'
import FormBuilder from './FormBuilder.jsx'
import Modal from './Modal.jsx'
import { usePagedList } from './usePagedList.js'

const FIELDS = [
  { name: 'name', label: 'Name', required: true, maxLength: 100 },
  { name: 'description', label: 'Description', maxLength: 255 },
]

const COLUMNS = [
  { key: 'name', label: 'Name', sortable: true, className: 'font-medium' },
  {
    key: 'description',
    label: 'Description',
    sortable: true,
    className: 'text-gray-500',
    render: (category) => category.description || '—',
  },
]

const PDF_COLUMNS = [
  { label: 'Name', value: (category) => category.name },
  { label: 'Description', value: (category) => category.description },
]

// The order the list starts in.
const BY_NAME = { sort: 'name', dir: 'asc' }

function CategoriesPage({ onSignOut }) {
  // Which modal is open: null, or { category } where a null category adds one.
  const [modal, setModal] = useState(null)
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

  const list = usePagedList('/categories', fail, BY_NAME)
  const editing = modal?.category

  function open(category) {
    setError('')
    setModal({ category })
  }

  // Stays open while saving, so a refusal has somewhere to be shown.
  function close() {
    if (!busy) setModal(null)
  }

  // A refused save throws, and the form in the modal shows why.
  async function submit(values) {
    setBusy(true)
    try {
      await (editing
        ? api.put(`/categories/${editing.id}`, values)
        : api.post('/categories', values))
      setModal(null)
      if (!editing) list.showFirst()
      await list.reload().catch(fail)
    } finally {
      setBusy(false)
    }
  }

  // The server refuses while active products are still in the category.
  async function remove(category) {
    setBusy(true)
    setError('')
    try {
      await api.delete(`/categories/${category.id}`)
      await list.reload()
    } catch (err) {
      fail(err)
    }
    setBusy(false)
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Categories</h1>
      <p className="mb-5 text-sm text-gray-500">
        What products are filed under
      </p>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <DataTable
        list={list}
        columns={COLUMNS}
        searchLabel="Search name or description"
        addLabel="Add category"
        onAdd={() => open(null)}
        tools={
          <ExportPdfButton
            path="/categories"
            list={list}
            title="Categories"
            columns={PDF_COLUMNS}
            onError={fail}
          />
        }
        emptyMessage="No categories yet"
        failed={Boolean(error)}
        actions={(category) => (
          <>
            <button
              type="button"
              className="btn btn-secondary py-1.5"
              onClick={() => open(category)}
              disabled={busy}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-secondary py-1.5 text-red-700"
              onClick={() => remove(category)}
              disabled={busy}
            >
              Deactivate
            </button>
          </>
        )}
      />

      {modal && (
        <Modal
          title={editing ? `Edit ${editing.name}` : 'Add a category'}
          onClose={close}
        >
          <FormBuilder
            layout="column"
            fields={FIELDS}
            initialValues={editing}
            onSubmit={submit}
            submitLabel={editing ? 'Save changes' : 'Add category'}
            busyLabel="Saving…"
            onCancel={close}
            onSignOut={onSignOut}
          />
        </Modal>
      )}
    </>
  )
}

export default CategoriesPage
