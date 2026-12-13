export const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export async function integrationRequest(path, { method = 'GET', body, apiKey } = {}) {
  const token = localStorage.getItem('token') || localStorage.getItem('access_token')
  if (!apiKey && !token) throw new Error('Login merchant diperlukan untuk fitur integrasi API.')
  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(apiKey ? { 'x-api-key': apiKey } : { Authorization: `Bearer ${token}` }),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : data?.message || `HTTP ${response.status}`)
  return data
}
