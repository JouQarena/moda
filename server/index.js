// Moda Sweets API — zero-dependency Node server (swap for Next.js route handlers / Express later).
// Run: node server/index.js   (PORT=8787). Vite proxies /api → here.
import './env.js'
import http from 'node:http'
import crypto from 'node:crypto'
import * as db from './db.js'
import { body, PHONE, limited, clientIp } from './http.js'
import { authRoutes, getSession } from './auth.js'
import { accountRoutes, publicOrder as fullOrder } from './account.js'
import { adminRoutes } from './admin/routes.js'
import { adminAuthRoutes, bootstrapAdmin } from './admin/auth.js'
import { seedIfEmpty, hydrate, publicCatalog, checkStock, adjustStock } from './catalog.js'
import * as content from '../src/lib/content.js'
import fs from 'node:fs'
import path from 'node:path'
import { notify } from './notify/index.js'
import { computeTotals, validateCoupon, areaById, COUPONS } from '../src/lib/pricing.js'
import { PRODUCTS } from '../src/data.js'
import { validateGiftBox } from '../src/lib/giftbox.js'
import { getBundles } from '../src/lib/content.js'
import { createPayment, verifyHmac, PAYMOB_MODE } from './paymob.js'

// Startup: load DB (Supabase or files), seed an empty store, hydrate catalog, ensure first admin.
let booted = null
const boot = () => (booted ||= db.ready().then(async () => { seedIfEmpty(); hydrate(); bootstrapAdmin(); await db.flush() }).catch((e) => { booted = null; throw e }))
const UPLOADS = path.join(path.dirname(new URL(import.meta.url).pathname), 'uploads')
const save = (o) => db.upsert('orders', o)
const find = (id) => db.find('orders', id)
const read = () => db.all('orders')
const send = (res, code, data, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...headers }); res.end(JSON.stringify(data)) }
// Full order only for its owner (session) or holder of the order's access key; otherwise a redacted tracking view.
const canSee = (o, url, session) => (session && o.userId === session.user.id) || (url.searchParams.get('key') && url.searchParams.get('key') === o.accessKey)
const trackingView = (o) => ({ id: o.id, status: o.status, timeline: o.timeline, createdAt: o.createdAt, redacted: true, totals: { total: o.totals.total, lines: [] }, payment: { status: o.payment.status, method: o.payment.method } })
const publicOrder = (o) => { if (!o) return o; const { accessKey, ...rest } = fullOrder(o); return rest }

function firstOrderBlocked(code, phone) { return COUPONS[code]?.firstOrder && read().some((o) => o.customer.phone === phone && o.status !== 'cancelled') }

async function markPaid(order, txnId) {
  if (order.payment.status === 'paid') return order
  order.payment = { ...order.payment, status: 'paid', txnId, paidAt: new Date().toISOString() }
  if (order.status === 'pending_payment') { order.status = 'new'; order.timeline.push({ status: 'new', at: new Date().toISOString() }) }
  save(order); notify('order_confirmed', order); return order
}

const routes = {
  'GET /api/health': () => [200, { ok: true, paymob: PAYMOB_MODE }],

  'POST /api/quote': async (req) => {          // live totals for cart / checkout
    const b = await body(req)
    const catalog = { bundles: await getBundles() }
    const t = computeTotals({ items: b.items || [], coupon: b.coupon, areaId: b.areaId, catalog })
    if (t.error) return [400, t]
    if (t.coupon && firstOrderBlocked(t.coupon, b.phone)) return [200, { ...computeTotals({ items: b.items, areaId: b.areaId, catalog }), couponError: { ok: false, error: 'first_order' } }]
    return [200, t]
  },

  'POST /api/coupons/validate': async (req) => {
    const b = await body(req); const v = validateCoupon(b.code, Number(b.subtotal) || 0)
    if (v.ok && firstOrderBlocked(v.code, b.phone)) return [200, { ok: false, error: 'first_order' }]
    return [200, v]
  },

  'POST /api/orders': async (req, url, p, { session }) => {
    const b = await body(req); const errors = {}
    const su = session?._user
    if (su && b.addressId) { const ad = su.addresses.find((x) => x.id === b.addressId); if (ad) b.address = { ...ad, notes: b.address?.notes } }
    if (su && !b.customer?.email && su.email) b.customer = { ...b.customer, email: su.email }
    const c = b.customer || {}, a = b.address || {}
    if (!c.name || c.name.trim().length < 3) errors.name = 'required'
    if (!PHONE.test(c.phone || '')) errors.phone = 'invalid'
    if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) errors.email = 'invalid'
    if (!areaById(a.areaId)) errors.areaId = 'cairo_only'
    if (!a.street || a.street.trim().length < 5) errors.street = 'required'
    if (!['cod', 'card', 'wallet', 'instapay'].includes(b.paymentMethod)) errors.paymentMethod = 'invalid'
    if (b.paymentMethod === 'wallet' && c.walletPhone && !PHONE.test(c.walletPhone)) errors.walletPhone = 'invalid'
    // InstaPay: a manual bank transfer — the customer uploads the receipt so the shop can verify it.
    const proof = typeof b.paymentProof === 'string' ? b.paymentProof.trim() : ''
    const ref = typeof b.paymentRef === 'string' ? b.paymentRef.trim().slice(0, 60) : ''
    if (b.paymentMethod === 'instapay') {
      if (!proof) errors.paymentProof = 'required'
      else if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(proof) || proof.length > 900000) errors.paymentProof = 'invalid'
    }
    if (Object.keys(errors).length) return [422, { error: 'validation', fields: errors }]

    b.items = (b.items || []).map((i) => i.id === 'custom-box' ? { ...i, custom: validateGiftBox(i.custom).box || i.custom } : i)
    const catalog = { bundles: await getBundles() }
    const totals = computeTotals({ catalog, items: b.items, coupon: firstOrderBlocked(String(b.coupon || '').toUpperCase(), c.phone) ? null : b.coupon, areaId: a.areaId })
    if (totals.error || !totals.lines.length) return [400, { error: 'bad_cart' }]
    totals.lines = totals.lines.map((l) => ({ ...l, nameEn: l.id === 'bundle' ? catalog.bundles.find((x) => x.slug === l.bundle)?.title.en : PRODUCTS.find((p) => p.id === l.id)?.name.en || `Custom box ${l.custom?.size || ''}` }))

    const short = checkStock(totals.lines); if (short.length) return [409, { error: 'out_of_stock', products: short }]
    const now = new Date().toISOString()
    const order = {
      id: 'MS-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10),
      createdAt: now, status: b.paymentMethod === 'cod' ? 'new' : 'pending_payment',
      timeline: [{ status: b.paymentMethod === 'cod' ? 'new' : 'pending_payment', at: now }],
      customer: { name: c.name.trim(), phone: c.phone, email: c.email || '', walletPhone: c.walletPhone || '', notifyEmail: c.notifyEmail !== false },
      userId: su?.id || null, guest: !su, accessKey: crypto.randomBytes(12).toString('base64url'),
      address: { city: 'Cairo', areaId: a.areaId, areaName: areaById(a.areaId).en, street: a.street.trim(), landmark: a.landmark || '', notes: a.notes || '' },
      deliveryDate: b.deliveryDate || null, giftNote: b.giftNote || '',
      items: b.items, totals, couponIgnored: !!b.coupon && !totals.coupon,
      payment: b.paymentMethod === 'instapay'
        ? { method: 'instapay', status: 'pending', provider: 'manual', mode: 'manual', proof, ref: ref || null }
        : { method: b.paymentMethod, status: b.paymentMethod === 'cod' ? 'cod_due' : 'pending', provider: b.paymentMethod === 'cod' ? null : 'paymob', mode: PAYMOB_MODE },
    }
    save(order); adjustStock(totals.lines, -1)
    if (totals.coupon) { const c = db.find('coupons', (x) => x.code === totals.coupon); if (c) { db.upsert('coupons', { ...c, used: (c.used || 0) + 1 }); hydrate() } }
    if (order.payment.method === 'cod') { notify('order_confirmed', order); return [201, { order: publicOrder(order), key: order.accessKey, next: `/order/${order.id}?key=${order.accessKey}` }] }
    // InstaPay: no gateway. The order waits in pending_payment until the shop verifies the receipt in /admin → Orders.
    if (order.payment.method === 'instapay') { notify('order_confirmed', order); return [201, { order: publicOrder(order), key: order.accessKey, next: `/order/${order.id}?key=${order.accessKey}` }] }
    try {
      const p = await createPayment(order, order.payment.method)
      order.payment.paymobOrderId = p.paymobOrderId; save(order)
      return [201, { order: publicOrder(order), key: order.accessKey, redirectUrl: p.redirectUrl.startsWith('/#') ? p.redirectUrl + `&key=${order.accessKey}` : p.redirectUrl }]
    } catch (e) {
      console.error(e); order.payment.status = 'error'; save(order)
      return [502, { error: 'payment_init_failed', message: e.message, orderId: order.id, key: order.accessKey }]
    }
  },

  // Paymob server-to-server "Transaction processed" callback
  'POST /api/payments/paymob/webhook': async (req, url) => {
    const b = await body(req); const obj = b.obj || {}
    if (!verifyHmac(obj, url.searchParams.get('hmac'))) return [401, { error: 'bad_hmac' }]
    const order = find(obj.order?.merchant_order_id) || read().find((o) => String(o.payment.paymobOrderId) === String(obj.order?.id))
    if (!order) return [404, { error: 'order_not_found' }]
    if (obj.success && !obj.pending) await markPaid(order, obj.id)
    else if (!obj.pending) { order.payment.status = 'failed'; save(order); notify('payment_failed', order) }
    return [200, { received: true }]
  },

  // Paymob browser redirect ("Transaction response callback") → back to SPA
  'GET /api/payments/paymob/return': async (req, url) => {
    const q = Object.fromEntries(url.searchParams)
    const ok = verifyHmac(q, q.hmac, true)
    const order = find(q.merchant_order_id) || read().find((o) => String(o.payment.paymobOrderId) === q.order)
    if (!order) return [302, null, { Location: '/#/' }]
    if (ok && q.success === 'true' && q.pending !== 'true') await markPaid(order, q.id)
    else if (ok) { order.payment.status = 'failed'; save(order) }
    return [302, null, { Location: `/#/order/${order.id}?key=${order.accessKey}` }]
  },

  // Sandbox mock: simulates Paymob outcome (only when no PAYMOB_API_KEY)
  'POST /api/payments/mock/complete': async (req) => {
    if (PAYMOB_MODE !== 'mock') return [403, { error: 'mock_disabled' }]
    const b = await body(req); const order = find(b.orderId)
    if (!order || order.accessKey !== b.key) return [404, { error: 'order_not_found' }]
    if (b.outcome === 'success') await markPaid(order, 'mock_txn_' + Date.now())
    else { order.payment.status = 'failed'; save(order); notify('payment_failed', order) }
    return [200, { order: publicOrder(order) }]
  },

  // Retry payment for a failed/pending order
  'POST /api/orders/:id/retry': async (req, url, id, { session }) => {
    const order = find(id); if (!order || !canSee(order, url, session)) return [404, { error: 'not_found' }]
    if (order.payment.status === 'paid') return [409, { error: 'already_paid' }]
    const b = await body(req); const method = b.method || order.payment.method
    if (method === 'cod') { Object.assign(order.payment, { method: 'cod', status: 'cod_due', provider: null }); order.status = 'new'; order.timeline.push({ status: 'new', at: new Date().toISOString() }); save(order); notify('order_confirmed', order); return [200, { next: `/order/${id}?key=${order.accessKey}` }] }
    const p = await createPayment(order, method); Object.assign(order.payment, { method, status: 'pending', paymobOrderId: p.paymobOrderId }); save(order)
    return [200, { redirectUrl: p.redirectUrl.startsWith('/#') ? p.redirectUrl + `&key=${order.accessKey}` : p.redirectUrl }]
  },

  'GET /api/orders/:id': (req, url, id, { session }) => { const o = find(id); if (!o) return [404, { error: 'not_found' }]; return [200, { order: canSee(o, url, session) ? publicOrder(o) : trackingView(o) }] },
  'POST /api/contact': async (req) => {
    const b = await body(req); const errors = {}
    if (b.website) return [200, { ok: true }]                       // honeypot
    if (!b.name || b.name.trim().length < 2) errors.name = 'required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || '')) errors.email = 'invalid'
    if (b.phone && !PHONE.test(b.phone)) errors.phone = 'invalid'
    if (!b.message || b.message.trim().length < 10) errors.message = 'short'
    if (Object.keys(errors).length) return [422, { error: 'validation', fields: errors }]
    if (limited('contact:' + req.socket.remoteAddress, 5, 60 * 60e3)) return [429, { error: 'too_many_requests' }]
    const msg = db.upsert('messages', { id: db.uid('m_'), createdAt: new Date().toISOString(), name: b.name.trim().slice(0, 80), email: b.email.trim(), phone: b.phone || '', topic: String(b.topic || 'general').slice(0, 40), message: b.message.trim().slice(0, 2000), status: 'new' })
    notify('contact_message', { message: msg })
    return [201, { ok: true, id: msg.id }]
  },
  'GET /api/catalog': () => [200, publicCatalog()],
  'GET /api/content/:key': async (req, url, key) => {
    const fn = { offers: content.getOffers, bundles: content.getBundles, posts: content.getPosts, post: () => content.getPost(url.searchParams.get('slug') || ''), policy: () => content.getPolicy(url.searchParams.get('slug') || ''), about: content.getAbout, settings: content.getSettings }[key]
    return fn ? [200, { data: await fn() }] : [404, { error: 'not_found' }]
  },
  'GET /api/products/:id/reviews': (req, url, id) => [200, { reviews: db.filter('reviews', (r) => r.productId === id && r.status === 'approved').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(({ id, name, stars, comment, createdAt }) => ({ id, name, stars, comment, createdAt })) }],
  'POST /api/products/:id/reviews': async (req, url, id, { session }) => {
    const b = await body(req, 5e3); const p = db.find('products', id); if (!p || p.visible === false) return [404, { error: 'not_found' }]
    const errors = {}; const stars = Number(b.stars); const name = String(session?.user?.name || b.name || '').trim().slice(0, 40); const comment = String(b.comment || '').trim()
    if (!(stars >= 1 && stars <= 5 && Number.isInteger(stars))) errors.stars = 'invalid'; if (name.length < 2) errors.name = 'required'; if (comment.length < 5 || comment.length > 600) errors.comment = 'length'
    if (Object.keys(errors).length) return [422, { error: 'validation', fields: errors }]
    if (b.website) return [201, { ok: true, pending: true }]
    if (limited('review:' + clientIp(req), 3, 60 * 60e3)) return [429, { error: 'too_many_requests' }]
    db.upsert('reviews', { id: db.uid('r_'), productId: id, name, stars, comment, userId: session?.user?.id || null, status: 'pending', createdAt: new Date().toISOString() })
    return [201, { ok: true, pending: true }]
  },
  ...authRoutes, ...accountRoutes, ...adminAuthRoutes, ...adminRoutes,
}

/** Request handler — used by the local server below and by Vercel (api/index.js). */
export async function handle(req, res) {
  const url = new URL(req.url, 'http://x')
  if (req.method === 'GET' && url.pathname.startsWith('/uploads/')) {
    const f = path.join(UPLOADS, path.basename(url.pathname)); const ext = path.extname(f).slice(1)
    if (!/^(jpg|png|webp)$/.test(ext) || !fs.existsSync(f)) return send(res, 404, { error: 'not_found' })
    res.writeHead(200, { 'Content-Type': ext === 'jpg' ? 'image/jpeg' : 'image/' + ext, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }); return fs.createReadStream(f).pipe(res)
  }
  let handler, param
  for (const [k, h] of Object.entries(routes)) {
    const [m, p] = k.split(' '); if (m !== req.method) continue
    const re = new RegExp('^' + p.replace(/:[a-z]+/g, '([^/]+)') + '$'); const mt = url.pathname.match(re)
    if (mt) { handler = h; param = mt[1] && decodeURIComponent(mt[1]); break }
  }
  if (!handler) return send(res, 404, { error: 'not_found' })
  // Set DEBUG_DB=1 to include the underlying cause in the response (off by default — never leak internals).
  try { await boot(); if (await db.sync()) hydrate() } catch (e) {
    console.error('db', e)
    return send(res, 503, { error: 'db_unavailable', ...(process.env.DEBUG_DB === '1' ? {
      detail: String(e && e.message || e).slice(0, 400),
      supabaseUrl: db.SUPABASE_URL || '(none)',
      keyKind: !db.remote ? 'missing env vars' : db.isLegacyJwt ? 'legacy JWT (eyJ…)' : 'new key (sb_…)',
    } : {}) })
  }
  try { const [code, data, headers = {}] = await handler(req, url, param, { session: getSession(req) }); await db.settle(); await db.flush(); if (code === 302) { res.writeHead(302, headers); return res.end() } if (headers.raw) { const { raw, ...h } = headers; res.writeHead(code, h); return res.end(data) } send(res, code, data, { 'Cache-Control': 'no-store', ...headers }) }
  catch (e) { console.error(e); send(res, 500, { error: 'server_error' }) }
}

if (!process.env.VERCEL) http.createServer(handle).listen(process.env.PORT || 8787, '0.0.0.0', async () => {
  await boot().catch((e) => console.error('startup failed:', e.message))
  console.log(`API on :${process.env.PORT || 8787} · Paymob mode: ${PAYMOB_MODE} · DB: ${db.remote ? 'Supabase' : 'local JSON files'}`)
})
