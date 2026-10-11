// Shared pricing rules — imported by BOTH the browser and the API server (server/index.js),
// so the totals shown to the customer are exactly what the server charges.
import { PRODUCTS } from '../data.js'
import { validateGiftBox } from './giftbox.js'

export let FREE_SHIP = 1000              // EGP — free delivery at/above this (after discount)
export let FLAT_FEE = 60                // default delivery fee; an area may override with its own fee
export let ICE_NOTE = { ar: 'يُشحن طلبك في صندوق ثلج عازل للحفاظ على الشوكولاتة', en: 'Shipped in an insulated ice box to protect your chocolate' }
export const CURRENCY = 'EGP'

// Delivery is Cairo-only. Fee & ETA per area (edit freely).
export const AREAS = [
  { id: 'nasr-city', ar: 'مدينة نصر', en: 'Nasr City', fee: 50, eta: 1 },
  { id: 'heliopolis', ar: 'مصر الجديدة', en: 'Heliopolis', fee: 50, eta: 1 },
  { id: 'downtown', ar: 'وسط البلد', en: 'Downtown', fee: 55, eta: 1 },
  { id: 'zamalek', ar: 'الزمالك', en: 'Zamalek', fee: 55, eta: 1 },
  { id: 'mohandessin', ar: 'المهندسين', en: 'Mohandessin', fee: 55, eta: 1 },
  { id: 'dokki', ar: 'الدقي', en: 'Dokki', fee: 55, eta: 1 },
  { id: 'maadi', ar: 'المعادي', en: 'Maadi', fee: 60, eta: 1 },
  { id: 'new-cairo', ar: 'القاهرة الجديدة / التجمع', en: 'New Cairo / Tagamoa', fee: 65, eta: 1 },
  { id: 'rehab', ar: 'الرحاب', en: 'El Rehab', fee: 70, eta: 2 },
  { id: 'madinaty', ar: 'مدينتي', en: 'Madinaty', fee: 75, eta: 2 },
  { id: 'shorouk', ar: 'الشروق', en: 'El Shorouk', fee: 75, eta: 2 },
  { id: 'mokattam', ar: 'المقطم', en: 'Mokattam', fee: 60, eta: 1 },
  { id: 'shubra', ar: 'شبرا', en: 'Shubra', fee: 60, eta: 1 },
  { id: 'ain-shams', ar: 'عين شمس', en: 'Ain Shams', fee: 60, eta: 1 },
]
export const areaById = (id) => AREAS.find((a) => a.id === id && a.active !== false)
export const activeAreas = () => AREAS.filter((a) => a.active !== false)
export const areaFee = (a) => (a?.fee ?? null) === null || a.fee === '' ? FLAT_FEE : Number(a.fee)
export function setPricing({ areas, flatFee, freeShip, iceNote, coupons, offers } = {}) {
  if (Array.isArray(offers)) OFFERS.splice(0, OFFERS.length, ...offers)
  if (Array.isArray(areas)) AREAS.splice(0, AREAS.length, ...areas)
  if (flatFee != null) FLAT_FEE = Number(flatFee)
  if (freeShip != null) FREE_SHIP = Number(freeShip)
  if (iceNote) ICE_NOTE = iceNote
  if (coupons) { for (const k of Object.keys(COUPONS)) delete COUPONS[k]; Object.assign(COUPONS, coupons) }
}

// Offers managed in /admin. discountType: percent (value %) | fixed (value EGP off each unit) | bundle (value = price for one of each listed product)
// Applies to `products` and/or `categories`; empty both = whole catalogue (percent/fixed). Only active offers inside their dates count.
export const OFFERS = []
export const offerLive = (o, now = new Date()) => o.active === true && (!o.startsAt || new Date(o.startsAt) <= now) && (!o.endsAt || new Date(o.endsAt) > now)
const offerHits = (o, p) => (!o.products?.length && !o.categories?.length) || o.products?.includes(p.id) || o.categories?.some((c) => p.cat?.includes(c))
export function applyOffers(lines, now = new Date()) {
  const live = OFFERS.filter((o) => offerLive(o, now)); const applied = []; let total = 0
  const left = lines.map((l) => (l.id === 'bundle' || l.id === 'custom-box' ? 0 : l.qty)) // units still eligible (no double discounts)
  const prod = (l) => PRODUCTS.find((p) => p.id === l.id)
  // 1) bundle prices: one of each listed product for `value`
  for (const o of live.filter((o) => o.discountType === 'bundle' && o.products?.length >= 2)) {
    const idx = o.products.map((id) => lines.findIndex((l, i) => l.id === id && left[i] > 0)); if (idx.some((i) => i < 0)) continue
    const per = o.products.map((id) => lines.reduce((n, l, i) => n + (l.id === id ? left[i] : 0), 0)); const sets = Math.min(...per)
    const full = o.products.reduce((s, id) => s + (lines.find((l) => l.id === id)?.unit || 0), 0); const save = (full - o.value) * sets
    if (sets < 1 || save <= 0) continue
    for (const id of o.products) { let need = sets; lines.forEach((l, i) => { if (l.id === id && need > 0) { const take = Math.min(need, left[i]); left[i] -= take; need -= take } }) }
    applied.push({ id: o.id, title: o.title, type: 'bundle', amount: save, sets }); total += save
  }
  // 2) percent / fixed per unit — best single offer per line
  lines.forEach((l, i) => {
    if (!left[i]) return; const p = prod(l); if (!p) return
    let best = null, off = 0
    for (const o of live) { if (o.discountType === 'bundle' || !offerHits(o, p)) continue; const u = o.discountType === 'percent' ? Math.round(l.unit * Math.min(100, o.value) / 100) : Math.min(o.value, l.unit); if (u > off) { off = u; best = o } }
    if (!best) return; const amount = off * left[i]; const a = applied.find((x) => x.id === best.id)
    a ? (a.amount += amount) : applied.push({ id: best.id, title: best.title, type: best.discountType, amount }); total += amount
  })
  return { offerDiscount: total, offers: applied }
}

// type: percent | fixed | freeship ; min = minimum subtotal ; expires = ISO date
export const COUPONS = {
  MODA10: { type: 'percent', value: 10, min: 0, firstOrder: true, label: { ar: 'خصم ١٠٪ لأول طلب', en: '10% off first order' } },
  DAILY20: { type: 'percent', value: 20, min: 80, label: { ar: 'عرض اليوم ٢٠٪', en: 'Deal of the day 20%' } },
  SAVE50: { type: 'fixed', value: 50, min: 500, label: { ar: 'خصم ٥٠ ج.م', en: '50 EGP off' } },
  FREESHIP: { type: 'freeship', value: 0, min: 300, label: { ar: 'توصيل مجاني', en: 'Free delivery' } },
}

export function validateCoupon(code, subtotal, now = new Date()) {
  const c = String(code || '').trim().toUpperCase()
  if (!c) return { ok: false, error: 'empty' }
  const rule = COUPONS[c]
  if (!rule || rule.active === false) return { ok: false, error: 'invalid' }
  if (rule.usageLimit && (rule.used || 0) >= rule.usageLimit) return { ok: false, error: 'exhausted' }
  if (rule.expires && now > new Date(rule.expires + 'T23:59:59')) return { ok: false, error: 'expired' }
  if (subtotal < rule.min) return { ok: false, error: 'min', min: rule.min }
  return { ok: true, code: c, rule }
}

// Resolve unit price from catalogue — never trust client prices.
// catalog.bundles is passed by the server (from the DB or the seed) so bundle prices can't be spoofed;
// in the browser (no catalog) the price stored on the cart line is used for display only.
export function bundleFor(item, catalog) { return catalog?.bundles?.find((b) => b.slug === item.bundle) }
export function unitPrice(item, catalog) {
  if (item.id === 'bundle') return catalog?.bundles ? bundleFor(item, catalog)?.price ?? null : item.price ?? null
  if (item.id === 'custom-box') { const v = validateGiftBox(item.custom); return v.ok ? v.box.price : null }
  const p = PRODUCTS.find((x) => x.id === item.id); return p && p.visible !== false ? p.price : null
}

export function computeTotals({ items, coupon, areaId, catalog }) {
  const lines = items.map((i) => ({ ...i, unit: unitPrice(i, catalog) }))
  if (lines.some((l) => l.unit == null || !(l.qty >= 1))) return { error: 'bad_item' }
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0)
  const { offerDiscount, offers } = applyOffers(lines)            // active admin offers, applied first
  const base = subtotal - offerDiscount
  const v = coupon ? validateCoupon(coupon, base) : { ok: false }
  let discount = 0
  if (v.ok && v.rule.type === 'percent') discount = Math.round(base * v.rule.value / 100)
  if (v.ok && v.rule.type === 'fixed') discount = Math.min(v.rule.value, base)
  const afterDiscount = base - discount
  const area = areaById(areaId)
  const freeByThreshold = afterDiscount >= FREE_SHIP
  const bundleFree = lines.some((l) => l.id === 'bundle' && (catalog ? bundleFor(l, catalog)?.freeDelivery : l.freeDelivery))
  const shipping = !area || subtotal === 0 || freeByThreshold || bundleFree || (v.ok && v.rule.type === 'freeship') ? 0 : areaFee(area)
  return {
    lines, subtotal, offerDiscount, offers, discount, shipping, total: afterDiscount + shipping,
    coupon: v.ok ? v.code : null, couponError: coupon && !v.ok ? v : null,
    freeShipping: shipping === 0 && !!area, remainingForFree: Math.max(0, FREE_SHIP - afterDiscount), area,
  }
}
