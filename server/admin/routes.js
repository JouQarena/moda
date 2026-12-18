// All admin API routes. Every route is wrapped in guard(roles, …) — enforced server-side.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as db from '../db.js'
import { body, PHONE, EMAIL } from '../http.js'
import { notify } from '../notify/index.js'
import { guard, ROLES, publicAdmin, strongPassword } from './auth.js'
import { hash } from '../auth.js'
import { S, v, bad } from './validate.js'
import { audit } from './audit.js'
import { settings, saveSettings, hydrate, adjustStock, siteSettings, saveSiteSettings } from '../catalog.js'
import { CATEGORIES } from '../../src/data.js'
import { publicOrder } from '../account.js'

const ADMIN = ['admin'], ANY = ROLES
export const STATUSES = ['pending_payment', 'new', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']
const FINAL = ['delivered', 'cancelled']
const tNote = (paid) => (paid ? 'تم تأكيد التحويل · Transfer confirmed' : 'لم نتمكن من تأكيد التحويل · Transfer not confirmed')
const UPLOADS = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'uploads')
const now = () => new Date().toISOString()
const cairoDay = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) // YYYY-MM-DD
const counted = (o) => !['cancelled', 'pending_payment'].includes(o.status)

// ───────── Orders helpers ─────────
function filterOrders(q) {
  const s = q.get('status'), from = q.get('from'), to = q.get('to'), area = q.get('area'), pay = q.get('pay'), text = (q.get('q') || '').toLowerCase()
  return db.all('orders').filter((o) => (!s || o.status === s) && (!area || o.address.areaId === area) && (!pay || o.payment.method === pay)
    && (!from || cairoDay(o.createdAt) >= from) && (!to || cairoDay(o.createdAt) <= to)
    && (!text || [o.id, o.customer.name, o.customer.phone, o.customer.email].join(' ').toLowerCase().includes(text)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
const csvCell = (x) => { const s = String(x ?? ''); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s } // also neutralises CSV formula injection
const lineText = (l) => l.id === 'custom-box' ? `Custom box ${l.custom?.size}pcs${l.custom?.name ? ` "${l.custom.name}"` : ''}` : l.nameEn || l.id

// ───────── Product validation ─────────
const productSchema = {
  id: S.slug({ req: false }), name: S.loc({ req: true, max: 80 }), desc: S.loc({ max: 600, text: true, req: false }), price: S.num({ min: 1, max: 100000, req: true }), old: S.num({ min: 0, max: 100000 }),
  type: S.oneOf(['piece', 'bar', 'mini', 'box', 'other']), cat: S.arr(S.oneOf(CATEGORIES.map((c) => c.id).filter((c) => c !== 'all')), { max: 6 }),
  fillings: S.arr(S.str({ req: true, max: 40 }), { max: 30 }), allergens: S.loc({ max: 200, req: false }), weight: S.str({ max: 20 }),
  boxEligible: S.bool(), stock: S.num({ min: 0, max: 100000, int: true }), images: S.arr(S.url(), { max: 8 }), featured: S.bool(), visible: S.bool(), pure: S.bool(),
  badge: S.loc({ max: 20, req: false }), order: S.num({ min: 0, max: 9999, int: true }),
}
const couponSchema = { code: S.str({ req: true, min: 3, max: 20, re: /^[A-Z0-9_-]+$/ }), type: S.oneOf(['percent', 'fixed', 'freeship']), value: S.num({ min: 0, max: 100000 }), min: S.num({ min: 0, max: 100000 }), expires: S.str({ max: 10, re: /^\d{4}-\d{2}-\d{2}$/ }), usageLimit: S.num({ min: 1, max: 1e6, int: true }), firstOrder: S.bool(), active: S.bool(), label: S.loc({ max: 60, req: false }) }
const CAT_IDS = CATEGORIES.map((c) => c.id).filter((c) => c !== 'all')
const offerSchema = { title: S.loc({ max: 100 }), description: S.loc({ max: 400, req: false, text: true }), image: S.url(), discountType: S.oneOf(['percent', 'fixed', 'bundle']), value: S.num({ min: 0, max: 100000, req: true }),
  products: S.arr(S.str({ req: true, max: 60 }), { max: 50 }), categories: S.arr(S.oneOf(CAT_IDS), { max: 10 }), startsAt: S.date(), endsAt: S.date(), active: S.bool() }
// cross-field rules for offers (server is the source of truth)
const offerCheck = (o) => {
  const f = {}
  if (o.discountType === 'percent' && !(o.value > 0 && o.value <= 100)) f.value = 'percent_1_100'
  if (o.discountType === 'fixed' && !(o.value > 0)) f.value = 'required'
  if (o.discountType === 'bundle') { if (!(o.value > 0)) f.value = 'required'; if (o.products.length < 2) f.products = 'bundle_needs_2_products'; if (o.categories.length) f.categories = 'bundle_products_only' }
  for (const id of o.products) if (!db.find('products', id)) f.products = 'unknown_product'
  if (o.startsAt && o.endsAt && new Date(o.endsAt) <= new Date(o.startsAt)) f.endsAt = 'before_start'
  return Object.keys(f).length ? f : null
}
const reviewSchema = { productId: S.str({ req: true, max: 60 }), name: S.str({ req: true, min: 2, max: 40 }), stars: S.num({ req: true, min: 1, max: 5, int: true }), comment: S.str({ req: true, min: 5, max: 600, text: true }), status: S.oneOf(['pending', 'approved', 'hidden']), createdAt: S.date() }
const bundleSchema = { slug: S.slug(), season: S.oneOf(['ramadan', 'eid', 'all-year']), title: S.loc({ max: 100 }), description: S.loc({ max: 300, req: false, text: true }), image: S.url(), price: S.num({ min: 1, max: 100000, req: true }), compareAt: S.num({ min: 0, max: 100000 }), freeDelivery: S.bool(), stock: S.num({ min: 0, max: 100000, int: true }), startsAt: S.date(), endsAt: S.date(), active: S.bool(),
  items: S.arr(S.obj({ productId: S.str({ req: true, max: 60 }), qty: S.num({ min: 1, max: 500, int: true, req: true }) }), { max: 30 }) }

// Markdown-lite ⇄ Portable Text for the built-in blog editor
const toBlocks = (txt = '') => String(txt).split('\n').map((l) => l.trimEnd()).filter(Boolean).map((l) => {
  const m = l.match(/^(##|###|>|-|\d+\.)\s+(.*)$/); const text = m ? m[2] : l
  const base = { _type: 'block', children: [{ text: text.replace(/[<>]/g, '') }] }
  if (!m) return { ...base, style: 'normal' }; if (m[1] === '##') return { ...base, style: 'h2' }; if (m[1] === '###') return { ...base, style: 'h3' }; if (m[1] === '>') return { ...base, style: 'blockquote' }
  return { ...base, style: 'normal', listItem: m[1] === '-' ? 'bullet' : 'number' }
})
export const fromBlocks = (blocks = []) => { let n = 0; return blocks.map((b) => { const t = (b.children || []).map((c) => c.text).join(''); if (b.listItem === 'bullet') return '- ' + t; if (b.listItem === 'number') return `${++n}. ` + t; n = 0; return ({ h2: '## ', h3: '### ', blockquote: '> ' }[b.style] || '') + t }).join('\n') }
const postSchema = { slug: S.slug(), title: S.loc({ max: 140 }), excerpt: S.loc({ max: 300, req: false, text: true }), category: S.oneOf(['recipes', 'gifts', 'stories']), cover: S.url(), publishedAt: S.date({ req: true }), author: S.str({ max: 60 }), published: S.bool(), relatedProducts: S.arr(S.str({ max: 60 }), { max: 8 }),
  bodyText: S.obj({ ar: S.str({ max: 20000, text: true }), en: S.str({ max: 20000, text: true }) }), recipe: (x) => x && (x.prepMinutes || x.serves) ? S.obj({ prepMinutes: S.num({ min: 0, max: 1000, int: true }), serves: S.num({ min: 0, max: 100, int: true }), ingredients: S.loc({ max: 2000, req: false, text: true }) })(x) : [null, null] }

// generic CRUD factory
function crud(name, coll, schema, { roles = ADMIN, idOf = () => db.uid(name[0] + '_'), unique, after = () => {}, check = () => null } = {}) {
  return {
    [`GET /api/admin/${name}`]: guard(roles, () => [200, { items: db.all(coll) }]),
    [`POST /api/admin/${name}`]: guard(roles, async (req, url, p, { admin }) => {
      const r = v(schema, await body(req)); if (!r.ok) return bad(r.fields)
      { const c = check(r.value); if (c) return bad(c) }
      if (unique && db.find(coll, (x) => x[unique] === r.value[unique])) return bad({ [unique]: 'taken' })
      const item = db.upsert(coll, { id: idOf(r.value), ...r.value, createdAt: now() }); audit(req, admin, `${name}.create`, item.id, null, item); after(); return [201, { item }]
    }),
    [`PUT /api/admin/${name}/:id`]: guard(roles, async (req, url, id, { admin }) => {
      const cur = db.find(coll, id); if (!cur) return [404, { error: 'not_found' }]
      const r = v(schema, { ...cur, ...(await body(req)) }); if (!r.ok) return bad(r.fields)
      { const c = check(r.value); if (c) return bad(c) }
      if (unique && db.find(coll, (x) => x[unique] === r.value[unique] && x.id !== id)) return bad({ [unique]: 'taken' })
      const item = db.upsert(coll, { ...cur, ...r.value, id, updatedAt: now() }); audit(req, admin, `${name}.update`, id, cur, item); after(); return [200, { item }]
    }),
    [`DELETE /api/admin/${name}/:id`]: guard(roles, (req, url, id, { admin }) => {
      const cur = db.find(coll, id); if (!cur) return [404, { error: 'not_found' }]
      db.remove(coll, (x) => x.id === id); audit(req, admin, `${name}.delete`, id, cur, null); after(); return [200, { ok: true }]
    }),
  }
}

export const adminRoutes = {
  'GET /api/admin/meta': guard(ANY, (req, url, p, { admin }) => [200, { statuses: STATUSES, areas: settings().areas, role: admin.role }]),

  // ───── Dashboard ─────
  'GET /api/admin/dashboard': guard(ADMIN, () => {
    const orders = db.all('orders'); const today = cairoDay(new Date()); const s = settings()
    const todays = orders.filter((o) => cairoDay(o.createdAt) === today && o.status !== 'pending_payment')
    const days = [...Array(30)].map((_, i) => cairoDay(Date.now() - (29 - i) * 864e5))
    const series = days.map((d) => { const os = orders.filter((o) => counted(o) && cairoDay(o.createdAt) === d); return { day: d, orders: os.length, revenue: os.reduce((a, o) => a + o.totals.total, 0) } })
    const top = Object.entries(orders.filter(counted).flatMap((o) => o.totals.lines).reduce((m, l) => ((m[lineText(l)] = (m[lineText(l)] || 0) + l.qty), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return [200, {
      today: { orders: todays.length, revenue: todays.filter(counted).reduce((a, o) => a + o.totals.total, 0) },
      pending: orders.filter((o) => ['new', 'confirmed', 'preparing'].includes(o.status)).length,
      byStatus: Object.fromEntries(STATUSES.map((st) => [st, orders.filter((o) => o.status === st).length])),
      lowStock: db.all('products').filter((p) => p.stock != null && p.stock <= (s.lowStock || 10)).map((p) => ({ id: p.id, name: p.name, stock: p.stock })).sort((a, b) => a.stock - b.stock),
      pendingReviews: db.filter('reviews', (r) => r.status === 'pending').length,
      series, top, month: { revenue: series.reduce((a, d) => a + d.revenue, 0), orders: series.reduce((a, d) => a + d.orders, 0) },
      recent: orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((o) => ({ id: o.id, name: o.customer.name, total: o.totals.total, status: o.status, createdAt: o.createdAt })),
    }]
  }),

  // ───── Orders (admin + staff) ─────
  'GET /api/admin/orders': guard(ANY, (req, url) => {
    const all = filterOrders(url.searchParams); const page = Math.max(1, Number(url.searchParams.get('page')) || 1); const per = 25
    return [200, { total: all.length, page, pages: Math.ceil(all.length / per) || 1, counts: Object.fromEntries(STATUSES.map((s) => [s, db.filter('orders', (o) => o.status === s).length])),
      orders: all.slice((page - 1) * per, page * per).map((o) => ({ id: o.id, createdAt: o.createdAt, status: o.status, customer: { name: o.customer.name, phone: o.customer.phone }, area: o.address.areaName, total: o.totals.total, payment: { method: o.payment.method, status: o.payment.status }, items: o.totals.lines.reduce((a, l) => a + l.qty, 0), gift: o.totals.lines.some((l) => l.id === 'custom-box') })) }]
  }),
  'GET /api/admin/orders.csv': guard(ANY, (req, url, p, { admin }) => {
    const rows = filterOrders(url.searchParams)
    const head = ['Order', 'Date (Cairo)', 'Status', 'Customer', 'Phone', 'Email', 'Area', 'Address', 'Items', 'Subtotal', 'Offer discount', 'Discount', 'Coupon', 'Shipping', 'Total', 'Payment method', 'Payment status', 'Gift details']
    const lines = rows.map((o) => [o.id, new Date(o.createdAt).toLocaleString('en-GB', { timeZone: 'Africa/Cairo' }), o.status, o.customer.name, o.customer.phone, o.customer.email, o.address.areaName, o.address.street, o.totals.lines.map((l) => `${l.qty}x ${lineText(l)}`).join(' | '), o.totals.subtotal, o.totals.offerDiscount || 0, o.totals.discount, o.totals.coupon || '', o.totals.shipping, o.totals.total, o.payment.method, o.payment.status,
      o.totals.lines.filter((l) => l.custom).map((l) => `${l.custom.size}pcs [${l.custom.slots.join(',')}] name:${l.custom.name || '-'} card:${l.custom.message || '-'}`).join(' | ')].map(csvCell).join(','))
    audit(req, admin, 'orders.export', null, null, { count: rows.length })
    return [200, '\uFEFF' + [head.join(','), ...lines].join('\r\n'), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="moda-orders-${cairoDay(new Date())}.csv"`, raw: true }]
  }),
  'GET /api/admin/orders/:id': guard(ANY, (req, url, id) => { const o = db.find('orders', id); return o ? [200, { order: publicOrder(o), notifications: db.filter('notifications', (n) => n.orderId === id) }] : [404, { error: 'not_found' }] }),
  'POST /api/admin/orders/:id/status': guard(ANY, async (req, url, id, { admin }) => {
    const r = v({ status: S.oneOf(STATUSES.filter((s) => s !== 'pending_payment')), note: S.str({ max: 200 }) }, await body(req)); if (!r.ok) return bad(r.fields)
    const o = db.find('orders', id); if (!o) return [404, { error: 'not_found' }]
    const { status, note } = r.value
    if (o.status === status) return [409, { error: 'same_status' }]
    if (FINAL.includes(o.status) && admin.role !== 'admin') return [403, { error: 'final_status_admin_only' }]
    if (status === 'cancelled') adjustStock(o.totals.lines, +1)            // release reserved stock
    if (o.status === 'cancelled') adjustStock(o.totals.lines, -1)          // re-reserve on un-cancel
    const updated = db.upsert('orders', { ...o, status, updatedAt: now(), timeline: [...o.timeline, { status, at: now(), note: note || '', by: admin.role }],
      ...(status === 'delivered' && o.payment.method === 'cod' ? { payment: { ...o.payment, status: 'paid', paidAt: now() } } : {}) })
    audit(req, admin, 'order.status', id, { status: o.status }, { status, note })
    notify('order_status', { order: updated, status })
    return [200, { order: publicOrder(updated) }]
  }),
  // Manual payments (InstaPay transfer): the shop checks the receipt the customer uploaded, then confirms or rejects.
  'POST /api/admin/orders/:id/payment': guard(ANY, async (req, url, id, { admin }) => {
    const r = v({ status: S.oneOf(['paid', 'failed']), ref: S.str({ max: 60 }), note: S.str({ max: 200 }) }, await body(req)); if (!r.ok) return bad(r.fields)
    const o = db.find('orders', id); if (!o) return [404, { error: 'not_found' }]
    const { status, ref, note } = r.value
    if (o.payment.method === 'cod') return [409, { error: 'cod_order' }]
    if (o.payment.status === status) return [409, { error: 'same_status' }]
    const at = now()
    const paid = status === 'paid'
    const updated = db.upsert('orders', { ...o, updatedAt: at,
      payment: { ...o.payment, status, txnId: ref || null, paidAt: paid ? at : null, confirmedBy: admin.email },
      // confirmed → the order leaves "awaiting payment"; rejected → it stays there and the reason is kept as a staff note
      ...(paid && o.status === 'pending_payment'
        ? { status: 'new', timeline: [...o.timeline, { status: 'new', at, note: note || tNote(paid), by: admin.role }] }
        : paid ? {} : { staffNotes: [...(o.staffNotes || []), { text: note || tNote(paid), at, by: admin.email }] }),
    })
    audit(req, admin, 'order.payment', id, { status: o.payment.status }, { status, ref, note })
    notify(paid ? 'order_confirmed' : 'payment_failed', updated)
    return [200, { order: publicOrder(updated) }]
  }),
  'POST /api/admin/orders/:id/note': guard(ANY, async (req, url, id, { admin }) => {
    const r = v({ text: S.str({ req: true, max: 500, text: true }) }, await body(req)); if (!r.ok) return bad(r.fields)
    const o = db.find('orders', id); if (!o) return [404, { error: 'not_found' }]
    const updated = db.upsert('orders', { ...o, staffNotes: [...(o.staffNotes || []), { text: r.value.text, at: now(), by: admin.email }] })
    return [200, { order: publicOrder(updated) }]
  }),

  // ───── Products ─────
  'GET /api/admin/products': guard(ADMIN, () => [200, { items: db.all('products').sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), fillings: settings().fillings, categories: CATEGORIES.filter((c) => c.id !== 'all') }]),
  'POST /api/admin/products': guard(ADMIN, async (req, url, p, { admin }) => {
    const r = v(productSchema, await body(req)); if (!r.ok) return bad(r.fields)
    const id = r.value.id || (r.value.name.en || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + crypto.randomBytes(2).toString('hex')
    if (db.find('products', id)) return bad({ id: 'taken' })
    const item = db.upsert('products', { ...r.value, id, rating: 0, reviews: 0, createdAt: now() }); hydrate(); audit(req, admin, 'product.create', id, null, item); return [201, { item }]
  }),
  'PUT /api/admin/products/:id': guard(ADMIN, async (req, url, id, { admin }) => {
    const cur = db.find('products', id); if (!cur) return [404, { error: 'not_found' }]
    const r = v(productSchema, { ...cur, ...(await body(req)), id }); if (!r.ok) return bad(r.fields)
    const item = db.upsert('products', { ...cur, ...r.value, id, updatedAt: now() }); hydrate()
    audit(req, admin, cur.price !== item.price ? 'product.price_change' : 'product.update', id, cur, item); return [200, { item }]
  }),
  'DELETE /api/admin/products/:id': guard(ADMIN, (req, url, id, { admin }) => { const cur = db.find('products', id); if (!cur) return [404, { error: 'not_found' }]; db.remove('products', (x) => x.id === id); hydrate(); audit(req, admin, 'product.delete', id, cur, null); return [200, { ok: true }] }),

  'POST /api/admin/uploads': guard(ADMIN, async (req, url, p, { admin }) => {
    const b = await body(req, 6e6); const m = String(b.dataUrl || '').match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
    if (!m) return bad({ dataUrl: 'invalid_image' })
    const buf = Buffer.from(m[2], 'base64'); if (buf.length > 4e6) return bad({ dataUrl: 'too_large' })
    const magic = { jpeg: [0xff, 0xd8], png: [0x89, 0x50], webp: [0x52, 0x49] }[m[1]]; if (buf[0] !== magic[0] || buf[1] !== magic[1]) return bad({ dataUrl: 'invalid_image' })
    const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`
    if (db.remote) { // Supabase Storage, public bucket "uploads"
      const r = await fetch(`${db.SUPABASE_URL}/storage/v1/object/uploads/${name}`, { method: 'POST', headers: db.sbHeaders({ 'Content-Type': 'image/' + m[1], 'Cache-Control': '31536000', 'x-upsert': 'false' }), body: buf })
      if (!r.ok) { console.error('storage upload', r.status, await r.text()); return [502, { error: 'upload_failed' }] }
      audit(req, admin, 'upload', name); return [201, { url: `${db.SUPABASE_URL}/storage/v1/object/public/uploads/${name}` }]
    }
    fs.mkdirSync(UPLOADS, { recursive: true }); fs.writeFileSync(path.join(UPLOADS, name), buf); audit(req, admin, 'upload', name); return [201, { url: '/uploads/' + name }]
  }),

  // ───── Gift box sizes & pieces ─────
  'GET /api/admin/giftbox': guard(ADMIN, () => { const s = settings(); return [200, { boxSizes: s.boxSizes, fillings: s.fillings, categories: CATEGORIES.filter((c) => !['all', 'box'].includes(c.id)) }] }),
  'PUT /api/admin/giftbox': guard(ADMIN, async (req, url, p, { admin }) => {
    const r = v({ boxSizes: S.arr(S.obj({ size: S.num({ min: 2, max: 60, int: true, req: true }), price: S.num({ min: 1, max: 100000, req: true }), active: S.bool() }), { max: 12 }),
      fillings: S.arr(S.obj({ id: S.slug(), ar: S.str({ req: true, max: 40 }), en: S.str({ max: 40 }), cat: S.oneOf(['dark', 'milk', 'white', 'nuts', 'dates']), active: S.bool() }), { max: 60 }) }, await body(req))
    if (!r.ok) return bad(r.fields)
    const sizes = r.value.boxSizes.map((b) => b.size); if (new Set(sizes).size !== sizes.length) return bad({ boxSizes: 'duplicate_size' }); if (!r.value.boxSizes.some((b) => b.active)) return bad({ boxSizes: 'need_one_active' })
    const ids = r.value.fillings.map((f) => f.id); if (new Set(ids).size !== ids.length) return bad({ fillings: 'duplicate_id' })
    const before = settings(); saveSettings({ boxSizes: r.value.boxSizes.sort((a, b) => a.size - b.size), fillings: r.value.fillings })
    audit(req, admin, 'giftbox.price_change', 'giftbox', { boxSizes: before.boxSizes, fillings: before.fillings }, r.value); return [200, { ok: true }]
  }),

  // ───── Coupons ─────
  ...crud('coupons', 'coupons', couponSchema, { idOf: (x) => x.code, unique: 'code', after: hydrate }),

  // ───── Shipping ─────
  'GET /api/admin/shipping': guard(ADMIN, () => { const s = settings(); return [200, { areas: s.areas, flatFee: s.flatFee, freeShip: s.freeShip, iceNote: s.iceNote, lowStock: s.lowStock }] }),
  'PUT /api/admin/shipping': guard(ADMIN, async (req, url, p, { admin }) => {
    const r = v({ flatFee: S.num({ min: 0, max: 5000, req: true }), freeShip: S.num({ min: 0, max: 1e6, req: true }), lowStock: S.num({ min: 0, max: 1000, int: true }), iceNote: S.loc({ max: 200, text: true }),
      areas: S.arr(S.obj({ id: S.slug(), ar: S.str({ req: true, max: 60 }), en: S.str({ max: 60 }), fee: S.num({ min: 0, max: 5000 }), eta: S.num({ min: 1, max: 7, int: true }), active: S.bool() }), { max: 100 }) }, await body(req))
    if (!r.ok) return bad(r.fields)
    const ids = r.value.areas.map((a) => a.id); if (new Set(ids).size !== ids.length) return bad({ areas: 'duplicate_id' })
    const before = settings(); saveSettings(r.value); audit(req, admin, 'shipping.price_change', 'shipping', { flatFee: before.flatFee, freeShip: before.freeShip, areas: before.areas, iceNote: before.iceNote }, r.value); return [200, { ok: true }]
  }),

  // ───── Offers & bundles ─────
  ...crud('offers', 'offers', offerSchema, { check: offerCheck, after: hydrate }),
  ...crud('bundles', 'bundles', bundleSchema, { idOf: (x) => 'b-' + x.slug, unique: 'slug' }),

  // ───── Reviews ─────
  // The shop shows only approved reviews, and none are seeded: these come from real customers
  // (submitted on a product page and approved here) or are typed in by the team.
  'GET /api/admin/reviews': guard(ADMIN, (req, url) => { const st = url.searchParams.get('status'); return [200, { items: db.filter('reviews', (r) => !st || r.status === st).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }] }),
  'POST /api/admin/reviews': guard(ADMIN, async (req, url, p, { admin }) => {
    const r = v(reviewSchema, await body(req)); if (!r.ok) return bad(r.fields)
    if (!db.find('products', r.value.productId)) return bad({ productId: 'unknown_product' })
    const item = db.upsert('reviews', { ...r.value, id: db.uid('r_'), userId: null, source: 'admin', createdAt: r.value.createdAt || now() })
    audit(req, admin, 'review.create', item.id, null, item); return [201, { item }]
  }),
  'PUT /api/admin/reviews/:id': guard(ADMIN, async (req, url, id, { admin }) => {
    const cur = db.find('reviews', id); if (!cur) return [404, { error: 'not_found' }]
    const r = v(reviewSchema, { ...cur, ...(await body(req)) }); if (!r.ok) return bad(r.fields)
    if (!db.find('products', r.value.productId)) return bad({ productId: 'unknown_product' })
    const item = db.upsert('reviews', { ...cur, ...r.value, id })
    audit(req, admin, 'review.update', id, cur, item); return [200, { item }]
  }),
  'POST /api/admin/reviews/:id/approve': guard(ADMIN, (req, url, id, { admin }) => { const r = db.find('reviews', id); if (!r) return [404, { error: 'not_found' }]; db.upsert('reviews', { ...r, status: 'approved', moderatedAt: now() }); audit(req, admin, 'review.approve', id); return [200, { ok: true }] }),
  'DELETE /api/admin/reviews/:id': guard(ADMIN, (req, url, id, { admin }) => { const r = db.find('reviews', id); if (!r) return [404, { error: 'not_found' }]; db.remove('reviews', (x) => x.id === id); audit(req, admin, 'review.delete', id, r, null); return [200, { ok: true }] }),

  // ───── Customers ─────
  'GET /api/admin/customers': guard(ADMIN, (req, url) => {
    const q = (url.searchParams.get('q') || '').toLowerCase(); const orders = db.all('orders'); const map = new Map()
    for (const u of db.all('users')) map.set(u.id, { key: u.id, name: u.name, email: u.email, phone: u.phone, registered: true, createdAt: u.createdAt, orders: 0, spent: 0, last: null })
    for (const o of orders) {
      const key = o.userId || 'phone:' + o.customer.phone
      const c = map.get(key) || { key, name: o.customer.name, email: o.customer.email, phone: o.customer.phone, registered: false, createdAt: o.createdAt, orders: 0, spent: 0, last: null }
      c.orders++; if (counted(o)) c.spent += o.totals.total; if (!c.last || o.createdAt > c.last) c.last = o.createdAt; map.set(key, c)
    }
    const items = [...map.values()].filter((c) => !q || [c.name, c.email, c.phone].join(' ').toLowerCase().includes(q)).sort((a, b) => (b.last || '').localeCompare(a.last || ''))
    return [200, { items }]
  }),
  'GET /api/admin/customers/:key': guard(ADMIN, (req, url, key) => {
    const u = key.startsWith('phone:') ? null : db.find('users', key); const phone = key.startsWith('phone:') ? key.slice(6) : null
    const orders = db.filter('orders', (o) => (u && o.userId === u.id) || (phone && !o.userId && o.customer.phone === phone)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    if (!u && !orders.length) return [404, { error: 'not_found' }]
    return [200, { customer: u ? { key, name: u.name, email: u.email, phone: u.phone, registered: true, createdAt: u.createdAt, addresses: u.addresses, prefs: u.prefs, providers: u.providers } : { key, name: orders[0].customer.name, phone, email: orders[0].customer.email, registered: false }, orders: orders.map((o) => ({ id: o.id, createdAt: o.createdAt, status: o.status, total: o.totals.total, items: o.totals.lines.map((l) => `${l.qty}× ${lineText(l)}`).join(' · ') })) }]
  }),

  // ───── Blog ─────
  'GET /api/admin/posts': guard(ADMIN, () => [200, { items: db.all('posts').sort((a, b) => String(b.publishedAt).localeCompare(a.publishedAt)).map((p) => ({ ...p, bodyText: { ar: fromBlocks(p.body?.ar), en: fromBlocks(p.body?.en) } })) }]),
  ...(() => {
    const c = crud('posts', 'posts', postSchema, { idOf: (x) => 'post-' + x.slug, unique: 'slug' })
    // wrap create/update: body text (markdown-lite) → portable text blocks
    const conv = (h) => async (req, url, id) => { const res = await h(req, url, id); if (res[0] < 300) { const { bodyText, ...it } = res[1].item; db.upsert('posts', { ...it, body: { ar: toBlocks(bodyText?.ar), en: toBlocks(bodyText?.en) } }) } return res }
    return { 'POST /api/admin/posts': conv(c['POST /api/admin/posts']), 'PUT /api/admin/posts/:id': conv(c['PUT /api/admin/posts/:id']), 'DELETE /api/admin/posts/:id': c['DELETE /api/admin/posts/:id'] }
  })(),

  // ───── Admin users (admin only) — these are normal user accounts with role admin/staff ─────
  'GET /api/admin/admins': guard(ADMIN, () => [200, { items: db.filter('users', (u) => ROLES.includes(u.role)).map(publicAdmin) }]),
  'POST /api/admin/admins': guard(ADMIN, async (req, url, p, { admin }) => {
    const b = await body(req); const r = v({ email: S.str({ req: true, max: 120, re: EMAIL }), name: S.str({ max: 60 }), role: S.oneOf(ROLES) }, b); if (!r.ok) return bad(r.fields)
    const email = r.value.email.toLowerCase(); const existing = db.find('users', (u) => u.email === email)
    if (existing && ROLES.includes(existing.role)) return bad({ email: 'already_team' })
    if (b.password && !strongPassword(b.password)) return bad({ password: 'weak_password' })
    if (!existing && !b.password) return bad({ password: 'weak_password' })
    const u = db.upsert('users', existing
      ? { ...existing, role: r.value.role, ...(b.password ? { passwordHash: hash(b.password), providers: [...new Set([...(existing.providers || []), 'credentials'])] } : {}) }
      : { id: db.uid('u_'), createdAt: now(), name: r.value.name || email.split('@')[0], email, role: r.value.role, passwordHash: hash(b.password), providers: ['credentials'], wishlist: [], addresses: [], prefs: { email: true, sms: false, marketing: false } })
    audit(req, admin, 'admin.grant', u.id, existing ? { role: existing.role || 'customer' } : null, { email, role: u.role }); return [201, { item: publicAdmin(u) }]
  }),
  'PUT /api/admin/admins/:id': guard(ADMIN, async (req, url, id, { admin }) => {
    const cur = db.find('users', id); if (!cur || !ROLES.includes(cur.role)) return [404, { error: 'not_found' }]
    const b = await body(req); const r = v({ name: S.str({ req: true, max: 60 }), role: S.oneOf([...ROLES, 'customer']) }, { name: cur.name, role: cur.role, ...b }); if (!r.ok) return bad(r.fields)
    if (cur.owner && id !== admin.id) return [403, { error: 'owner_protected' }]
    if (cur.owner && r.value.role !== 'admin') return [403, { error: 'owner_protected' }]
    const admins = db.filter('users', (u) => u.role === 'admin')
    if (id === admin.id && r.value.role !== 'admin') return [409, { error: 'cannot_demote_self' }]
    if (cur.role === 'admin' && r.value.role !== 'admin' && admins.length <= 1) return [409, { error: 'last_admin' }]
    const patch = { ...r.value }; if (b.password) { if (!strongPassword(b.password)) return bad({ password: 'weak_password' }); patch.passwordHash = hash(b.password) }
    const u = db.upsert('users', { ...cur, ...patch })
    if (b.password) db.remove('sessions', (s) => s.userId === id && id !== admin.id)
    audit(req, admin, 'admin.update', id, { name: cur.name, role: cur.role }, { name: u.name, role: u.role, ...(b.password ? { password: 'reset' } : {}) }); return [200, { item: publicAdmin(u) }]
  }),
  // "Delete" = revoke dashboard access (the person keeps their customer account & order history)
  'DELETE /api/admin/admins/:id': guard(ADMIN, (req, url, id, { admin }) => {
    const cur = db.find('users', id); if (!cur || !ROLES.includes(cur.role)) return [404, { error: 'not_found' }]
    if (cur.owner) return [403, { error: 'owner_protected' }]
    if (id === admin.id) return [409, { error: 'cannot_delete_self' }]
    if (cur.role === 'admin' && db.filter('users', (u) => u.role === 'admin').length <= 1) return [409, { error: 'last_admin' }]
    db.upsert('users', { ...cur, role: 'customer' }); audit(req, admin, 'admin.revoke', id, { role: cur.role }, { role: 'customer' }); return [200, { ok: true }]
  }),

  // ───── Site settings (address & contact) — ONE record, admin only ─────
  'GET /api/admin/site': guard(ADMIN, () => [200, { site: siteSettings() }]),
  'PUT /api/admin/site': guard(ADMIN, async (req, url, p, { admin }) => {
    const https = (x) => { const s = String(x ?? '').trim(); if (!s) return [null, '']; return /^https:\/\/[^\s<>"]+$/.test(s) && s.length <= 300 ? [null, s] : ['invalid'] }
    const r = v({
      address: S.loc({ max: 200, req: false }), map: S.str({ max: 600, re: /^(https:\/\/[^\s<>"]+|-?\d{1,2}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?)$/ }),
      phone: S.str({ max: 30, re: /^\+?[\d\s()-]{6,30}$/ }), whatsapp: S.str({ max: 15, re: /^\d{8,15}$/ }), email: S.str({ max: 120, re: EMAIL }),
      instapay: S.str({ max: 60, re: /^[A-Za-z0-9._@+-]{4,60}$/ }),   // "name@instapay" or the linked mobile number
      social: S.obj({ instagram: https, facebook: https, tiktok: https }), hours: S.loc({ max: 120, req: false }),
      customersBase: S.num({ min: 0, max: 1000000, int: true }),
    }, await body(req))
    if (!r.ok) return bad(r.fields)
    const before = siteSettings(); const after = saveSiteSettings(r.value)
    audit(req, admin, 'site.update', 'site', before, after); return [200, { site: after }]
  }),

  // ───── Audit & notifications ─────
  'GET /api/admin/audit': guard(ADMIN, (req, url) => { const a = url.searchParams.get('action'); return [200, { items: db.filter('audit', (x) => !a || x.action.startsWith(a)).slice(0, 300) }] }),
  'GET /api/admin/notifications': guard(ANY, () => [200, { notifications: db.all('notifications').slice(0, 100) }]),
  'GET /api/admin/outbox/:id': guard(ANY, (req, url, id) => { if (db.remote) { const o = db.find('outbox', path.basename(id)); return o ? [200, { html: o.html }] : [404, { error: 'not_found' }] } const f = path.join(db.DB_DIR, 'outbox', path.basename(id) + '.html'); return fs.existsSync(f) ? [200, { html: fs.readFileSync(f, 'utf8') }] : [404, { error: 'not_found' }] }),
}
