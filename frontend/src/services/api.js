const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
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
