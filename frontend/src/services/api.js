// API client for the AgenDA backend (FastAPI).
//
// Dev:  requests go to /api on the Vite dev server, which proxies them to
//       http://127.0.0.1:8000 (see vite.config.js) — same origin, no CORS.
// Prod: defaults to http://localhost:8000; override with VITE_API_URL at build time.
const API_BASE =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '/api' : 'http://localhost:8000')

export const TOKEN_KEY = 'agenda_token'

const BACKEND_DOWN = 'Cannot reach the AgenDA backend — start it with "uvicorn app:app --reload" in the backend folder.'

function headers() {
  const token = localStorage.getItem(TOKEN_KEY)
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function request(method, path, body, timeoutMs = 10000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: headers(),
      signal: controller.signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
    const raw = await res.text()
    let data = {}
    try {
      data = raw ? JSON.parse(raw) : {}
    } catch {
      /* non-JSON body (proxy error page, plain-text 500) */
    }
    if (!res.ok) {
      const detail = Array.isArray(data.detail)
        ? data.detail.map((d) => d.msg).join(', ')
        : data.detail
      if (detail) throw new Error(detail)
      // The Vite proxy answers an empty 5xx when nothing listens on :8000;
      // FastAPI answers a plain-text 500 on unhandled errors (e.g. MongoDB down).
      if (res.status >= 500 && !raw) throw new Error(BACKEND_DOWN)
      if (res.status >= 500) throw new Error(`Backend error (${res.status}) — check the backend terminal; MongoDB may be stopped.`)
      throw new Error(`Request failed (${res.status})`)
    }
    return data
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Request timed out — backend unreachable')
    if (err instanceof TypeError) throw new Error(BACKEND_DOWN) // network error / CORS
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export const api = {
  // Auth
  login: (email, password) => request('POST', '/auth/login', { email, password }),
  register: (payload) => request('POST', '/auth/register', payload),
  me: () => request('GET', '/auth/me'),
  updateMe: (payload) => request('PUT', '/auth/me', payload),

  // Search
  search: (query, history = [], filters = {}) =>
    request('POST', '/search/tdr', { query, history, filters }, 60000),
  getFilters: () => request('GET', '/search/filters'),
  getStatus: () => request('GET', '/search/status'),
  getHistory: () => request('GET', '/search/history'),
  clearHistory: () => request('DELETE', '/search/history'),

  // Admin
  getUsers: () => request('GET', '/admin/users'),
  createUser: (payload) => request('POST', '/admin/users', payload),
  updateUser: (id, payload) => request('PUT', `/admin/users/${id}`, payload),
  approveUser: (id) => request('PUT', `/admin/users/${id}/approve`),
  revokeUser: (id) => request('PUT', `/admin/users/${id}/revoke`),
  deleteUser: (id) => request('DELETE', `/admin/users/${id}`),
}
