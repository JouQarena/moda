import * as db from './db.js'
import { body, PHONE, EMAIL } from './http.js'
import { publicUser } from './auth.js'
import { areaById } from '../src/lib/pricing.js'
import { PRODUCTS } from '../src/data.js'

const need = (fn) => async (req, url, p, ctx) => ctx.session ? fn(req, url, p, ctx, ctx.session._user) : [401, { error: 'unauthorized' }]
const save = (u, patch) => db.upsert('users', { ...u, ...patch, updatedAt: new Date().toISOString() })

function cleanAddress(b) {
  const errors = {}
  if (!areaById(b.areaId)) errors.areaId = 'cairo_only'
  if (!b.street || b.street.trim().length < 5) errors.street = 'required'
  if (b.phone && !PHONE.test(b.phone)) errors.phone = 'invalid'
  return Object.keys(errors).length ? { errors } : { address: { label: String(b.label || 'Home').slice(0, 30), recipient: String(b.recipient || '').slice(0, 60), phone: b.phone || '', areaId: b.areaId, street: b.street.trim().slice(0, 200), landmark: String(b.landmark || '').slice(0, 120) } }
}
export const publicOrder = (o) => o && ({ ...o, payment: { ...o.payment, raw: undefined } })

export const accountRoutes = {
  'GET /api/account': need((req, url, p, ctx, u) => [200, { user: publicUser(u), addresses: u.addresses, wishlist: u.wishlist }]),

  'PATCH /api/account/profile': need(async (req, url, p, ctx, u) => {
    const b = await body(req); const errors = {}; const patch = {}
    if (b.name !== undefined) { if (b.name.trim().length < 2) errors.name = 'required'; else patch.name = b.name.trim().slice(0, 60) }
    if (b.email !== undefined && b.email !== u.email) { const e = b.email.trim().toLowerCase(); if (!EMAIL.test(e)) errors.email = 'invalid'; else if (db.find('users', (x) => x.email === e && x.id !== u.id)) errors.email = 'taken'; else patch.email = e }
    if (b.phone !== undefined && b.phone !== u.phone) { if (b.phone && !PHONE.test(b.phone)) errors.phone = 'invalid'; else if (b.phone && db.find('users', (x) => x.phone === b.phone && x.id !== u.id)) errors.phone = 'taken'; else { patch.phone = b.phone; patch.phoneVerified = false } }
    if (b.prefs) patch.prefs = { email: !!b.prefs.email, sms: !!b.prefs.sms, marketing: !!b.prefs.marketing }
    if (Object.keys(errors).length) return [422, { error: 'validation', fields: errors }]
    return [200, { user: publicUser(save(u, patch)) }]
  }),

  // Wishlist — PUT replaces (client merges guest list on login)
  'GET /api/account/wishlist': need((req, url, p, ctx, u) => [200, { wishlist: u.wishlist }]),
  'PUT /api/account/wishlist': need(async (req, url, p, ctx, u) => {
    const b = await body(req); const ids = [...new Set((b.wishlist || []).filter((id) => PRODUCTS.some((x) => x.id === id)))].slice(0, 100)
    save(u, { wishlist: ids }); return [200, { wishlist: ids }]
  }),

  // Addresses (Cairo only)
  'GET /api/account/addresses': need((req, url, p, ctx, u) => [200, { addresses: u.addresses }]),
  'POST /api/account/addresses': need(async (req, url, p, ctx, u) => {
    const r = cleanAddress(await body(req)); if (r.errors) return [422, { error: 'validation', fields: r.errors }]
    if (u.addresses.length >= 10) return [400, { error: 'limit' }]
    const a = { id: db.uid('a_'), ...r.address, isDefault: u.addresses.length === 0 }
    save(u, { addresses: [...u.addresses, a] }); return [201, { address: a }]
  }),
  'PUT /api/account/addresses/:id': need(async (req, url, id, ctx, u) => {
    const b = await body(req); const cur = u.addresses.find((a) => a.id === id); if (!cur) return [404, { error: 'not_found' }]
    let list = u.addresses
    if (b.isDefault) list = list.map((a) => ({ ...a, isDefault: a.id === id }))
    if (b.street !== undefined) { const r = cleanAddress({ ...cur, ...b }); if (r.errors) return [422, { error: 'validation', fields: r.errors }]; list = list.map((a) => a.id === id ? { ...a, ...r.address } : a) }
    save(u, { addresses: list }); return [200, { addresses: list }]
  }),
  'DELETE /api/account/addresses/:id': need((req, url, id, ctx, u) => {
    let list = u.addresses.filter((a) => a.id !== id); if (list.length && !list.some((a) => a.isDefault)) list[0] = { ...list[0], isDefault: true }
    save(u, { addresses: list }); return [200, { addresses: list }]
  }),

  'GET /api/account/orders': need((req, url, p, ctx, u) => [200, { orders: db.filter('orders', (o) => o.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(publicOrder) }]),
  'GET /api/account/notifications': need((req, url, p, ctx, u) => [200, { notifications: db.filter('notifications', (n) => n.userId === u.id).slice(0, 50) }]),
}
