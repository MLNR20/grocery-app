// A small PDF writer for tables: landscape A4 pages in the built-in Courier
// font, whose letters are all one width. It only has the Western European
// characters; any other is printed as "?".

const PAGE = { width: 842, height: 595, margin: 36 }
const SIZE = 8
const LINE = 11
const CHAR = SIZE * 0.6
const GAP = 2

// Characters the PDF font keeps at a different code than Unicode does.
const SPECIAL = {
  '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93,
  '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97,
}

/** One byte per character, on one line. */
function clean(value) {
  const text = String(value ?? '').normalize('NFC').replace(/\s+/g, ' ')
  return Array.from(text, (char) => {
    const code = char.codePointAt(0)
    if ((code >= 0x20 && code < 0x7f) || (code >= 0xa0 && code <= 0xff)) {
      return char
    }
    return String.fromCharCode(SPECIAL[char] ?? 0x3f)
  }).join('')
}

/** Splits text into lines of at most `width`, at spaces where it can. */
function wrap(text, width) {
  const lines = []
  let line = ''
  for (let word of text.split(' ')) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line)
      line = ''
    }
    while (word.length > width) {
      lines.push(word.slice(0, width))
      word = word.slice(width)
    }
    line = line ? `${line} ${word}` : word
  }
  lines.push(line)
  return lines
}

/** How many characters wide each column is, narrowing the widest until it fits. */
function columnWidths(table) {
  const room =
    Math.floor((PAGE.width - 2 * PAGE.margin) / CHAR) -
    GAP * (table[0].length - 1)
  const widths = table[0].map((_, i) =>
    Math.max(1, ...table.map((row) => row[i].length)),
  )
  while (widths.reduce((sum, w) => sum + w, 0) > room) {
    widths[widths.indexOf(Math.max(...widths))] -= 1
  }
  return widths
}

const escape = (text) => text.replace(/[\\()]/g, '\\$&')

const write = (text, x, y, font = 'F1', size = SIZE) =>
  `BT /${font} ${size} Tf ${x} ${y} Td (${escape(text)}) Tj ET`

/** A table row as the text lines it takes, padded into columns. */
function rowLines(cells, widths) {
  const wrapped = cells.map((cell, i) => wrap(cell, widths[i]))
  const height = Math.max(...wrapped.map((lines) => lines.length))
  return Array.from({ length: height }, (_, line) =>
    wrapped
      .map((lines, i) => (lines[line] ?? '').padEnd(widths[i] + GAP))
      .join('')
      .trimEnd(),
  )
}

/**
 * The bytes of a PDF holding one table, with the heading row on every page.
 *
 * columns: [{ label, value(row) }].
 */
export function tablePdf({ title, note = '', columns, rows }) {
  const table = [
    columns.map((column) => clean(column.label)),
    ...rows.map((row) => columns.map((column) => clean(column.value(row)))),
  ]
  const widths = columnWidths(table)
  const [head, ...body] = table.map((cells) => rowLines(cells, widths))

  const top = PAGE.height - PAGE.margin
  const firstRow = top - 44 - head.length * LINE - 4
  // The last lines of a page are left for its number.
  const fits = Math.floor((firstRow - PAGE.margin - 2 * LINE) / LINE) + 1

  const pages = [[]]
  for (const lines of body) {
    // A row moves to the next page rather than splitting, unless it cannot fit.
    let page = pages.at(-1)
    if (page.length && page.length + lines.length > fits) {
      pages.push((page = []))
    }
    for (const line of lines) {
      if (page.length === fits) pages.push((page = []))
      page.push(line)
    }
  }

  const contents = pages.map((lines, number) =>
    [
      write(clean(title), PAGE.margin, top - 14, 'F2', 14),
      write(clean(note), PAGE.margin, top - 28),
      ...head.map((line, i) =>
        write(line, PAGE.margin, top - 44 - i * LINE, 'F2'),
      ),
      `0.5 w ${PAGE.margin} ${firstRow + LINE - 2} m ${PAGE.width - PAGE.margin} ${firstRow + LINE - 2} l S`,
      ...lines.map((line, i) => write(line, PAGE.margin, firstRow - i * LINE)),
      write(`Page ${number + 1} of ${pages.length}`, PAGE.margin, PAGE.margin),
    ].join('\n'),
  )

  // Objects 1 to 4 are fixed; each page then has itself and its contents.
  const font = (name) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`
  const kids = contents.map((_, i) => `${5 + i * 2} 0 R`).join(' ')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${contents.length} >>`,
    font('Courier'),
    font('Courier-Bold'),
    ...contents.flatMap((content, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ]),
  ]

  // The file ends with where each object starts, counted in bytes.
  let file = '%PDF-1.4\n'
  const starts = objects.map((object, i) => {
    const start = file.length
    file += `${i + 1} 0 obj\n${object}\nendobj\n`
    return start
  })
  const xref = file.length
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  file += starts
    .map((start) => `${String(start).padStart(10, '0')} 00000 n \n`)
    .join('')
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`

  return Uint8Array.from(file, (char) => char.charCodeAt(0))
}
