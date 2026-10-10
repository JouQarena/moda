// Delivery providers. Pick with env: EMAIL_PROVIDER = resend | console ; SMS_PROVIDER = twilio | webhook | console
import fs from 'node:fs'
import path from 'node:path'
import * as db from '../db.js'
const { DB_DIR } = db
const env = process.env
const OUTBOX = path.join(DB_DIR, 'outbox'); if (!db.remote) fs.mkdirSync(OUTBOX, { recursive: true })

export const email = {
  async send({ to, subject, html, id }) {
    if (env.EMAIL_PROVIDER === 'resend' && env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.MAIL_FROM || 'Moda Sweets <orders@modasweets.com>', to, subject, html }) })
      if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 200))
      return { provider: 'resend', ref: (await r.json()).id }
    }
    if (db.remote) db.upsert('outbox', { id, html, createdAt: new Date().toISOString() }); else fs.writeFileSync(path.join(OUTBOX, id + '.html'), html)          // no e-mail provider: preview in /#/admin → Outbox
    return { provider: 'console', ref: id }
  },
}

export const sms = {
  async send({ to, text }) {
    const intl = '+2' + to   // 01xxxxxxxxx → +201xxxxxxxxx
    if (env.SMS_PROVIDER === 'twilio') {
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ To: intl, From: env.TWILIO_FROM, Body: text }) })
      if (!r.ok) throw new Error('twilio ' + r.status); return { provider: 'twilio', ref: (await r.json()).sid }
    }
    if (env.SMS_PROVIDER === 'webhook') { // adapter for local gateways (Victory Link, SMS Misr, Cequens…)
      const r = await fetch(env.SMS_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(env.SMS_WEBHOOK_TOKEN ? { Authorization: `Bearer ${env.SMS_WEBHOOK_TOKEN}` } : {}) }, body: JSON.stringify({ to: intl, text, sender: env.SMS_SENDER || 'ModaSweets' }) })
      if (!r.ok) throw new Error('sms webhook ' + r.status); return { provider: 'webhook', ref: null }
    }
    console.log(`📱 [SMS → ${intl}] ${text}`); return { provider: 'console', ref: null }
  },
}
