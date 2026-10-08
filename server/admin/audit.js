import * as db from '../db.js'
import { clientIp } from '../http.js'
// Records who changed what. `diff` keeps only changed keys to keep the log readable.
export function audit(req, admin, action, target, before, after) {
  let diff = null
  if (before || after) { diff = {}; for (const k of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) { if (['updatedAt', 'passwordHash'].includes(k)) continue; if (JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k])) diff[k] = { from: before?.[k] ?? null, to: after?.[k] ?? null } } }
  db.upsert('audit', { id: db.uid('au_'), at: new Date().toISOString(), adminId: admin?.id, email: admin?.email, role: admin?.role, action, target, diff, ip: clientIp(req) })
}
