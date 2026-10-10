// Admin access — uses the SAME accounts, login form and session as customers.
//  • users.role: 'customer' (default) | 'staff' (orders only) | 'admin'
//  • every admin API route is wrapped in guard(): role is re-read from the DB on EVERY request → 403 for anyone else
//  • CSRF: per-session token (HMAC of the session id), required in `x-csrf-token` on every non-GET + Origin check
//  • the first admin can only come from ADMIN_EMAIL / ADMIN_PASSWORD (or the dev default); later admins are created by an admin
import crypto from 'node:crypto'
import * as db from '../db.js'
import { isProd } from '../http.js'
import { hash, getSession, roleOf } from '../auth.js'

export const ROLES = ['admin', 'staff']
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')
const csrfFor = (sid) => crypto.createHmac('sha256', SECRET).update('csrf:' + sid).digest('base64url')
export const publicAdmin = (u) => u && ({ id: u.id, email: u.email, name: u.name, role: roleOf(u), owner: u.owner === true, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt || null })

// The boss: the first admin. Nobody can edit, demote or remove them (only they can edit their own name/password).
export function ensureOwner() {
  if (db.find('users', (u) => u.owner === true)) return
  const first = db.filter('users', (u) => u.role === 'admin').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0]
  if (first) db.upsert('users', { ...first, owner: true })
}
export function bootstrapAdmin() { bootstrapAdmin_(); ensureOwner() }
function bootstrapAdmin_() {
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase(); const envPw = process.env.ADMIN_PASSWORD || ''
  if (db.find('users', (u) => u.role === 'admin') && !envEmail) return
  const email = envEmail || (isProd ? '' : 'admin@modasweets.com'); const password = envPw || (isProd ? '' : 'ModaAdmin#2026')
  if (!email) return console.warn('⚠️  No admin user. Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first admin.')
  if (db.find('audit', (a) => a.action === 'admin.bootstrap' && a.target === email)) return // one-time: never re-promote after an admin changed it
  const existing = db.find('users', (u) => u.email === email)
  if (existing?.role === 'admin') return
  if (db.find('users', (u) => u.role === 'admin') && !existing) return // env only bootstraps; once admins exist, manage them from /admin
  if (!existing && !password) return console.warn('⚠️  ADMIN_PASSWORD is required to create the first admin.')
  const now = new Date().toISOString()
  db.upsert('users', existing
    ? { ...existing, role: 'admin', ...(envPw ? { passwordHash: hash(envPw), providers: [...new Set([...(existing.providers || []), 'credentials'])] } : {}) }
    : { id: db.uid('u_'), createdAt: now, name: 'Owner', email, role: 'admin', passwordHash: hash(password), providers: ['credentials'], wishlist: [], addresses: [], prefs: { email: true, sms: false, marketing: false } })
  db.upsert('audit', { id: db.uid('au_'), at: now, adminId: null, email: 'system', action: 'admin.bootstrap', target: email, ip: 'env' })
  console.log(`👤 Admin ready: ${email}${!isProd && !envPw ? ' / ' + password + '  (dev default — change it from your account page!)' : ''}`)
}

const sameOrigin = (req) => {
  const origin = req.headers.origin || req.headers.referer
  if (!origin) return true // non-browser clients (cookies are SameSite=Lax, so no cross-site cookie anyway)
  try { const host = req.headers['x-forwarded-host'] || req.headers.host; return new URL(origin).host === host } catch { return false }
}

/** guard(['admin','staff'], fn) → fn(req, url, param, ctx) with ctx.admin = the user record. */
export const guard = (roles, fn) => async (req, url, param, ctx) => {
  const s = ctx?.session || getSession(req)
  const role = roleOf(s?._user)
  if (!s || !ROLES.includes(role) || !roles.includes(role)) return [403, { error: 'forbidden' }]
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (!sameOrigin(req)) return [403, { error: 'bad_origin' }]
    const t = String(req.headers['x-csrf-token'] || ''); const want = csrfFor(s._sid)
    if (t.length !== want.length || !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(want))) return [403, { error: 'csrf' }]
  }
  return fn(req, url, param, { ...ctx, admin: s._user })
}

export const adminAuthRoutes = {
  // The admin UI asks this on load: 200 for admin/staff (with CSRF token), 403 for everyone else.
  'GET /api/admin/auth/session': guard(ROLES, (req, url, p, { admin, session }) => [200, { admin: publicAdmin(admin), csrf: csrfFor((session || getSession(req))._sid) }]),
}
export const strongPassword = (p) => typeof p === 'string' && p.length >= 10 && /[A-Za-z]/.test(p) && /\d/.test(p)
