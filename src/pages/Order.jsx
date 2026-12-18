import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, egp } from '../store'
import { api } from '../lib/api'
import { Img } from '../components/ui'
import { PRODUCTS, IMG } from '../data'
import { summary } from '../lib/giftbox'
import { orderWhatsAppUrl } from '../lib/orderMessage'

const STEPS = [['new', 'تم الاستلام', 'Received'], ['confirmed', 'تم التأكيد', 'Confirmed'], ['preparing', 'قيد التحضير', 'Preparing'], ['out_for_delivery', 'في الطريق', 'Out for delivery'], ['delivered', 'تم التوصيل', 'Delivered']]
export function Tracker({ o }) {
  const { t } = useStore(); const s = STEPS.findIndex(([k]) => k === o.status)
  return <div className="flex items-start mt-4">{STEPS.map(([k, a, e], i) => <div key={k} className="flex-1 flex flex-col items-center relative">{i > 0 && <span className={`absolute top-3 end-1/2 w-full h-0.5 ${i <= s ? 'bg-gold' : 'bg-choco/10'}`} />}<span className={`relative w-6 h-6 rounded-full grid place-items-center text-[10px] ${i <= s ? 'bg-choco text-gold' : 'bg-choco/10'}`}>{i <= s ? '✓' : ''}</span><span className="text-[10px] mt-1 text-center">{t(a, e)}</span></div>)}</div>
}
const TL = { new: ['استلمنا طلبك', 'Order received', '📝'], pending_payment: ['بانتظار تأكيد التحويل', 'Waiting for the transfer', '⏳'], confirmed: ['تم تأكيد الطلب', 'Order confirmed', '✓'], preparing: ['قيد التحضير يدوياً', 'Being handcrafted', '🍫'], out_for_delivery: ['في الطريق إليك', 'Out for delivery', '🚚'], delivered: ['تم التوصيل', 'Delivered', '🎁'], cancelled: ['تم الإلغاء', 'Cancelled', '✕'] }
export function Timeline({ o }) {
  const { t, lang } = useStore()
  const done = Object.fromEntries(o.timeline.map((e) => [e.status, e]))
  const steps = o.status === 'cancelled' ? [...o.timeline.map((e) => e.status)] : ['new', 'confirmed', 'preparing', 'out_for_delivery', 'delivered']
  const fmt = (d) => new Date(d).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })
  const cur = steps.indexOf(o.status)
  return (
    <ol className="relative mt-6 ms-3 border-s-2 border-choco/10 space-y-6">
      {steps.map((st, i) => { const e = done[st]; const reached = !!e; const now = i === cur; const [a, en, icon] = TL[st] || [st, st, '•']; return (
        <li key={st} className="ps-7 relative">
          <span className={`absolute -start-[17px] top-0 w-8 h-8 rounded-full grid place-items-center text-sm border-4 border-white ${st === 'cancelled' ? 'bg-red-100 text-red-700' : reached ? 'bg-choco text-gold' : 'bg-choco/10 text-ink/30'} ${now && st !== 'delivered' && st !== 'cancelled' ? 'ring-4 ring-gold/30' : ''}`}>{reached ? icon : i + 1}</span>
          <p className={`font-semibold ${reached ? 'text-choco' : 'text-ink/40'}`}>{t(a, en)}</p>
          {e ? <p className="text-xs text-ink/50">{fmt(e.at)}{e.note && ` · ${e.note}`}</p> : <p className="text-xs text-ink/30">{t('لم يتم بعد', 'Pending')}</p>}
        </li>) })}
    </ol>
  )
}
const PAY_LABEL = { paid: ['مدفوع ✓', 'Paid ✓', 'bg-green-50 text-green-800'], cod_due: ['الدفع عند الاستلام', 'Cash on delivery', 'bg-caramel/20 text-choco'], pending: ['بانتظار تأكيد التحويل', 'Waiting for the transfer', 'bg-yellow-50 text-yellow-800'], failed: ['التحويل لم يُؤكد', 'Transfer not confirmed', 'bg-red-50 text-red-800'] }
export const itemName = (i, t) => i.id === 'bundle' ? (i.title ? t(i.title) : i.nameEn || i.bundle) : i.id === 'custom-box' ? t(`علبة مخصصة ${i.custom?.size} قطعة`, `Custom box ${i.custom?.size} pcs`) + (i.custom?.name ? ` – ${i.custom.name}` : '') : t(PRODUCTS.find((p) => p.id === i.id)?.name)
export const itemImg = (i) => i.img || PRODUCTS.find((p) => p.id === i.id)?.img || IMG.box

export function OrderDone() {
  const { id } = useParams(); const { t, lang, orderKey } = useStore(); const [sp] = useSearchParams()
  const key = sp.get('key') || orderKey(id) || ''; const qs = key ? `?key=${encodeURIComponent(key)}` : ''
  const [o, setO] = useState(null); const [err, setErr] = useState(false)
  useEffect(() => {
    api(`/orders/${id}${qs}`).then(({ order }) => setO(order)).catch(() => setErr(true))
  }, [id])
  if (err) return <div className="container-x py-32 text-center"><p className="font-serif text-3xl text-choco">{t('الطلب غير موجود', 'Order not found')}</p><Link to="/track" className="btn-primary mt-6">{t('تتبع طلب', 'Track an order')}</Link></div>
  if (!o) return <div className="container-x py-32 text-center text-ink/50">{t('جارٍ التحميل…', 'Loading…')}</div>
  if (o.redacted) return <section className="container-x py-14 max-w-xl"><h1 className="h-title text-center">#{o.id}</h1><div className="card p-6 mt-6"><Timeline o={o} /></div><p className="text-center text-sm text-ink/50 mt-6">{t('لعرض تفاصيل الطلب سجّل الدخول أو افتح الرابط من رسالة التأكيد.', 'Sign in or use the link from your confirmation message to see full details.')}</p></section>
  const ps = o.payment.status; const ok = ps === 'paid' || ps === 'cod_due'; const [la, le, cls] = PAY_LABEL[ps] || PAY_LABEL.pending
  const wa = orderWhatsAppUrl(o, t)
  return (
    <section className="container-x py-14 max-w-3xl">
      <div className="text-center">
        <div className={`w-20 h-20 mx-auto rounded-full text-4xl grid place-items-center animate-fadeUp ${ok ? 'bg-choco text-gold' : ps === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-700'}`}>{ok ? '✓' : ps === 'pending' ? '⏳' : '!'}</div>
        <h1 className="h-title mt-6">{ok ? t('شكراً لطلبك!', 'Thank you for your order!') : ps === 'pending' ? t('طلبك محفوظ، بانتظار تأكيد التحويل', 'Order saved, waiting for the transfer to be confirmed') : t('التحويل لم يُؤكد', 'The transfer was not confirmed')}</h1>
        <p className="text-ink/60 mt-3">{t('رقم الطلب', 'Order number')}: <b className="text-choco" dir="ltr">#{o.id}</b></p>
        {ok && <p className="text-sm text-ink/60 mt-2">📧 {t('أرسلنا تأكيداً إلى', 'Confirmation sent to')} <span dir="ltr">{o.customer.phone}</span>{o.customer.email && ` · ${o.customer.email}`}</p>}
      </div>
      <div className="card p-6 mt-8 text-center space-y-3">
        <p className="text-choco font-semibold">{t('أكمل طلبك على واتساب', 'Finish the order on WhatsApp')}</p>
        <p className="text-sm text-ink/70">{o.payment.method === 'instapay'
          ? t('ابعت رسالة الطلب وصورة إيصال التحويل على واتساب المحل، وهنأكد الطلب فور مراجعة التحويل.', 'Send the order message and your transfer receipt to the shop on WhatsApp, and we will confirm it once we check the transfer.')
          : t('ابعت رسالة الطلب على واتساب المحل عشان نتأكد من العنوان ونحدد ميعاد التوصيل.', 'Send the order message to the shop on WhatsApp so we can confirm the address and the delivery time.')}</p>
        {wa ? <a href={wa} target="_blank" rel="noreferrer" className="btn-primary inline-flex">{t('إرسال الطلب على واتساب', 'Send the order on WhatsApp')}</a>
          : <p className="text-xs text-ink/50">{t('رقم واتساب المحل غير مضبوط في الإعدادات.', 'The shop WhatsApp number is not set in the settings.')}</p>}
      </div>
      <div className="card p-6 mt-8">
        <div className="flex flex-wrap justify-between gap-2 items-center"><span className={`text-xs px-3 py-1 rounded-full ${cls}`}>{t(la, le)}</span><span className="text-xs text-ink/50">{new Date(o.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}</span></div>
        {ok && <Timeline o={o} />}
        <div className="divide-y divide-choco/10 mt-6">{o.totals.lines.map((l, i) => <div key={i} className="flex gap-3 items-center py-3"><Img src={itemImg(l)} alt="" className="w-12 h-12 rounded-lg" /><span className="flex-1 text-sm">{l.qty}× {itemName(l, t)}{l.custom?.slots && <span className="block text-[11px] text-ink/50">{summary(l.custom.slots, lang)}{l.custom.message && ` · 💌 “${l.custom.message}”`}</span>}</span><span className="text-sm">{egp(l.unit * l.qty, lang)}</span></div>)}</div>
        <div className="text-sm space-y-2 border-t border-choco/10 pt-4">
          <div className="flex justify-between"><span>{t('المجموع الفرعي', 'Subtotal')}</span><span>{egp(o.totals.subtotal, lang)}</span></div>
          {o.totals.offerDiscount > 0 && <div className="flex justify-between text-green-700"><span>{t('خصم العروض', 'Offer discount')}</span><span>−{egp(o.totals.offerDiscount, lang)}</span></div>}
          {o.totals.discount > 0 && <div className="flex justify-between text-green-700"><span>{t('خصم', 'Discount')} ({o.totals.coupon})</span><span>−{egp(o.totals.discount, lang)}</span></div>}
          <div className="flex justify-between"><span>{t('التوصيل', 'Delivery')} · {t(o.totals.area)}</span><span>{o.totals.shipping ? egp(o.totals.shipping, lang) : t('مجاني', 'Free')}</span></div>
          <div className="flex justify-between font-semibold text-lg text-choco"><span>{t('الإجمالي', 'Total')}</span><span>{egp(o.totals.total, lang)}</span></div>
          {o.couponIgnored && <p className="text-xs text-red-700">{t('لم يُطبق الكوبون لأنه غير صالح لهذا الطلب.', 'Coupon was not applied — not valid for this order.')}</p>}
        </div>
        <div className="grid sm:grid-cols-2 gap-4 mt-6 text-sm bg-cream rounded-2xl p-4">
          <div><p className="text-xs text-ink/50">{t('التوصيل إلى', 'Deliver to')}</p><p className="text-choco">{o.customer.name}<br />{o.address.street}، {t(o.totals.area)}، {t('القاهرة', 'Cairo')}</p></div>
          <div><p className="text-xs text-ink/50">{t('الدفع', 'Payment')}</p><p className="text-choco">{{ cod: t('عند الاستلام', 'Cash on delivery'), instapay: t('تحويل إنستاباي', 'InstaPay transfer') }[o.payment.method] || o.payment.method}</p></div>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 justify-center mt-8"><Link to="/shop" className="btn-primary">{t('متابعة التسوق', 'Continue shopping')}</Link><Link to={o.userId ? `/account/orders` : `/track?id=${o.id}`} className="btn-outline">{t('تتبع الطلب', 'Track order')}</Link></div>
    </section>
  )
}

export function Track() {
  const { t } = useStore(); const [sp] = useSearchParams(); const [q, setQ] = useState(sp.get('id') || ''); const [o, setO] = useState(undefined)
  const { orderKey } = useStore()
  const go = (raw) => { const id = raw.trim().replace('#', '').toUpperCase(); const k = orderKey(id); return api(`/orders/${id}${k ? `?key=${k}` : ''}`).then((r) => setO(r.order)).catch(() => setO(null)) }
  useEffect(() => { if (sp.get('id')) go(sp.get('id')) }, [])
  return (<section className="container-x py-16 max-w-xl"><h1 className="h-title text-center mb-8">{t('تتبع طلبك', 'Track your order')}</h1>
    <form onSubmit={(e) => { e.preventDefault(); go(q) }} className="flex gap-2"><input required className="input" dir="ltr" aria-label={t('رقم الطلب', 'Order number')} placeholder="MS-12345678" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn-primary">{t('تتبع', 'Track')}</button></form>
    {o === null && <p className="text-center text-ink/50 mt-6">{t('لم يتم العثور على الطلب', 'Order not found')}</p>}
    {o && <div className="card p-6 mt-6"><div className="flex justify-between"><b className="text-choco">#{o.id}</b><Link to={`/order/${o.id}`} className="text-xs text-gold underline">{t('التفاصيل', 'Details')}</Link></div><Timeline o={o} /></div>}</section>)
}
