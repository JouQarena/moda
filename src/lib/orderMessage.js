// The order summary the customer sends to the shop on WhatsApp.
// No online payment: the site records the order, then this message (with the InstaPay receipt
// attached in the same chat) is how the shop receives it.
import { SITE } from './site'
import { areaById } from './pricing'
import { PRODUCTS } from '../data'

const egp = (n) => `${Number(n || 0).toLocaleString('en-US')} EGP`

export function orderLineName(l, t) {
  const T = (ar, en) => (typeof t === 'function' ? t(ar, en) : en)
  if (l.id === 'custom-box') return `${T(`علبة مخصصة ${l.custom?.size} قطعة`, `Custom box ${l.custom?.size} pcs`)}${l.custom?.name ? ` (${l.custom.name})` : ''}`
  const p = l.id === 'bundle' ? null : PRODUCTS.find((x) => x.id === l.id)
  return (p ? T(p.name) : '') || l.nameEn || l.bundle || l.id
}

export function orderMessage(o, t) {
  if (!o) return ''
  const L = (ar, en) => (typeof t === 'function' ? t(ar, en) : ar)
  const area = areaById(o.address?.areaId)
  const pay = o.payment?.method === 'instapay'
    ? L('الدفع: تحويل إنستاباي، وصورة الإيصال في نفس المحادثة', 'Payment: InstaPay transfer, receipt in this chat')
    : L('الدفع: عند الاستلام', 'Payment: cash on delivery')
  const lines = [
    L('طلب جديد من الموقع', 'New order from the site'),
    `${L('رقم الطلب', 'Order number')}: #${o.id}`,
    `${L('الاسم', 'Name')}: ${o.customer?.name || ''}`,
    `${L('الموبايل', 'Phone')}: ${o.customer?.phone || ''}`,
    `${L('العنوان', 'Address')}: ${o.address?.street || ''}, ${(area ? L(area.ar, area.en) : o.address?.areaName) || ''}, ${L('القاهرة', 'Cairo')}`,
    o.deliveryDate ? `${L('موعد التوصيل', 'Delivery date')}: ${o.deliveryDate}` : '',
    o.giftNote ? `${L('رسالة الهدية', 'Gift note')}: ${o.giftNote}` : '',
    '',
    ...(o.totals?.lines || []).map((l) => `${l.qty}x ${orderLineName(l, t)}: ${egp(l.unit * l.qty)}`),
    '',
    `${L('الإجمالي', 'Total')}: ${egp(o.totals?.total)}`,
    pay,
  ]
  return lines.join('\n')
}

/** wa.me link for the shop number from /admin settings, or null when it is not set. */
export function orderWhatsAppUrl(o, t) {
  const text = orderMessage(o, t)
  if (!text || !SITE.whatsapp) return null
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`
}
