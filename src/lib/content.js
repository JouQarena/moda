// Content layer: Sanity (GROQ) with automatic fallback to local seed content.
import { groq, sanityEnabled } from './sanity.js'
import * as seed from '../content/seed.js'

const IMG = (f = 'image') => `"${f}": ${f}.asset->url`
const BODY = (f) => `"${f}": { "ar": ${f}.ar[]{ ..., _type == "image" => { _type, alt, "url": asset->url } }, "en": ${f}.en[]{ ..., _type == "image" => { _type, alt, "url": asset->url } } }`
const Q = {
  offers: `*[_type == "offer" && (!defined(startsAt) || startsAt <= now()) && (!defined(endsAt) || endsAt > now())] | order(order asc){ _id, kind, season, tag, title, subtitle, couponCode, discountLabel, products, repeatsDaily, startsAt, endsAt, order, ${IMG()} }`,
  bundles: `*[_type == "bundle" && active == true && (!defined(startsAt) || startsAt <= now()) && (!defined(endsAt) || endsAt > now())]{ _id, "slug": slug.current, season, title, description, items, price, compareAt, freeDelivery, stock, endsAt, ${IMG()} }`,
  posts: `*[_type == "post" && defined(slug.current)] | order(publishedAt desc){ "slug": slug.current, title, excerpt, category, publishedAt, author, ${IMG('cover')} }`,
  post: `*[_type == "post" && slug.current == $slug][0]{ "slug": slug.current, title, excerpt, category, publishedAt, author, recipe, relatedProducts, seo, ${IMG('cover')}, ${BODY('body')} }`,
  policy: `*[_type == "policy" && slug.current == $slug][0]{ "slug": slug.current, title, updatedAt, seo, ${BODY('body')} }`,
  about: `*[_type == "about"][0]{ heading, quote, milestones, values, seo, ${IMG('hero')}, ${IMG('storyImage')}, ${BODY('story')} }`,
  settings: `*[_type == "settings"][0]{ whatsapp, phone, email, address, hours, mapQuery, social }`,
}
const now = () => Date.now()
const live = (x) => (!x.startsAt || new Date(x.startsAt) <= now()) && (!x.endsAt || new Date(x.endsAt) > now())

// Non-Sanity source: browser → our public API; server → DB readers registered by server/catalog.js
let localSource = null
export const setLocalSource = (src) => { localSource = src }
const isBrowser = typeof window !== 'undefined'
async function local(key, params) {
  if (localSource?.[key]) return localSource[key](params || {})
  if (isBrowser && ['offers', 'bundles', 'posts', 'post', 'settings'].includes(key)) { const r = await fetch(`/api/content/${key}${params?.slug ? '?slug=' + encodeURIComponent(params.slug) : ''}`); if (r.ok) return (await r.json()).data }
  return null
}
const cache = new Map()
async function load(key, query, params, fallback, ttl = isBrowser ? 60e3 : 0) {
  const k = key + JSON.stringify(params || {}); const hit = cache.get(k)
  if (hit && now() - hit.t < ttl) return hit.v
  let v
  if (sanityEnabled) { try { v = await groq(query, params) } catch (e) { console.warn('[content] Sanity failed, using seed:', e.message) } }
  if (v == null && !sanityEnabled) { try { v = await local(key, params) } catch {} }
  if (v == null) v = fallback()
  cache.set(k, { v, t: now() }); return v
}

// Offers & site settings are always managed in /admin (our DB) — never Sanity or hardcoded seed.
async function dbOnly(key) { const k = 'db:' + key; const hit = cache.get(k); if (hit && now() - hit.t < (isBrowser ? 60e3 : 0)) return hit.v; let v = null; try { v = await local(key) } catch {} ; cache.set(k, { v, t: now() }); return v }
export const getOffers = async () => (await dbOnly('offers')) || []
export const getBundles = () => load('bundles', Q.bundles, null, () => seed.bundles.filter((b) => b.active && live(b)))
export const getPosts = () => load('posts', Q.posts, null, () => seed.posts.map(({ body, ...p }) => p))
export const getPost = (slug) => load('post', Q.post, { slug }, () => seed.posts.find((p) => p.slug === slug) || null)
export const getPolicy = (slug) => load('policy', Q.policy, { slug }, () => seed.policies.find((p) => p.slug === slug) || null)
export const getAbout = () => load('about', Q.about, null, () => seed.about)
export const getSettings = () => dbOnly('settings')
export const contentSource = sanityEnabled ? 'sanity' : 'seed'
