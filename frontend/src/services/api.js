// Centralised API client. Set VITE_API_BASE_URL (e.g. https://api.example.com/api/v1) at build time.
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
export const apiEnabled = Boolean(BASE)
export const ORIGIN = BASE ? new URL(BASE, window.location.href).origin : ''

export class ApiError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details }
}

const KEY = 'pf_session'
export const session = {
  get() { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } },
  set(t) { sessionStorage.setItem(KEY, JSON.stringify(t)) },
  clear() { sessionStorage.removeItem(KEY) }
}

async function send(path, { method = 'GET', body, form, auth } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const s = session.get()
  if (auth && s) headers.Authorization = 'Bearer ' + s.access_token
  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: form || (body !== undefined ? JSON.stringify(body) : undefined) })
  } catch { throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.') }
  if (res.status === 204) return null
  let data = null
  try { data = await res.json() } catch { /* non-JSON body */ }
  if (!res.ok) throw new ApiError(res.status, data?.error?.message || `Request failed (${res.status})`, data?.error?.details)
  return data
}

let refreshing = null
async function refresh() {
  const s = session.get()
  if (!s?.refresh_token) throw new ApiError(401, 'Session expired')
  refreshing ||= send('/auth/refresh', { method: 'POST', body: { refresh_token: s.refresh_token } })
    .then(t => { session.set(t); return t }).catch(e => { session.clear(); throw e }).finally(() => { refreshing = null })
  return refreshing
}

export async function request(path, opt = {}) {
  try { return await send(path, opt) } catch (e) {
    if (e.status === 401 && opt.auth && session.get()) { await refresh(); return send(path, opt) }
    throw e
  }
}

export const api = {
  portfolio: () => request('/portfolio'),
  contact: (b) => request('/contact', { method: 'POST', body: b }),
  login: async (email, password) => { const t = await request('/auth/login', { method: 'POST', body: { email, password } }); session.set(t); return t },
  logout: async () => { const s = session.get(); session.clear(); if (s) try { await send('/auth/logout', { method: 'POST', body: { refresh_token: s.refresh_token } }) } catch { /* already gone */ } },
  me: () => request('/auth/me', { auth: true })
}
export const adm = {
  get: (p) => request(p, { auth: true }),
  post: (p, body) => request(p, { method: 'POST', body, auth: true }),
  put: (p, body) => request(p, { method: 'PUT', body, auth: true }),
  patch: (p, body) => request(p, { method: 'PATCH', body, auth: true }),
  del: (p) => request(p, { method: 'DELETE', auth: true }),
  upload: (p, file) => { const f = new FormData(); f.append('file', file); return request(p, { method: 'POST', form: f, auth: true }) }
}
