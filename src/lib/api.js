export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || 'request_failed'), { status: r.status, data })
  return data
}
// Minimal payload sent to the server (prices are resolved server-side)
export const cartPayload = (cart) => cart.map(({ id, qty, filling, custom, bundle }) => ({ id, qty, filling, custom, bundle }))
