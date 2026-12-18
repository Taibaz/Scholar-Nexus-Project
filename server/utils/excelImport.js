const XLSX = require('xlsx')

function normalizeKey(k) {
  return String(k || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
}

function parseUploadBuffer(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer' })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const raw = XLSX.utils.sheet_to_json(sheet, { defval: '' })
  return raw.map(row => {
    const out = {}
    for (const [k, v] of Object.entries(row)) {
      out[normalizeKey(k)] = typeof v === 'string' ? v.trim() : v
    }
    return out
  })
}

function csvEscape(v) {
  const s = String(v ?? '')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s.replace(/"/g, '""')}"`
  return s
}

function toCsv(headers, exampleRow) {
  const lines = [headers.join(',')]
  if (exampleRow) lines.push(exampleRow.map(csvEscape).join(','))
  return lines.join('\n')
}

module.exports = { parseUploadBuffer, toCsv }
