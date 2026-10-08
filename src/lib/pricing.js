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
export function setPricing({ areas, flatFee, freeShip, iceNote, coupons } = {}) {
  if (Array.isArray(areas)) AREAS.splice(0, AREAS.length, ...areas)
  if (flatFee != null) FLAT_FEE = Number(flatFee)
  if (freeShip != null) FREE_SHIP = Number(freeShip)
  if (iceNote) ICE_NOTE = iceNote
  if (coupons) { for (const k of Object.keys(COUPONS)) delete COUPONS[k]; Object.assign(COUPONS, coupons) }
}

// type: percent | fixed | freeship ; min = minimum subtotal ; expires = ISO date
export const COUPONS = {
  MODA10: { type: 'percent', value: 10, min: 0, firstOrder: true, label: { ar: 'خصم ١٠٪ لأول طلب', en: '10% off first order' } },
  DAILY20: { type: 'percent', value: 20, min: 80, label: { ar: 'عرض اليوم ٢٠٪', en: 'Deal of the day 20%' } },
  RAMADAN15: { type: 'percent', value: 15, min: 300, expires: '2027-03-31', label: { ar: 'رمضان ١٥٪', en: 'Ramadan 15%' } },
  EID10: { type: 'percent', value: 10, min: 200, expires: '2027-04-30', label: { ar: 'العيد ١٠٪', en: 'Eid 10%' } },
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
// catalog.bundles is passed by the server (from Sanity/seed) so bundle prices can't be spoofed;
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
  const v = coupon ? validateCoupon(coupon, subtotal) : { ok: false }
  let discount = 0
  if (v.ok && v.rule.type === 'percent') discount = Math.round(subtotal * v.rule.value / 100)
  if (v.ok && v.rule.type === 'fixed') discount = Math.min(v.rule.value, subtotal)
  const afterDiscount = subtotal - discount
  const area = areaById(areaId)
  const freeByThreshold = afterDiscount >= FREE_SHIP
  const bundleFree = lines.some((l) => l.id === 'bundle' && (catalog ? bundleFor(l, catalog)?.freeDelivery : l.freeDelivery))
  const shipping = !area || subtotal === 0 || freeByThreshold || bundleFree || (v.ok && v.rule.type === 'freeship') ? 0 : areaFee(area)
  return {
    lines, subtotal, discount, shipping, total: afterDiscount + shipping,
    coupon: v.ok ? v.code : null, couponError: coupon && !v.ok ? v : null,
    freeShipping: shipping === 0 && !!area, remainingForFree: Math.max(0, FREE_SHIP - afterDiscount), area,
  }
}
