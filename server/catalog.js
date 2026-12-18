// Editable catalog & content stored in the DB (seeded once from the code defaults).
// After every admin edit we call hydrate() so pricing.js / data.js / giftbox.js (shared with the browser) see live values.
import * as db from './db.js'
import { PRODUCTS, FILLINGS, BOX_SIZES, setCatalog } from '../src/data.js'
import { AREAS, COUPONS, FREE_SHIP, FLAT_FEE, ICE_NOTE, setPricing } from '../src/lib/pricing.js'
import * as seed from '../src/content/seed.js'
import { setLocalSource } from '../src/lib/content.js'

const SETTINGS_ID = 'store'
const SITE_ID = 'site' // ONE record holding address & contact info (edited in /admin → Settings)
const SITE_DEFAULT = { address: { ar: '', en: '' }, map: '', phone: '', whatsapp: '', email: '', instapay: '', social: { instagram: '', facebook: '', tiktok: '' }, hours: { ar: '', en: '' }, customersBase: 50 }
const clone = (x) => JSON.parse(JSON.stringify(x))

export function seedIfEmpty() {
  if (!db.all('products').length) {
    PRODUCTS.forEach((p, i) => db.upsert('products', {
      ...clone(p), type: p.cat.includes('box') ? 'box' : p.price <= 10 ? 'mini' : p.weight?.startsWith('80') ? 'bar' : 'piece',
      images: [p.img], stock: p.cat.includes('box') ? 40 : 120, visible: true, boxEligible: !p.cat.includes('box'), featured: !!p.featured, order: i,
    }))
  }
  if (!db.find('settings', SETTINGS_ID)) {
    db.upsert('settings', {
      id: SETTINGS_ID, freeShip: FREE_SHIP, flatFee: FLAT_FEE, iceNote: ICE_NOTE, lowStock: 10,
      areas: AREAS.map((a) => ({ ...a, active: true })),
      boxSizes: BOX_SIZES.map((b) => ({ ...b, active: true })),
      fillings: FILLINGS.map((f) => ({ ...f, active: true })),
    })
  }
  if (!db.find('settings', SITE_ID)) db.upsert('settings', { id: SITE_ID, ...clone(SITE_DEFAULT), updatedAt: null }) // empty until filled in by the admin — nothing fake is shown
  if (!db.all('coupons').length) for (const [code, c] of Object.entries(COUPONS)) db.upsert('coupons', { id: code, code, ...clone(c), active: true, used: 0, usageLimit: c.usageLimit || null })
  if (!db.all('posts').length) seed.posts.forEach((p) => db.upsert('posts', { id: 'post-' + p.slug, ...clone(p), published: true }))
  // Reviews are never seeded: only real ones added from /admin → Reviews are shown.
}

export const settings = () => db.find('settings', SETTINGS_ID)
// Real customers: one per phone (or email when a guest left no phone), cancelled orders excluded.
// Never hardcoded in the UI: the site asks the API for this number.
export function realCustomers() {
  const seen = new Set()
  for (const o of db.all('orders')) {
    if (o.status === 'cancelled') continue
    const key = String(o.customer?.phone || '').replace(/\D/g, '') || String(o.customer?.email || '').trim().toLowerCase()
    if (key) seen.add(key)
  }
  return seen.size
}
export function customersTotal() {
  const raw = siteSettings().customersBase
  const base = raw == null || raw === '' ? 50 : Number(raw)
  return Math.max(0, Number.isFinite(base) ? base : 50) + realCustomers()
}
export const siteSettings = () => { const { id, ...s } = db.find('settings', SITE_ID) || SITE_DEFAULT; return { ...clone(SITE_DEFAULT), ...s, social: { ...SITE_DEFAULT.social, ...(s.social || {}) } } }
export const saveSiteSettings = (patch) => { const { id, ...s } = db.upsert('settings', { ...siteSettings(), ...patch, id: SITE_ID, updatedAt: new Date().toISOString() }); return s }
// Offers managed in /admin; computeTotals (shared by server & browser) applies the live ones
const offerFields = ({ id, title, description, image, discountType, value, products, categories, startsAt, endsAt, active }) => ({ id, title, description, image, discountType, value, products: products || [], categories: categories || [], startsAt, endsAt, active })
export const liveOffers = () => db.filter('offers', (o) => o.active === true && o.discountType && live(o)).map(offerFields)
export const saveSettings = (patch) => { const s = db.upsert('settings', { ...settings(), ...patch, id: SETTINGS_ID }); hydrate(); return s }

const live = (x, now = Date.now()) => (!x.startsAt || new Date(x.startsAt) <= now) && (!x.endsAt || new Date(x.endsAt) > now)

export function hydrate() {
  const s = settings()
  const products = db.all('products').sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((p) => ({ ...p, img: p.images?.[0] || p.img }))
  setCatalog({ products, fillings: s.fillings, boxSizes: s.boxSizes })
  const coupons = Object.fromEntries(db.all('coupons').map((c) => [c.code, c]))
  setPricing({ areas: s.areas, flatFee: s.flatFee, freeShip: s.freeShip, iceNote: s.iceNote, coupons, offers: db.filter('offers', (o) => o.discountType).map(offerFields) })
}

// Content source for src/lib/content.js (posts, policies, about — edited in /admin)
setLocalSource({
  offers: () => liveOffers().sort((a, b) => String(a.endsAt || '9').localeCompare(String(b.endsAt || '9'))),
  settings: () => siteSettings(),
  bundles: () => db.filter('bundles', (b) => b.active && live(b)),
  posts: () => db.filter('posts', (p) => p.published).sort((a, b) => String(b.publishedAt).localeCompare(a.publishedAt)).map(({ body, ...p }) => p),
  post: ({ slug }) => db.find('posts', (p) => p.slug === slug && p.published) || null,
})

// Public catalog payload for the storefront (no coupons, no stock numbers beyond availability)
export function publicCatalog() {
  const s = settings()
  return {
    products: db.all('products').filter((p) => p.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map(({ stock, ...p }) => ({ ...p, img: p.images?.[0] || p.img, inStock: stock == null || stock > 0, lowStock: stock != null && stock > 0 && stock <= (s.lowStock || 10) ? stock : null })),
    site: siteSettings(), offers: db.filter('offers', (o) => o.active === true && o.discountType && (!o.endsAt || new Date(o.endsAt) > new Date())).map(offerFields), // incl. scheduled ones; computeTotals checks the dates
    fillings: s.fillings, boxSizes: s.boxSizes, shipping: { areas: s.areas.filter((a) => a.active !== false), flatFee: s.flatFee, freeShip: s.freeShip, iceNote: s.iceNote },
    // No online payment: cash on delivery or an InstaPay transfer confirmed over WhatsApp
    payments: { card: false },
    // Baseline from /admin → Settings plus the customers who really ordered
    customers: { total: customersTotal(), real: realCustomers(), base: siteSettings().customersBase },
    reviewsSummary: Object.fromEntries(Object.entries(db.filter('reviews', (r) => r.status === 'approved').reduce((m, r) => ((m[r.productId] ||= []).push(r.stars), m), {})).map(([k, v]) => [k, { count: v.length, avg: Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 }])),
  }
}

// Stock: reserve on order, release on cancel. Returns list of problems.
export function checkStock(lines) {
  const need = {}
  for (const l of lines) if (l.id !== 'custom-box' && l.id !== 'bundle') need[l.id] = (need[l.id] || 0) + l.qty
  return Object.entries(need).filter(([id, q]) => { const p = db.find('products', id); return p && p.stock != null && p.stock < q }).map(([id]) => id)
}
export function adjustStock(lines, sign) {
  for (const l of lines) {
    if (l.id === 'custom-box' || l.id === 'bundle') continue
    const p = db.find('products', l.id); if (p && p.stock != null) db.upsert('products', { ...p, stock: Math.max(0, p.stock + sign * l.qty) })
  }
  hydrate()
}
