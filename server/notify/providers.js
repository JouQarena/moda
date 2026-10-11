// Email delivery. The shop never sends SMS (it costs money). EMAIL_PROVIDER = brevo | console.
import fs from 'node:fs'
import path from 'node:path'
import * as db from '../db.js'
const { DB_DIR } = db
const env = process.env
const OUTBOX = path.join(DB_DIR, 'outbox'); if (!db.remote) fs.mkdirSync(OUTBOX, { recursive: true })

/** "Moda Sweets <me@gmail.com>" → { name, email }. Falls back to MAIL_FROM being just an address. */
export function parseFrom(v) {
  const s = String(v || '').trim()
  const m = s.match(/^\s*(.*?)\s*<([^>]+)>\s*$/)
  const email_ = (m ? m[2] : s).trim()
  const name = (m ? m[1] : '').trim()
  return { name: name || 'Moda Sweets', email: email_ }
}

export const email = {
  async send({ to, subject, html, id }) {
    // Brevo — 300 emails/day free, no domain needed (you confirm your own Gmail as the sender).
    if (env.EMAIL_PROVIDER === 'brevo' && env.BREVO_API_KEY) {
      const from = parseFrom(env.MAIL_FROM || 'Moda Sweets <hello@modasweets.com>')
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { name: from.name, email: from.email }, to: [{ email: to }], subject, htmlContent: html }),
      })
      if (!r.ok) throw new Error('brevo ' + r.status + ' ' + (await r.text()).slice(0, 200))
      const j = await r.json().catch(() => ({}))
      return { provider: 'brevo', ref: j.messageId || null }
    }
    if (db.remote) db.upsert('outbox', { id, html, createdAt: new Date().toISOString() }); else fs.writeFileSync(path.join(OUTBOX, id + '.html'), html)          // no e-mail provider: preview in /#/admin → Outbox
    return { provider: 'console', ref: id }
  },
}
