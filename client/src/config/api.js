// Use same-origin in dev (Vite proxy → :5000). Override with VITE_API_URL for production.
export const API_BASE = import.meta.env.VITE_API_URL || ''

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${p}`
}
