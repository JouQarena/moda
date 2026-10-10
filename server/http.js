export const body = (req, max = 1e6) => new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > max) req.destroy() }); req.on('end', () => { try { ok(JSON.parse(b || '{}')) } catch { ok({}) } }) })
export const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=').map(decodeURIComponent)).filter((x) => x[0]))
export const isProd = process.env.NODE_ENV === 'production'
export const cookie = (name, value, maxAge, { path = '/', sameSite = 'Lax' } = {}) => `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=${sameSite}; Max-Age=${maxAge}${isProd ? '; Secure' : ''}`
export const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress
export const PHONE = /^01[0125][0-9]{8}$/
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Rate limiter. Local: in memory. With Supabase: stored in the `ratelimit` collection so every serverless instance shares it.
import * as db from './db.js'
const hits = new Map()
export function limited(key, max, windowMs) {
  const now = Date.now()
  if (!db.remote) { const h = (hits.get(key) || []).filter((t) => now - t < windowMs); h.push(now); hits.set(key, h); return h.length > max }
  const id = 'rl_' + Buffer.from(key).toString('base64url').slice(0, 120); const rec = db.find('ratelimit', id)
  const h = (rec?.t || []).filter((t) => now - t < windowMs); h.push(now); db.upsert('ratelimit', { id, t: h.slice(-(max + 5)), exp: now + windowMs }); return h.length > max
}
