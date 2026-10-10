// One-time copy of local data (server/db/*.json) into Supabase.
// Usage: put SUPABASE_URL and SUPABASE_SECRET_KEY in .env, then:  npm run migrate
// Safe to re-run: rows are upserted by (collection, id). Sessions, rate limits and the dev outbox are skipped.
import fs from 'node:fs'
import path from 'node:path'
if (fs.existsSync('.env')) for (const l of fs.readFileSync('.env', 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2] }
const URL_ = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''); const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_KEY
if (!URL_ || !KEY) { console.error('✗ Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env first'); process.exit(1) }
const DIR = 'server/db'; const SKIP = new Set(['sessions', 'admin_sessions', 'ratelimit', 'outbox'])
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && !SKIP.has(path.basename(f, '.json'))) : []
const now = new Date().toISOString(); let total = 0
for (const f of files) {
  const collection = path.basename(f, '.json'); const rows = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))
  if (!Array.isArray(rows) || !rows.length) continue
  const payload = rows.filter((r) => r && r.id).reverse().map((data, i) => ({ collection, id: String(data.id), data, deleted: false, updated_at: new Date(Date.parse(now) + i).toISOString() }))
  for (let i = 0; i < payload.length; i += 500) {
    // new sb_secret_ keys are not JWTs — Supabase rejects them from the Authorization header
    const auth = /^eyJ/.test(KEY) ? { Authorization: `Bearer ${KEY}` } : {}
    const r = await fetch(`${URL_}/rest/v1/docs?on_conflict=collection,id`, { method: 'POST', headers: { apikey: KEY, ...auth, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(payload.slice(i, i + 500)) })
    if (!r.ok) { console.error(`✗ ${collection}: ${r.status} ${await r.text()}`); process.exit(1) }
  }
  console.log(`✓ ${collection}: ${payload.length}`); total += payload.length
}
console.log(total ? `Done — ${total} rows copied.` : 'Nothing to copy (the site will seed products/settings on first request).')
