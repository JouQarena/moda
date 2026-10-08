// Gift box business rules — shared by the Gift Builder UI and the API server.
import { BOX_SIZES, FILLINGS, PRODUCTS } from '../data.js'

export const NAME_MAX = 24
export const MESSAGE_MAX = 160
export const RIBBONS = [
  { id: 'gold', hex: '#C9A86A', ar: 'ذهبي', en: 'Gold' },
  { id: 'caramel', hex: '#D7A86E', ar: 'كراميل', en: 'Caramel' },
  { id: 'cream', hex: '#FFF8F0', ar: 'كريمي', en: 'Cream' },
  { id: 'chocolate', hex: '#3E2723', ar: 'شوكولاتة', en: 'Chocolate' },
]
// Grid layout per size: [cols, rows]
const FIXED = { 6: [3, 2], 9: [3, 3], 12: [4, 3], 16: [4, 4], 20: [5, 4], 24: [6, 4] }
export const layoutFor = (n) => FIXED[n] || [n <= 8 ? 4 : n <= 15 ? 5 : 6, Math.ceil(n / (n <= 8 ? 4 : n <= 15 ? 5 : 6))]
export const LAYOUT = new Proxy({}, { get: (_, k) => layoutFor(Number(k)) })

export const boxFor = (size) => BOX_SIZES.find((b) => b.size === size && b.active !== false)
export const activeSizes = () => BOX_SIZES.filter((b) => b.active !== false).sort((a, b) => a.size - b.size)
// Pieces available in the builder = fillings that are active AND used by at least one visible, box-eligible product
export const builderFillings = () => { const used = new Set(PRODUCTS.filter((p) => p.boxEligible && p.visible !== false).flatMap((p) => p.fillings || [])); return FILLINGS.filter((f) => f.active !== false && used.has(f.id)) }
export const fillingById = (id) => FILLINGS.find((f) => f.id === id)
const allowedFilling = (id) => builderFillings().some((f) => f.id === id)
const clean = (s, max) => String(s || '').replace(/[<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Validates & normalises a custom box. Returns { ok, box } or { ok:false, error }. */
export function validateGiftBox(c) {
  const b = boxFor(Number(c?.size))
  if (!b) return { ok: false, error: 'size' }
  const slots = Array.isArray(c.slots) ? c.slots : []
  if (slots.length !== b.size || slots.some((id) => !allowedFilling(id))) return { ok: false, error: 'incomplete' }
  const name = clean(c.name, NAME_MAX), message = clean(c.message, MESSAGE_MAX)
  const ribbon = RIBBONS.some((r) => r.id === c.ribbon) ? c.ribbon : 'gold'
  return { ok: true, box: { size: b.size, price: b.price, slots, name, message, ribbon } }
}

export const countsOf = (slots) => slots.reduce((m, id) => (id && (m[id] = (m[id] || 0) + 1), m), {})
export const summary = (slots, lang) => Object.entries(countsOf(slots)).map(([id, n]) => `${n}× ${fillingById(id)?.[lang]}`).join(lang === 'ar' ? '، ' : ', ')
/** Stable key so two identical boxes merge into one cart line (qty 2). */
export const boxKey = (b) => 'giftbox:' + [b.size, [...b.slots].join('.'), b.name, b.message, b.ribbon].join('|')
