// Notification service: renders templates, respects user preferences, sends via providers with retry, logs every attempt.
import * as db from '../db.js'
import { templates } from './templates.js'
import { email, sms } from './providers.js'

async function attempt(fn, tries = 3) { let e; for (let i = 0; i < tries; i++) { try { return await fn() } catch (x) { e = x; await new Promise((r) => setTimeout(r, 400 * 2 ** i)) } } throw e }

async function deliver(channel, to, payload, meta) {
  const rec = { id: db.uid('n_'), channel, to, event: meta.event, orderId: meta.orderId || null, userId: meta.userId || null, subject: payload.subject || null, text: payload.text || null, createdAt: new Date().toISOString(), status: 'sending' }
  db.upsert('notifications', rec)
  try { const r = await attempt(() => channel === 'email' ? email.send({ to, subject: payload.subject, html: payload.html, id: rec.id }) : sms.send({ to, text: payload.text })); db.upsert('notifications', { ...rec, status: 'sent', ...r }) }
  catch (e) { console.error(`notify ${channel} failed`, e.message); db.upsert('notifications', { ...rec, status: 'failed', error: e.message }) }
}

/**
 * notify('order_confirmed', order) | notify('order_status', { order, status }) | notify('otp', { phone, code }) | notify('welcome', { user })
 */
export async function notify(event, data) {
  if (event === 'order_confirmed' || event === 'payment_failed') data = { order: data }
  const tpl = templates[event]; if (!tpl) return
  const out = tpl(data)
  if (event === 'otp') return deliver('sms', data.phone, { text: out.sms }, { event })          // OTP is awaited & always sent
  if (out.staff) return deliver('email', process.env.STAFF_EMAIL || 'hello@modasweets.com', out, { event })
  const order = data.order; const user = data.user || (order?.userId && db.find('users', order.userId))
  const prefs = user?.prefs || { email: true, sms: order?.customer.notifySms !== false }
  const emailTo = order?.customer.email || user?.email; const phone = order?.customer.phone || user?.phone
  const meta = { event, orderId: order?.id, userId: user?.id }
  const jobs = []
  if (out.html && emailTo && (prefs.email || event !== 'order_status')) jobs.push(deliver('email', emailTo, out, meta))       // transactional confirmations always emailed
  // SMS disabled (costs money). Customers follow orders on the tracking page / WhatsApp.
  if (false && out.sms && phone && (prefs.sms && order?.customer.notifySms !== false)) jobs.push(deliver('sms', phone, { text: out.sms }, meta))
  db.track(Promise.allSettled(jobs))   // never blocks the API logic; on serverless it is awaited before the function exits
}
