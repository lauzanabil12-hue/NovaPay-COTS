export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const MOCK_BASE_URL = '/data'

async function request(path) {
  const response = await fetch(`${MOCK_BASE_URL}/${path}`)

  if (!response.ok) {
    throw new Error('Gagal memuat data. Coba lagi nanti.')
  }

  return response.json()
}

async function requestDashboard() {
  const response = await fetch(`${API_BASE_URL}/dashboard/stats`)

  if (!response.ok) {
    throw new Error('Gagal memuat statistik Dashboard dari server.')
  }

  return response.json()
}

export const getDashboard = async () => {
  const result = await requestDashboard()

  return {
    balance: {
      amount: result.balance ?? 0,
      withdrawFee: 3500,
    },
    dataReady: result.dataReady ?? false,
    stats: [
      {
        title: 'Transaksi Hari Ini',
        subtitle: 'Total transaksi hari ini',
        value: result.transactionsToday ?? 0,
        format: 'currency',
      },
      {
        title: 'Transaksi Bulan Ini',
        subtitle: 'Total transaksi bulan ini',
        value: result.transactionsMonth ?? 0,
        format: 'currency',
      },
      {
        title: 'Transaksi Tahun Ini',
        subtitle: 'Total transaksi tahun ini',
        value: result.transactionsYear ?? 0,
        format: 'currency',
      },
      {
        title: 'Total Transaksi Pending',
        subtitle: 'Menunggu pembayaran',
        value: result.pendingAmount ?? 0,
        format: 'currency',
      },
      {
        title: 'Volume My QRIS',
        subtitle: 'Bulan ini',
        value: result.qrisVolume ?? 0,
        format: 'currency',
      },
      {
        title: 'Success Rate',
        subtitle: 'Transaksi berhasil',
        value: result.successRate ?? 0,
        format: 'percent',
      },
    ],
  }
}

export const getProducts = () => request('products.json')
export const getTransactions = () => request('transactions.json')
export const getUsers = () => request('users.json')
export const getFeatures = () => request('features.json')
export const getEndpoints = () => request('endpoints.json')

// ============================================================
// AUTH API (backend NestJS sungguhan, bukan mock)
// ============================================================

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

/** POST /auth/ai-security-check -> { score, level, issues, advice, source } */
export const checkPasswordSecurity = (password) =>
  apiRequest('/auth/ai-security-check', { method: 'POST', body: { password } })

/** GET /users/profile (butuh JWT) */
export const getUserProfile = (token = getToken()) =>
  apiRequest('/users/profile', { token })

/** PATCH /users/profile -> { message, user } */
export const updateUserProfile = (payload, token = getToken()) =>
  apiRequest('/users/profile', { method: 'PATCH', body: payload, token })

/** PATCH /users/password -> { message } */
export const changeUserPassword = (payload, token = getToken()) =>
  apiRequest('/users/password', { method: 'PATCH', body: payload, token })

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

/** Baca klaim `exp` dari JWT tanpa memverifikasi tanda tangan (itu tugas backend). */
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    if (!payload.exp) return false
    return payload.exp * 1000 <= Date.now()
  } catch {
    // Token tidak berbentuk JWT -> anggap tidak dipakai.
    return true
  }
}

/**
 * Dipakai penjaga rute. Token yang sudah kedaluwarsa dianggap tidak login
 * dan sesinya dibersihkan, supaya tidak masuk halaman yang langsung gagal 401.
 */
export function isLoggedIn() {
  const token = getToken()

  if (!token) return false

  if (isTokenExpired(token)) {
    clearSession()
    return false
  }

  return true
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}
