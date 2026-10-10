// Auth — mirrors NextAuth/Auth.js semantics (providers, session endpoint & shape, cookie name)
// so the frontend can move to `next-auth` with minimal changes.
//  Providers: credentials (mobile or email + password, no verification) · Google OAuth
import crypto from 'node:crypto'
import * as db from './db.js'
import { body, cookies, cookie, isProd, PHONE, EMAIL, limited, clientIp } from './http.js'
import { notify } from './notify/index.js'

const env = process.env
const COOKIE = isProd ? '__Secure-moda.session-token' : 'moda.session-token'
const MAX_AGE = 30 * 24 * 3600
const APP_URL = env.APP_URL || ''           // e.g. https://modasweets.com  (needed for Google callback)

// ── password hashing (scrypt) ──
export const hash = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return `scrypt$${salt}$${crypto.scryptSync(pw, salt, 64).toString('hex')}` }
export const verify = (pw, stored) => { const [, salt, h] = String(stored).split('$'); if (!salt) return false; const a = crypto.scryptSync(pw, salt, 64); const b = Buffer.from(h, 'hex'); return a.length === b.length && crypto.timingSafeEqual(a, b) }
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')

// role: 'customer' (default) | 'staff' | 'admin' — only changeable by an admin or the ADMIN_EMAIL bootstrap, never via public endpoints
export const roleOf = (u) => (u && ['admin', 'staff'].includes(u.role) ? u.role : 'customer')
export const publicUser = (u) => u && ({ id: u.id, name: u.name, email: u.email || null, phone: u.phone || null, image: u.image || null, prefs: u.prefs, providers: u.providers, role: roleOf(u) })

export function getSession(req) {
  const tok = cookies(req)[COOKIE]; if (!tok) return null
  const s = db.find('sessions', (x) => x.tokenHash === sha(tok))
  if (!s || new Date(s.expires) < new Date()) return null
  const user = db.find('users', s.userId); if (!user) return null
  return { user: publicUser(user), expires: s.expires, _user: user, _sid: s.id }
}

function startSession(user) {
  const token = crypto.randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + MAX_AGE * 1000).toISOString()
  db.upsert('sessions', { id: db.uid('s_'), tokenHash: sha(token), userId: user.id, expires, createdAt: new Date().toISOString() })
  linkGuestOrders(user)
  db.upsert('users', { ...db.find('users', user.id), lastLoginAt: new Date().toISOString() })
  return { 'Set-Cookie': cookie(COOKIE, token, MAX_AGE) }
}
// Attach previous guest orders placed with the same verified phone / email
function linkGuestOrders(user) {
  for (const o of db.filter('orders', (o) => !o.userId && ((user.phoneVerified && o.customer.phone === user.phone) || (user.email && o.customer.email?.toLowerCase() === user.email)))) db.upsert('orders', { ...o, userId: user.id })
}
// Public sign-up paths always create customers: `role` is forced AFTER the spread so no caller data can override it.
const newUser = (data) => db.upsert('users', { id: db.uid('u_'), createdAt: new Date().toISOString(), wishlist: [], addresses: [], prefs: { email: true, sms: false, marketing: false }, providers: [], ...data, role: 'customer' })

export const authRoutes = {
  // NextAuth-compatible: returns {} when signed out
  'GET /api/auth/session': (req) => { const s = getSession(req); return [200, s ? { user: s.user, expires: s.expires } : {}] },

  'GET /api/auth/providers': () => [200, {
    credentials: { id: 'credentials', name: 'Phone or email + password' },
    // `enabled: false` in production (no GOOGLE_CLIENT_ID) → the sign-in page hides the Google button
    // instead of offering a button that would fail with google_not_configured.
    google: { id: 'google', name: 'Google', enabled: !!env.GOOGLE_CLIENT_ID || !isProd, mock: !env.GOOGLE_CLIENT_ID && !isProd },
  }],

  // Sign-up: name + mobile + password. Email is optional — no email or SMS verification needed.
  'POST /api/auth/register': async (req) => {
    const b = await body(req); const email = String(b.email || '').trim().toLowerCase(); const phone = String(b.phone || '').trim(); const errors = {}
    if (limited('regip:' + clientIp(req), 10, 60 * 60e3)) return [429, { error: 'too_many_requests' }]
    if (!b.name || b.name.trim().length < 2) errors.name = 'required'
    if (!PHONE.test(phone)) errors.phone = 'invalid'
    if (email && !EMAIL.test(email)) errors.email = 'invalid'
    if (!b.password || b.password.length < 8) errors.password = 'weak'
    if (Object.keys(errors).length) return [422, { error: 'validation', fields: errors }]
    if (db.find('users', (u) => u.phone === phone)) return [409, { error: 'phone_taken', fields: { phone: 'taken' } }]
    if (email && db.find('users', (u) => u.email === email)) return [409, { error: 'email_taken', fields: { email: 'taken' } }]
    const user = newUser({ name: b.name.trim(), email: email || null, phone, passwordHash: hash(b.password), providers: ['credentials'] })
    if (email) notify('welcome', { user })
    return [201, { user: publicUser(user) }, startSession(user)]
  },

  // Sign-in with mobile number OR email + password
  'POST /api/auth/signin/credentials': async (req) => {
    const b = await body(req); const id = String(b.login ?? b.email ?? '').trim().toLowerCase()
    // Same limits & same generic error for every account (customer, staff or admin) — nothing reveals the role.
    if (limited('login:' + id, 8, 15 * 60e3) || limited('loginip:' + clientIp(req), 20, 15 * 60e3)) return [429, { error: 'too_many_attempts' }]
    const user = id ? db.find('users', (u) => (PHONE.test(id) ? u.phone === id : u.email === id)) : null
    if (!user?.passwordHash) { verify('x', 'scrypt$00$00'); return [401, { error: 'CredentialsSignin' }] }
    if (!verify(String(b.password || ''), user.passwordHash)) return [401, { error: 'CredentialsSignin' }]
    return [200, { user: publicUser(user) }, startSession(user)]
  },

  // ── Google OAuth (Authorization Code flow) ──
  'GET /api/auth/signin/google': (req, url) => {
    const next = url.searchParams.get('callbackUrl') || '/account'
    if (!env.GOOGLE_CLIENT_ID) {
      if (isProd) return [503, { error: 'google_not_configured' }]
      // DEV MOCK: simulates a Google account so the flow can be tested without credentials
      const email = 'google.tester@example.com'
      const user = db.find('users', (u) => u.email === email) || newUser({ name: 'Google Tester', email, image: null, providers: ['google'] })
      return [302, null, { ...startSession(user), Location: '/#' + next }]
    }
    const state = crypto.randomBytes(16).toString('hex')
    const p = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: `${APP_URL}/api/auth/callback/google`, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' })
    return [302, null, { Location: 'https://accounts.google.com/o/oauth2/v2/auth?' + p, 'Set-Cookie': [cookie('moda.oauth-state', state, 600), cookie('moda.callback', next, 600)] }]
  },
  'GET /api/auth/callback/google': async (req, url) => {
    const c = cookies(req)
    if (!url.searchParams.get('code') || url.searchParams.get('state') !== c['moda.oauth-state']) return [302, null, { Location: '/#/login?error=OAuthState' }]
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: url.searchParams.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${APP_URL}/api/auth/callback/google`, grant_type: 'authorization_code' }) }).then((r) => r.json())
    if (!tr.access_token) return [302, null, { Location: '/#/login?error=OAuthCallback' }]
    const g = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tr.access_token}` } }).then((r) => r.json())
    if (!g.email_verified) return [302, null, { Location: '/#/login?error=EmailNotVerified' }]
    const email = g.email.toLowerCase()
    let user = db.find('users', (u) => u.googleId === g.sub || u.email === email)
    user = user ? db.upsert('users', { ...user, googleId: g.sub, image: user.image || g.picture, providers: [...new Set([...user.providers, 'google'])] })
      : newUser({ name: g.name, email, image: g.picture, googleId: g.sub, providers: ['google'] })
    const cb = c['moda.callback'] && c['moda.callback'] !== '/account' ? c['moda.callback'] : roleOf(user) === 'customer' ? '/account' : '/admin'
    return [302, null, { ...startSession(user), Location: '/#' + cb }]
  },

  'POST /api/auth/signout': (req) => {
    const tok = cookies(req)[COOKIE]; if (tok) db.remove('sessions', (s) => s.tokenHash === sha(tok))
    return [200, { ok: true }, { 'Set-Cookie': cookie(COOKIE, '', 0) }]
  },

  // ── Forgot password (the ONLY time email is used — only works if the account has an email) ──
  'POST /api/auth/forgot': async (req) => {
    const b = await body(req); const email = String(b.email || '').trim().toLowerCase()
    if (!EMAIL.test(email)) return [422, { error: 'validation', fields: { email: 'invalid' } }]
    if (limited('forgot:' + email, 3, 60 * 60e3) || limited('forgotip:' + clientIp(req), 10, 60 * 60e3)) return [429, { error: 'too_many_requests' }]
    const user = db.find('users', (u) => u.email === email)
    if (user) {
      const token = crypto.randomBytes(32).toString('base64url')
      db.remove('resets', (r) => r.userId === user.id)
      db.upsert('resets', { id: db.uid('pr_'), userId: user.id, tokenHash: sha(token), expires: new Date(Date.now() + 30 * 60e3).toISOString() })
      notify('password_reset', { user, url: `${APP_URL || 'http://localhost:5173'}/#/reset?token=${token}` })
    }
    return [200, { ok: true }]   // same answer whether or not the email exists
  },
  'POST /api/auth/reset': async (req) => {
    const b = await body(req); const r = db.find('resets', (x) => x.tokenHash === sha(String(b.token || '')))
    if (!r || new Date(r.expires) < new Date()) return [400, { error: 'reset_expired' }]
    if (!b.password || String(b.password).length < 8) return [422, { error: 'validation', fields: { password: 'weak' } }]
    const u = db.find('users', r.userId); if (!u) return [400, { error: 'reset_expired' }]
    db.remove('resets', (x) => x.userId === u.id); db.remove('sessions', (s) => s.userId === u.id)   // log out everywhere
    const user = db.upsert('users', { ...u, passwordHash: hash(String(b.password)), providers: [...new Set([...(u.providers || []), 'credentials'])] })
    return [200, { user: publicUser(user) }, startSession(user)]
  },

  'POST /api/auth/password': async (req, url, p, { session }) => {
    if (!session) return [401, { error: 'unauthorized' }]
    const b = await body(req); const u = session._user
    if (u.passwordHash && !verify(String(b.current || ''), u.passwordHash)) return [401, { error: 'wrong_password' }]
    if (!b.next || b.next.length < 8) return [422, { error: 'weak' }]
    db.upsert('users', { ...u, passwordHash: hash(b.next), providers: [...new Set([...u.providers, 'credentials'])] })
    return [200, { ok: true }]
  },
}
