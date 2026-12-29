import { useState } from 'react'
import { FileDown } from 'lucide-react'
import { api } from './api.js'
import { tablePdf } from './pdf.js'

function download(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Not at once: the browser may not have read it yet.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * Downloads a list as a PDF: every record matching its search, in its order,
 * not only the page on screen. The server decides who may, at
 * GET `${path}/export`.
 *
 * list: what usePagedList returns.
 * columns: [{ label, value(row) }], the text of each cell.
 * onError: called with a failed request's error.
 */
function ExportPdfButton({
  path,
  list,
  title,
  columns,
  onError,
  className = '',
}) {
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    try {
      const { search, sort, dir } = list
      const { data } = await api.get(`${path}/export`, {
        params: { search, sort, dir },
      })
      const { items, total } = data
      const note = [
        `Exported ${new Date().toLocaleString()}`,
        items.length < total
          ? `first ${items.length} of ${total} records`
          : `${total} ${total === 1 ? 'record' : 'records'}`,
        search && `search: ${search}`,
      ]
        .filter(Boolean)
        .join(' · ')
      const today = new Date().toISOString().slice(0, 10)
      download(
        tablePdf({ title, note, columns, rows: items }),
        `${title.toLowerCase().replaceAll(' ', '-')}-${today}.pdf`,
      )
    } catch (err) {
      onError(err)
    }
    setBusy(false)
  }

  return (
    <button
      type="button"
      className={`btn btn-secondary flex items-center gap-2 ${className}`}
      onClick={run}
      disabled={busy}
    >
      <FileDown className="size-4" aria-hidden="true" />
      {busy ? 'Exporting…' : 'Export PDF'}
    </button>
  )
}

export default ExportPdfButton
