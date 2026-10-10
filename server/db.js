// Collections store. Same tiny API everywhere: all / find / filter / upsert / remove / uid.
//  • Local dev (no SUPABASE_URL): JSON files in server/db/*.json — exactly as before.
//  • Production (SUPABASE_URL + SUPABASE_SECRET_KEY): Supabase Postgres table `docs` (collection, id, data jsonb).
//    Rows are kept in memory for fast synchronous reads; every request first pulls rows changed by other
//    serverless instances (ready() + sync()), and writes are pushed to Supabase before the response is sent (flush()).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const env = process.env
// Tolerate a copy-pasted Data API / project URL: "…supabase.co", "…supabase.co/", "…supabase.co/rest/v1/"
// all end up as "…supabase.co" — `rest()` appends /rest/v1/ itself, and doubling it returns PGRST125.
export const SUPABASE_URL = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1(\/.*)?$/, '')
const KEY = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_KEY || ''
export const remote = !!(SUPABASE_URL && KEY)
// Supabase's new keys (sb_secret_… / sb_publishable_…) are opaque tokens, NOT JWTs: the gateway rejects
// them from the Authorization header. Only the legacy `eyJ…` service_role JWT may be sent there.
// Both generations are accepted in the `apikey` header — the gateway mints an internal JWT for PostgREST.
export const isLegacyJwt = /^eyJ/.test(KEY)
export const sbHeaders = (extra = {}) => ({ apikey: KEY, ...(isLegacyJwt ? { Authorization: `Bearer ${KEY}` } : {}), ...extra })

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'db')
if (!remote) fs.mkdirSync(DIR, { recursive: true })
export const DB_DIR = DIR
export const uid = (p = '') => p + crypto.randomBytes(9).toString('base64url')
const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)))

// ───────── File mode ─────────
const file = (c) => path.join(DIR, c + '.json')
const readFile = (c) => { try { return JSON.parse(fs.readFileSync(file(c), 'utf8')) } catch { return [] } }
const writeFile = (c, rows) => fs.writeFileSync(file(c), JSON.stringify(rows, null, 2))

// ───────── Supabase mode ─────────
const mem = new Map()            // collection → rows[] (newest first)
const dirty = new Map()          // "c\u0000id" → { collection, id, data|null }
let loaded = null; let cursor = null
const rest = (q, init = {}) => fetch(`${SUPABASE_URL}/rest/v1/${q}`, { ...init, headers: sbHeaders({ 'Content-Type': 'application/json', ...(init.headers || {}) }) })
const rowsOf = (c) => { if (!mem.has(c)) mem.set(c, []); return mem.get(c) }
function apply(r) {
  const rows = rowsOf(r.collection); const i = rows.findIndex((x) => x.id === r.id)
  if (r.deleted) { if (i >= 0) rows.splice(i, 1); return }
  if (i >= 0) rows[i] = r.data; else rows.unshift(r.data)
}
async function pull(since) {
  let from = 0; const page = 1000; let n = 0
  for (;;) {
    const q = `docs?select=collection,id,data,deleted,updated_at${since ? `&updated_at=gt.${encodeURIComponent(since)}` : '&deleted=eq.false'}&order=updated_at.asc`
    const r = await rest(q, { headers: { Range: `${from}-${from + page - 1}` } })
    if (!r.ok) throw new Error('supabase pull ' + r.status + ' ' + (await r.text()).slice(0, 200))
    const rows = await r.json()
    for (const x of rows) { if (dirty.has(x.collection + '\u0000' + x.id)) continue; apply(x); n++; if (!cursor || x.updated_at > cursor) cursor = x.updated_at }
    if (rows.length < page) break; from += page
  }
  return n
}
/** Load everything once per instance (cold start). */
export function ready() { if (!remote) return Promise.resolve(); if (!loaded) loaded = pull(null).catch((e) => { loaded = null; throw e }); return loaded }
/** Pull rows other instances changed since our last look. Returns how many changed. */
export async function sync() {
  if (!remote) return 0
  await ready()
  // small overlap window guards against clock skew between instances
  const since = cursor ? new Date(new Date(cursor).getTime() - 5000).toISOString() : null
  return since ? pull(since) : 0
}
/** Push pending writes. Called after every request. */
export async function flush() {
  if (!remote || !dirty.size) return
  const batch = [...dirty.values()]; dirty.clear(); const now = new Date().toISOString()
  const payload = batch.map((b) => ({ collection: b.collection, id: b.id, data: b.data ?? {}, deleted: b.data == null, updated_at: now }))
  for (let i = 0; i < payload.length; i += 500) {
    const r = await rest('docs?on_conflict=collection,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(payload.slice(i, i + 500)) })
    if (!r.ok) { console.error('supabase flush failed', r.status, await r.text()); throw new Error('db_write_failed') }
  }
  if (!cursor || now > cursor) cursor = now
}
// Background work started during a request (e.g. notification e-mails) — awaited before the serverless function returns.
const jobs = new Set()
export const track = (p) => { const q = Promise.resolve(p).catch(() => {}).finally(() => jobs.delete(q)); jobs.add(q); return p }
export async function settle(ms = 8000) { if (!remote || !jobs.size) return; await Promise.race([Promise.allSettled([...jobs]), new Promise((r) => setTimeout(r, ms))]) }

// ───────── Public API (synchronous reads/writes in both modes) ─────────
export const all = (c) => (remote ? clone(rowsOf(c)) : readFile(c))
export const find = (c, pred) => { const f = typeof pred === 'function' ? pred : (r) => r.id === pred; if (!remote) return readFile(c).find(f); return clone(rowsOf(c).find(f)) }
export const filter = (c, pred) => (remote ? clone(rowsOf(c).filter(pred)) : readFile(c).filter(pred))
export const upsert = (c, row) => {
  if (!remote) { const rows = readFile(c); const i = rows.findIndex((r) => r.id === row.id); i >= 0 ? (rows[i] = row) : rows.unshift(row); writeFile(c, rows); return row }
  const data = clone(row); apply({ collection: c, id: row.id, data }); dirty.set(c + '\u0000' + row.id, { collection: c, id: row.id, data }); return row
}
export const remove = (c, pred) => {
  if (!remote) return writeFile(c, readFile(c).filter((r) => !pred(r)))
  for (const r of rowsOf(c).filter(pred)) { apply({ collection: c, id: r.id, deleted: true }); dirty.set(c + '\u0000' + r.id, { collection: c, id: r.id, data: null }) }
}
