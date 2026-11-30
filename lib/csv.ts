/**
 * RFC 4180 CSV parsing and formula-injection-safe serialisation.
 */

const FORMULA_PREFIX = /^[=+\-@\t\r]/

/** Neutralise spreadsheet formulas (CWE-1236) by prefixing a single quote. */
export function sanitizeCell(value: unknown): string {
  if (value === null || value === undefined) return ""
  const str = value instanceof Date ? value.toISOString() : String(value)
  return FORMULA_PREFIX.test(str) ? `'${str}` : str
}

function quote(value: string): string {
  return /[",\r\n]/.test(value) || /^\s|\s$/.test(value)
    ? `"${value.replace(/"/g, '""')}"`
    : value
}

export function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map((h) => quote(sanitizeCell(h)))]
  for (const row of rows)
    lines.push(row.map((cell) => quote(sanitizeCell(cell))))
  // BOM so Excel opens UTF-8 correctly; CRLF per RFC 4180.
  return "\uFEFF" + lines.map((l) => l.join(",")).join("\r\n") + "\r\n"
}

/** Undo `sanitizeCell` when re-importing our own exports. */
export function unsanitizeCell(value: string): string {
  return /^'[=+\-@\t\r]/.test(value) ? value.slice(1) : value
}

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "")
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      field += ch
      i++
      continue
    }
    if (ch === '"' && field === "") {
      inQuotes = true
      i++
      continue
    }
    if (ch === ",") {
      row.push(field)
      field = ""
      i++
      continue
    }
    if (ch === "\r" || ch === "\n") {
      row.push(field)
      field = ""
      rows.push(row)
      row = []
      if (ch === "\r" && text[i + 1] === "\n") i++
      i++
      continue
    }
    field += ch
    i++
  }
  if (field !== "" || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""))
}

/** Parse CSV with a header row into objects keyed by normalised header. */
export function parseCsvObjects(input: string): {
  headers: string[]
  records: Record<string, string>[]
} {
  const rows = parseCsv(input)
  if (rows.length === 0) return { headers: [], records: [] }
  const headers = rows[0].map((h) => h.trim())
  const records = rows.slice(1).map((cells) => {
    const record: Record<string, string> = {}
    headers.forEach((h, idx) => {
      record[h] = unsanitizeCell((cells[idx] ?? "").trim())
    })
    return record
  })
  return { headers, records }
}
