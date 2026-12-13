// Semua pengambilan data lewat file ini.
// Datanya ada di folder public/data (mock API), diambil pakai fetch.

const BASE_URL = '/data'

// Jeda kecil supaya tampilan loading kelihatan, seperti memanggil server sungguhan
const DELAY = 500

async function request(path) {
  await new Promise((resolve) => setTimeout(resolve, DELAY))

  const response = await fetch(`${BASE_URL}/${path}`)

  if (!response.ok) {
    throw new Error('Gagal memuat data. Coba lagi nanti.')
  }

  return response.json()
}

export const getDashboard = () => request('dashboard.json')
export const getProducts = () => request('products.json')
export const getTransactions = () => request('transactions.json')
export const getUsers = () => request('users.json')
export const getFeatures = () => request('features.json')
export const getEndpoints = () => request('endpoints.json')

// ============================================================
// AUTH API (backend NestJS sungguhan, bukan mock)
// ============================================================

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export const getLandingStats = () => apiRequest('/public/landing-stats')
export const sendInquiry = (body) => apiRequest('/inquiries', { method: 'POST', body })

/** Ambil pesan error dari response backend NestJS. */
async function parseError(response) {
  let message = 'Terjadi kesalahan pada server. Coba lagi nanti.'

  try {
    const data = await response.json()

    if (Array.isArray(data?.message)) {
      message = data.message.join(', ')
    } else if (typeof data?.message === 'string') {
      message = data.message
    }
  } catch {
    // Response bukan JSON, pakai pesan default.
  }

  return new Error(message)
}

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.')
  }

  if (!response.ok) {
    if (response.status === 429) throw new Error('Terlalu banyak permintaan. Coba lagi dalam satu menit.')
    throw await parseError(response)
  }

  return response.json()
}

/** POST /auth/register */
export const registerUser = (payload) =>
  apiRequest('/auth/register', { method: 'POST', body: payload })

/** POST /auth/login -> { access_token, user } */
export const loginUser = (payload) =>
  apiRequest('/auth/login', { method: 'POST', body: payload })

/** GET /auth/profile (butuh JWT) */
export const getAuthProfile = (token = getToken()) =>
  apiRequest('/auth/profile', { token })

// --- Helper penyimpanan sesi di localStorage ---

export const getToken = () => localStorage.getItem('token')

export function saveSession({ access_token, user }) {
  localStorage.setItem('token', access_token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}
