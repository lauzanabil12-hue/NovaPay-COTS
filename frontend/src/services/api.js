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

const API_BASE = 'http://localhost:3000/transactions';

export async function getTransactionDashboardData() {
  const [listRes, summaryRes] = await Promise.all([
    fetch(`${API_BASE}?page=1&limit=50`),
    fetch(`${API_BASE}/summary`),
  ]);

  if (!listRes.ok || !summaryRes.ok) {
    throw new Error('Gagal memuat data transaksi dari server');
  }

  const listJson = await listRes.json();
  const summaryJson = await summaryRes.json();

  return {
    transactions: listJson.data || listJson || [],
    summary: summaryJson,
  };
}

export async function getAiTransactionSummary() {
  const res = await fetch(`${API_BASE}/ai-summary`);
  if (!res.ok) throw new Error('Gagal memuat ringkasan AI');
  return res.json();
}

export async function patchTransactionStatus(id, status) {
  const res = await fetch(`${API_BASE}/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Gagal mengubah status transaksi');
  return res.json();
}