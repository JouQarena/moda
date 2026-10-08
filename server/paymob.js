// Paymob Accept integration (legacy "Accept" API: auth → order → payment key → iframe / wallet).
// Docs: https://developers.paymob.com/egypt
import crypto from 'node:crypto'

const BASE = 'https://accept.paymob.com/api'
const env = process.env
export const PAYMOB_MODE = env.PAYMOB_API_KEY ? 'live' : 'mock'   // 'live' also covers Paymob TEST credentials

async function post(path, body) {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Paymob ${path} ${r.status}: ${JSON.stringify(j).slice(0, 300)}`)
  return j
}

/** Returns { redirectUrl, paymobOrderId } */
export async function createPayment(order, method /* 'card' | 'wallet' */) {
  if (PAYMOB_MODE === 'mock') return { redirectUrl: `/#/pay/mock/${order.id}?method=${method}`, paymobOrderId: 'mock_' + order.id }

  const { token } = await post('/auth/tokens', { api_key: env.PAYMOB_API_KEY })
  const amount_cents = Math.round(order.totals.total * 100)
  const pOrder = await post('/ecommerce/orders', {
    auth_token: token, delivery_needed: false, amount_cents, currency: 'EGP', merchant_order_id: order.id,
    items: order.totals.lines.map((l) => ({ name: l.nameEn || l.id, amount_cents: l.unit * 100, quantity: l.qty })),
  })
  const [first, ...rest] = (order.customer.name || 'Guest').split(' ')
  const integration_id = Number(method === 'wallet' ? env.PAYMOB_WALLET_INTEGRATION_ID : env.PAYMOB_CARD_INTEGRATION_ID)
  const { token: payment_token } = await post('/acceptance/payment_keys', {
    auth_token: token, amount_cents, expiration: 3600, order_id: pOrder.id, currency: 'EGP', integration_id, lock_order_when_paid: true,
    billing_data: {
      first_name: first, last_name: rest.join(' ') || 'NA', email: order.customer.email || 'na@modasweets.com', phone_number: order.customer.phone,
      street: order.address.street || 'NA', building: 'NA', floor: 'NA', apartment: 'NA', city: 'Cairo', state: order.address.areaId, country: 'EG', postal_code: 'NA', shipping_method: 'NA',
    },
  })
  if (method === 'wallet') {
    const w = await post('/acceptance/payments/pay', { source: { identifier: order.customer.walletPhone || order.customer.phone, subtype: 'WALLET' }, payment_token })
    return { redirectUrl: w.redirect_url || w.iframe_redirection_url, paymobOrderId: pOrder.id }
  }
  return { redirectUrl: `${BASE}/acceptance/iframes/${env.PAYMOB_IFRAME_ID}?payment_token=${payment_token}`, paymobOrderId: pOrder.id }
}

// HMAC verification — field order mandated by Paymob for TRANSACTION callbacks.
const FIELDS = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id', 'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending', 'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success']
const pick = (o, path) => path.split('.').reduce((v, k) => v?.[k], o)

/** obj = webhook body.obj (nested) OR flat query params from the redirect callback */
export function verifyHmac(obj, hmac, flat = false) {
  if (!env.PAYMOB_HMAC_SECRET) return PAYMOB_MODE === 'mock'
  const str = FIELDS.map((f) => { const v = flat ? obj[f] : pick(obj, f); return v === undefined || v === null ? '' : String(v) }).join('')
  const calc = crypto.createHmac('sha512', env.PAYMOB_HMAC_SECRET).update(str).digest('hex')
  return hmac && crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(String(hmac).padEnd(calc.length).slice(0, calc.length)))
}
