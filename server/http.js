export const body = (req, max = 1e6) => new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > max) req.destroy() }); req.on('end', () => { try { ok(JSON.parse(b || '{}')) } catch { ok({}) } }) })
export const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=').map(decodeURIComponent)).filter((x) => x[0]))
export const isProd = process.env.NODE_ENV === 'production'
export const cookie = (name, value, maxAge, { path = '/', sameSite = 'Lax' } = {}) => `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=${sameSite}; Max-Age=${maxAge}${isProd ? '; Secure' : ''}`
export const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress
export const PHONE = /^01[0125][0-9]{8}$/
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// naive in-memory rate limiter
const hits = new Map()
export function limited(key, max, windowMs) { const now = Date.now(); const h = (hits.get(key) || []).filter((t) => now - t < windowMs); h.push(now); hits.set(key, h); return h.length > max }
