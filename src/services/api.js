const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')
const SESSION_KEY = 'hardstore_session'

export function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return { token: null, user: null }

    const parsed = JSON.parse(raw)
    if (!parsed?.token || !parsed?.user?.id || !parsed?.user?.role) {
      return { token: null, user: null }
    }

    return {
      token: parsed.token,
      user: {
        id: parsed.user.id,
        name: parsed.user.name,
        email: parsed.user.email,
        role: parsed.user.role,
      },
    }
  } catch {
    return { token: null, user: null }
  }
}

export function writeSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

function getToken() {
  return readSession().token
}

async function request(path, options = {}) {
  const { body, headers, auth = true, ...rest } = options
  const token = getToken()

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error(
      `No se pudo conectar con el servidor (${API_URL}). Verificá que el backend esté en ejecución con "npm run server".`,
    )
  }

  if (response.status === 204) return null

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    const error = new Error(
      payload?.message || `La operación no se pudo completar (HTTP ${response.status}).`,
    )
    error.status = response.status
    error.errors = payload?.errors

    if (response.status === 401 && auth) {
      window.dispatchEvent(new Event('hardstore:unauthorized'))
    }

    throw error
  }

  return payload
}

export const authApi = {
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: credentials, auth: false }),
  register: (data) => request('/auth/register', { method: 'POST', body: data, auth: false }),
  me: () => request('/auth/me'),
}

export const productApi = {
  getAll: () => request('/products'),
  getById: (id) => request(`/products/${encodeURIComponent(id)}`),
  create: (product) => request('/products', { method: 'POST', body: product }),
  update: (id, product) =>
    request(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: product }),
  remove: (id) => request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const categoryApi = {
  getAll: () => request('/categories'),
  create: (category) => request('/categories', { method: 'POST', body: category }),
  update: (id, category) =>
    request(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: category }),
  remove: (id) => request(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const userApi = {
  getAll: () => request('/users'),
  create: (user) => request('/users', { method: 'POST', body: user }),
  update: (id, user) =>
    request(`/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: user }),
  updateRole: (id, role) =>
    request(`/users/${encodeURIComponent(id)}/role`, { method: 'PATCH', body: { role } }),
  remove: (id) => request(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const settingsApi = {
  get: () => request('/settings'),
  update: (settings) => request('/settings', { method: 'PATCH', body: settings }),
}

export const reviewApi = {
  getAll: () => request('/reviews'),
  getByProduct: (productId) => request(`/reviews?productId=${encodeURIComponent(productId)}`),
  create: (review) => request('/reviews', { method: 'POST', body: review }),
  update: (id, review) =>
    request(`/reviews/${encodeURIComponent(id)}`, { method: 'PATCH', body: review }),
  remove: (id) => request(`/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  vote: (id, vote) =>
    request(`/reviews/${encodeURIComponent(id)}/vote`, { method: 'POST', body: { vote } }),
}

export const orderApi = {
  getAll: (userId) =>
    request(`/orders${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`),
  getByUser: (userId) => request(`/orders?userId=${encodeURIComponent(userId)}`),
  getById: (id) => request(`/orders/${encodeURIComponent(id)}`),
  create: (order) => request('/orders', { method: 'POST', body: order }),
  updateStatus: (id, status) =>
    request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
  remove: (id) => request(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export { API_URL }
