// Site settings (address & contact) — ONE DB record edited in /admin → Settings.
// Hydrated from /api/catalog before first render (src/main.jsx). Nothing here is hardcoded: empty = hidden.
export const SITE = { address: { ar: '', en: '' }, map: '', phone: '', whatsapp: '', email: '', instapay: '', social: { instagram: '', facebook: '', tiktok: '' }, hours: { ar: '', en: '' }, payments: { card: false }, customers: { total: 0, real: 0, base: 50 } }
export function setSite(s) { if (!s) return; Object.assign(SITE, s, { payments: { card: false, ...(s.payments || {}) } }, { address: { ar: '', en: '', ...(s.address || {}) }, hours: { ar: '', en: '', ...(s.hours || {}) }, social: { instagram: '', facebook: '', tiktok: '', ...(s.social || {}) } }) }

export const loc = (x, lang) => (x?.[lang] || x?.ar || x?.en || '').trim()
export const hasAddress = () => !!(SITE.address.ar?.trim() || SITE.address.en?.trim())
export const hasHours = () => !!(SITE.hours.ar?.trim() || SITE.hours.en?.trim())
export const socials = () => Object.entries(SITE.social || {}).filter(([, v]) => v)
export const waLink = (text) => (SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null)
export const telLink = () => (SITE.phone ? `tel:${SITE.phone.replace(/[^\d+]/g, '')}` : null)

const COORDS = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/
/** Coordinates if the admin entered them (or a Google Maps URL that contains them). */
export function coords() {
  const m = SITE.map?.match(COORDS) || SITE.map?.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || SITE.map?.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/)
  return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null
}
/** { embed, directions } for the Contact map — or null when no address is set (map is hidden). */
export function mapInfo(lang) {
  if (!hasAddress()) return null
  const map = (SITE.map || '').trim(); const c = coords()
  const isUrl = /^https:\/\//.test(map)
  const embedUrl = isUrl && /google\.[^/]+\/maps\/embed/.test(map) ? map : null
  let q = c ? `${c.lat},${c.lng}` : null
  if (!q && isUrl) { try { q = new URL(map).searchParams.get('q') || new URL(map).searchParams.get('query') } catch {} }
  if (!q) q = loc(SITE.address, 'en') || loc(SITE.address, 'ar')
  return {
    embed: embedUrl || `https://www.google.com/maps?q=${encodeURIComponent(q)}&hl=${lang}&z=15&output=embed`,
    directions: isUrl && !embedUrl ? map : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`,
  }
}
/** schema.org LocalBusiness built only from what the admin filled in. */
export function localBusinessLd() {
  const c = coords(); const ld = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'Moda Sweets', alternateName: 'مودا شوكليت' }
  if (SITE.phone) ld.telephone = SITE.phone
  if (SITE.email) ld.email = SITE.email
  if (hasAddress()) ld.address = { '@type': 'PostalAddress', streetAddress: loc(SITE.address, 'en') || loc(SITE.address, 'ar'), addressLocality: 'Cairo', addressCountry: 'EG' }
  if (c) ld.geo = { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lng }
  if (hasHours()) ld.openingHours = loc(SITE.hours, 'en') || loc(SITE.hours, 'ar')
  const same = socials().map(([, v]) => v); if (same.length) ld.sameAs = same
  return ld
}
/** Replace {phone} {whatsapp} {email} tokens in content (e.g. policies) with live settings. */
export const fillTokens = (text) => String(text).replace(/\{(phone|whatsapp|email)\}/g, (_, k) => (k === 'whatsapp' ? (SITE.whatsapp ? '+' + SITE.whatsapp : '—') : SITE[k] || '—'))
