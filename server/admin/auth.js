// Admin authentication — fully separate from customer auth.
//  • own collection (admins), own sessions, own cookie scoped to /api/admin with SameSite=Strict
//  • CSRF: per-session token, required in `x-csrf-token` for every non-GET request + Origin check
//  • unauthenticated requests to admin routes get 404 (routes are not discoverable)
import crypto from 'node:crypto'
import * as db from '../db.js'
import { body, cookies, cookie, isProd, EMAIL, limited, clientIp } from '../http.js'
import { hash, verify } from '../auth.js'

const COOKIE = isProd ? '__Host-moda.admin' : 'moda.admin'
const TTL = 12 * 3600 // seconds
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')
const cookieOpts = { path: isProd ? '/' : '/api/admin', sameSite: 'Strict' } // __Host- prefix requires Path=/
export const ROLES = ['admin', 'staff']
export const publicAdmin = (a) => a && ({ id: a.id, email: a.email, name: a.name, role: a.role, active: a.active, createdAt: a.createdAt, lastLoginAt: a.lastLoginAt })

export function bootstrapAdmin() {
  if (db.all('admins').length) return
  const email = (process.env.ADMIN_EMAIL || (isProd ? '' : 'admin@modasweets.com')).toLowerCase()
  const password = process.env.ADMIN_PASSWORD || (isProd ? '' : 'ModaAdmin#2026')
  if (!email || !password) return console.warn('⚠️  No admin user. Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first admin.')
  db.upsert('admins', { id: db.uid('ad_'), email, name: 'Owner', role: 'admin', active: true, passwordHash: hash(password), createdAt: new Date().toISOString() })
  console.log(`👤 First admin created: ${email}${isProd ? '' : ' / ' + password + '  (dev only — change it!)'}`)
}

export function getAdminSession(req) {
  const tok = cookies(req)[COOKIE]; if (!tok) return null
  const s = db.find('admin_sessions', (x) => x.tokenHash === sha(tok))
  if (!s || new Date(s.expires) < new Date()) return null
  const admin = db.find('admins', s.adminId)
  if (!admin || !admin.active) return null
  return { admin, csrf: s.csrf, id: s.id }
}

const sameOrigin = (req) => {
  const origin = req.headers.origin || req.headers.referer
  if (!origin) return true // non-browser clients (no cookies sent cross-site anyway)
  try { const host = req.headers['x-forwarded-host'] || req.headers.host; return new URL(origin).host === host } catch { return false }
}

/** Wrap a handler: guard(['admin','staff'], fn). fn(req, url, param, ctx) with ctx.admin set. */
export const guard = (roles, fn) => async (req, url, param, ctx) => {
  const s = getAdminSession(req)
  if (!s) return [404, { error: 'not_found' }]
  if (!roles.includes(s.admin.role)) return [403, { error: 'forbidden' }]
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (!sameOrigin(req)) return [403, { error: 'bad_origin' }]
    const t = req.headers['x-csrf-token'] || ''
    if (!t || t.length !== s.csrf.length || !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(s.csrf))) return [403, { error: 'csrf' }]
  }
  return fn(req, url, param, { ...ctx, admin: s.admin, adminSession: s })
}

export const adminAuthRoutes = {
  'POST /api/admin/auth/login': async (req) => {
    const ip = clientIp(req); const b = await body(req); const email = String(b.email || '').trim().toLowerCase()
    if (limited('adm-ip:' + ip, 10, 15 * 60e3) || limited('adm:' + email, 5, 15 * 60e3)) return [429, { error: 'too_many_attempts' }]
    if (!sameOrigin(req)) return [403, { error: 'bad_origin' }]
    const a = db.find('admins', (x) => x.email === email)
    const ok = a && a.active && verify(String(b.password || ''), a.passwordHash)
    if (!a) verify('x', 'scrypt$00$00') // keep timing similar
    db.upsert('audit', { id: db.uid('au_'), at: new Date().toISOString(), adminId: a?.id || null, email, action: ok ? 'auth.login' : 'auth.login_failed', target: null, ip })
    if (!ok) return [401, { error: 'invalid_credentials' }]
    const token = crypto.randomBytes(32).toString('base64url'); const csrf = crypto.randomBytes(24).toString('base64url')
    db.remove('admin_sessions', (s) => new Date(s.expires) < new Date())
    db.upsert('admin_sessions', { id: db.uid('as_'), tokenHash: sha(token), adminId: a.id, csrf, ip, ua: String(req.headers['user-agent'] || '').slice(0, 200), expires: new Date(Date.now() + TTL * 1000).toISOString() })
    db.upsert('admins', { ...a, lastLoginAt: new Date().toISOString() })
    return [200, { admin: publicAdmin(a), csrf }, { 'Set-Cookie': cookie(COOKIE, token, TTL, cookieOpts) }]
  },
  'GET /api/admin/auth/session': (req) => { const s = getAdminSession(req); return s ? [200, { admin: publicAdmin(s.admin), csrf: s.csrf }] : [401, { error: 'unauthenticated' }] },
  'POST /api/admin/auth/logout': guard(ROLES, (req, url, p, { adminSession }) => { db.remove('admin_sessions', (s) => s.id === adminSession.id); return [200, { ok: true }, { 'Set-Cookie': cookie(COOKIE, '', 0, cookieOpts) }] }),
  'POST /api/admin/auth/password': guard(ROLES, async (req, url, p, { admin }) => {
    const b = await body(req)
    if (!verify(String(b.current || ''), admin.passwordHash)) return [401, { error: 'wrong_password' }]
    if (!strongPassword(b.next)) return [422, { error: 'weak_password' }]
    db.upsert('admins', { ...admin, passwordHash: hash(b.next) }); db.remove('admin_sessions', (s) => s.adminId === admin.id && s.tokenHash !== sha(cookies(req)[COOKIE]))
    return [200, { ok: true }]
  }),
}
export const strongPassword = (p) => typeof p === 'string' && p.length >= 10 && /[A-Za-z]/.test(p) && /\d/.test(p)
export { EMAIL }
