const API_BASE_URL = 'http://localhost:5000'

function resolveUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`
  return `${API_BASE_URL}/${url}`
}

export async function apiFetch(url, options = {}) {
  const finalUrl = resolveUrl(url)
  const res = await fetch(finalUrl, options)
  const contentType = res.headers.get('content-type') || ''
  const text = await res.text()

  if (!contentType.includes('application/json') && text.trim().startsWith('<')) {
    throw new Error(
      'Server returned HTML instead of JSON. Restart the backend (node index.js in server folder) and use the Vite dev URL.'
    )
  }

  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      throw new Error('Invalid response from server')
    }
  }

  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`)
  return data
}

export function authHeaders(token, json = true) {
  const h = { Authorization: `Bearer ${token}` }
  if (json) h['Content-Type'] = 'application/json'
  return h
}
