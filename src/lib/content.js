// Content layer: local seed content, overridden by whatever the admin edits in /admin.
// (Blog posts, policies and the About page are edited in /admin → Blog / Content.)
import * as seed from '../content/seed.js'

const now = () => Date.now()
const live = (x) => (!x.startsAt || new Date(x.startsAt) <= now()) && (!x.endsAt || new Date(x.endsAt) > now())

// Live source: in the browser our public API, on the server the DB readers registered by server/catalog.js
let localSource = null
export const setLocalSource = (src) => { localSource = src }
const isBrowser = typeof window !== 'undefined'
async function local(key, params) {
  if (localSource?.[key]) return localSource[key](params || {})
  if (isBrowser && ['offers', 'bundles', 'posts', 'post', 'settings'].includes(key)) { const r = await fetch(`/api/content/${key}${params?.slug ? '?slug=' + encodeURIComponent(params.slug) : ''}`); if (r.ok) return (await r.json()).data }
  return null
}
const cache = new Map()
async function load(key, params, fallback, ttl = isBrowser ? 60e3 : 0) {
  const k = key + JSON.stringify(params || {}); const hit = cache.get(k)
  if (hit && now() - hit.t < ttl) return hit.v
  let v
  try { v = await local(key, params) } catch {}
  if (v == null) v = fallback()
  cache.set(k, { v, t: now() }); return v
}

// Offers & site settings are always managed in /admin (our DB) — never hardcoded seed.
async function dbOnly(key) { const k = 'db:' + key; const hit = cache.get(k); if (hit && now() - hit.t < (isBrowser ? 60e3 : 0)) return hit.v; let v = null; try { v = await local(key) } catch {} ; cache.set(k, { v, t: now() }); return v }
export const getOffers = async () => (await dbOnly('offers')) || []
export const getBundles = () => load('bundles', null, () => seed.bundles.filter((b) => b.active && live(b)))
export const getPosts = () => load('posts', null, () => seed.posts.map(({ body, ...p }) => p))
export const getPost = (slug) => load('post', { slug }, () => seed.posts.find((p) => p.slug === slug) || null)
export const getPolicy = (slug) => load('policy', { slug }, () => seed.policies.find((p) => p.slug === slug) || null)
export const getAbout = () => load('about', null, () => seed.about)
export const getSettings = () => dbOnly('settings')
