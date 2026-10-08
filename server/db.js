// Tiny JSON-file collections (dev/prototype). Swap for Postgres/Prisma — same function names.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'db')
fs.mkdirSync(DIR, { recursive: true })
const file = (c) => path.join(DIR, c + '.json')
export const all = (c) => { try { return JSON.parse(fs.readFileSync(file(c), 'utf8')) } catch { return [] } }
const write = (c, rows) => fs.writeFileSync(file(c), JSON.stringify(rows, null, 2))
export const find = (c, pred) => all(c).find(typeof pred === 'function' ? pred : (r) => r.id === pred)
export const filter = (c, pred) => all(c).filter(pred)
export const upsert = (c, row) => { const rows = all(c); const i = rows.findIndex((r) => r.id === row.id); i >= 0 ? (rows[i] = row) : rows.unshift(row); write(c, rows); return row }
export const remove = (c, pred) => write(c, all(c).filter((r) => !pred(r)))
export const uid = (p = '') => p + crypto.randomBytes(9).toString('base64url')
export const DB_DIR = DIR
