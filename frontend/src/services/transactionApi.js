const API_BASE = 'http://localhost:3000/transactions'

export async function getTransactionDashboardData() {
  const [listRes, summaryRes] = await Promise.all([
    fetch(`${API_BASE}?page=1&limit=50`),
    fetch(`${API_BASE}/summary`),
  ])

  if (!listRes.ok || !summaryRes.ok) {
    throw new Error('Gagal memuat data transaksi dari server')
  }

  const listJson = await listRes.json()
  const summaryJson = await summaryRes.json()

  return {
    transactions: listJson.data || listJson || [],
    summary: summaryJson,
  }
}

export async function getAiTransactionSummary() {
  const res = await fetch(`${API_BASE}/ai-summary`)
  if (!res.ok) throw new Error('Gagal memuat ringkasan AI')
  return res.json()
}

export async function patchTransactionStatus(id, status) {
  const res = await fetch(`${API_BASE}/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
  if (!res.ok) throw new Error('Gagal mengubah status transaksi')
  return res.json()
}