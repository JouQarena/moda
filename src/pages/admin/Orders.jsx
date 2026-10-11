import { useState, useMemo, useEffect } from 'react'
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useStore } from '../../store'
import { fillingById } from '../../lib/giftbox'
import Logo from '../../components/Logo'
import { useLoad, aapi, useAdmin, Card, PageTitle, Spinner, Status, money, dt, STATUS, NEXT, Btn, Input, Select, Textarea, Table, Td, Empty, errText, Drawer } from './kit'

const PAY = { cod: ['عند الاستلام', 'COD'], instapay: ['تحويل إنستاباي', 'InstaPay transfer'], card: ['بطاقة', 'Card'], wallet: ['محفظة', 'Wallet'] }
const PAYST = { paid: ['مدفوع', 'Paid', 'text-green-700'], cod_due: ['مستحق عند الاستلام', 'Due on delivery', 'text-caramel'], pending: ['بانتظار', 'Pending', 'text-yellow-700'], failed: ['فشل', 'Failed', 'text-red-700'], error: ['خطأ', 'Error', 'text-red-700'] }
const RIB = { gold: ['ذهبي', 'Gold'], burgundy: ['عنابي', 'Burgundy'], ivory: ['عاجي', 'Ivory'], choco: ['شوكولاتة', 'Chocolate'] }

export function Orders() {
  const { t, lang } = useStore(); const [sp, setSp] = useSearchParams(); const nav = useNavigate()
  const qs = sp.toString(); const { data, reload } = useLoad('/orders?' + qs)
  const meta = useLoad('/meta').data
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  const [q, setQ] = useState(sp.get('q') || ''); useEffect(() => { const h = setTimeout(() => q !== (sp.get('q') || '') && set('q', q), 350); return () => clearTimeout(h) }, [q])
  useEffect(() => { const h = setInterval(reload, 30000); return () => clearInterval(h) }, [reload]) // live-ish refresh
  const csv = '/api/admin/orders.csv?' + new URLSearchParams([...sp].filter(([k]) => k !== 'page')).toString()
  const status = sp.get('status') || ''
  return <>
    <PageTitle title={t('الطلبات', 'Orders')} sub={data && t(`${data.total} طلب`, `${data.total} orders`)} actions={<a href={csv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border border-choco/15 text-choco hover:border-gold bg-white">⬇ CSV</a>} />
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">{[['', 'الكل', 'All'], ...Object.entries(STATUS).map(([k, [a, e]]) => [k, a, e])].map(([k, a, e]) => <button key={k} onClick={() => set('status', k)} className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs border transition ${status === k ? 'bg-choco text-cream border-choco' : 'bg-white border-choco/10 hover:border-gold'}`}>{t(a, e)}{k && data?.counts && <span className={`ms-1.5 ${status === k ? 'text-gold' : 'text-ink/40'}`}>{data.counts[k]}</span>}</button>)}</div>
    <Card className="p-3 my-3 grid grid-cols-2 md:grid-cols-5 gap-2">
      <Input className="col-span-2" placeholder={t('بحث: رقم الطلب، الاسم، الهاتف…', 'Search: order #, name, phone…')} value={q} onChange={(e) => setQ(e.target.value)} />
      <Input type="date" aria-label={t('من', 'From')} value={sp.get('from') || ''} onChange={(e) => set('from', e.target.value)} />
      <Input type="date" aria-label={t('إلى', 'To')} value={sp.get('to') || ''} onChange={(e) => set('to', e.target.value)} />
      <div className="col-span-2 md:col-span-1 grid grid-cols-2 gap-2"><Select value={sp.get('area') || ''} onChange={(e) => set('area', e.target.value)}><option value="">{t('كل المناطق', 'All areas')}</option>{meta?.areas.map((a) => <option key={a.id} value={a.id}>{t(a)}</option>)}</Select>
        <Select value={sp.get('pay') || ''} onChange={(e) => set('pay', e.target.value)}><option value="">{t('الدفع', 'Payment')}</option>{Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{t(...v)}</option>)}</Select></div>
    </Card>
    <Card>{!data ? <Spinner /> : !data.orders.length ? <Empty>{t('لا توجد طلبات مطابقة', 'No matching orders')}</Empty> : <>
      <div className="hidden md:block"><Table head={[t('الطلب', 'Order'), t('التاريخ', 'Date'), t('العميل', 'Customer'), t('المنطقة', 'Area'), t('الإجمالي', 'Total'), t('الدفع', 'Payment'), t('الحالة', 'Status')]}>
        {data.orders.map((o) => <tr key={o.id} onClick={() => nav(`/admin/orders/${o.id}`)} className="hover:bg-cream/60 cursor-pointer"><Td><b className="font-mono text-xs text-choco" dir="ltr">#{o.id}</b>{o.gift && <span className="ms-1" title={t('علبة هدية مخصصة', 'Custom gift box')}>🎁</span>}</Td><Td className="text-xs text-ink/60 whitespace-nowrap">{dt(o.createdAt, lang)}</Td><Td><p>{o.customer.name}</p><p className="text-xs text-ink/40" dir="ltr">{o.customer.phone}</p></Td><Td className="text-xs">{o.area}</Td><Td className="whitespace-nowrap font-medium">{money(o.total, lang)}<p className="text-[11px] text-ink/40">{o.items} {t('قطعة', 'items')}</p></Td><Td className="text-xs"><p>{t(...PAY[o.payment.method])}</p><p className={PAYST[o.payment.status]?.[2]}>{t(...(PAYST[o.payment.status] || [o.payment.status, o.payment.status]).slice(0, 2))}</p></Td><Td><Status s={o.status} /></Td></tr>)}
      </Table></div>
      <ul className="md:hidden divide-y divide-choco/5">{data.orders.map((o) => <li key={o.id}><Link to={`/admin/orders/${o.id}`} className="block p-4"><div className="flex justify-between"><b className="font-mono text-xs text-choco" dir="ltr">#{o.id} {o.gift && '🎁'}</b><Status s={o.status} /></div><div className="flex justify-between mt-2 text-sm"><span>{o.customer.name} · <span className="text-ink/50">{o.area}</span></span><b>{money(o.total, lang)}</b></div><p className="text-[11px] text-ink/40 mt-1">{dt(o.createdAt, lang)} · {t(...PAY[o.payment.method])}</p></Link></li>)}</ul>
      {data.pages > 1 && <div className="flex justify-center gap-2 p-4 border-t border-choco/5">{Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => <button key={p} onClick={() => set('page', String(p))} className={`w-8 h-8 rounded-lg text-sm ${p === data.page ? 'bg-choco text-cream' : 'hover:bg-cream'}`}>{p}</button>)}</div>}
    </>}</Card>
  </>
}

const lineName = (l, t) => l.id === 'custom-box' ? t(`علبة هدية مخصصة · ${l.custom?.size} قطعة`, `Custom gift box · ${l.custom?.size} pcs`) : l.id === 'bundle' ? (l.nameEn || l.bundle) : (l.nameEn || l.id) + (l.filling ? ` — ${fillingById(l.filling)?.en || l.filling}` : '')
function GiftDetails({ c, t, compact }) {
  const counts = (c.slots || []).reduce((m, id) => (id && (m[id] = (m[id] || 0) + 1), m), {})
  return <div className={`mt-2 rounded-xl border border-gold/40 bg-cream/60 ${compact ? 'p-2 text-[11px]' : 'p-3 text-xs'} space-y-1`}>
    <p><b>{t('القطع', 'Pieces')}:</b> {Object.entries(counts).map(([id, n]) => `${n}× ${fillingById(id)?.ar || id} (${fillingById(id)?.en || ''})`).join(' · ')}</p>
    <p><b>{t('الترتيب', 'Layout')}:</b> <span dir="ltr" className="font-mono">{(c.slots || []).map((s, i) => `${i + 1}:${s || '—'}`).join('  ')}</span></p>
    {c.name && <p><b>{t('الاسم على العلبة', 'Name on box')}:</b> <span className="font-serif text-sm text-choco">“{c.name}”</span></p>}
    {c.message && <p><b>{t('رسالة الكارت', 'Card message')}:</b> <span className="italic">“{c.message}”</span></p>}
    {c.ribbon && <p><b>{t('الشريط', 'Ribbon')}:</b> {t(...(RIB[c.ribbon] || [c.ribbon, c.ribbon]))}</p>}
  </div>
}

function Slip({ o, t, lang }) {
  return <div id="slip" className="hidden print:block text-[12px] text-black bg-white p-6" dir="rtl">
    <div className="flex justify-between items-start border-b-2 border-black pb-3"><div><div className="bg-[#3E2723] inline-block p-2 rounded"><Logo height={40} link={false} /></div><p className="font-bold mt-1">Moda Sweets · مودا شوكليت</p></div><div className="text-left" dir="ltr"><p className="text-xl font-bold">#{o.id}</p><p>{dt(o.createdAt, 'en')}</p><p>{o.payment.method.toUpperCase()} · {o.payment.status === 'paid' ? 'PAID' : `COLLECT ${o.totals.total} EGP`}</p></div></div>
    <div className="grid grid-cols-2 gap-4 my-3"><div><p className="font-bold">العميل / Customer</p><p>{o.customer.name}</p><p dir="ltr" className="text-right">{o.customer.phone}</p></div><div><p className="font-bold">العنوان / Address</p><p>{o.address.street}{o.address.landmark && ` — ${o.address.landmark}`}</p><p>{o.address.areaName}، القاهرة</p>{o.address.notes && <p>ملاحظات: {o.address.notes}</p>}{o.deliveryDate && <p>موعد التوصيل: {o.deliveryDate}</p>}</div></div>
    <table className="w-full border-collapse"><thead><tr className="border-b border-black"><th className="text-right py-1">☐</th><th className="text-right">المنتج / Item</th><th>الكمية</th><th className="text-left">EGP</th></tr></thead><tbody>
      {o.totals.lines.map((l, i) => <tr key={i} className="border-b border-gray-300 align-top"><td className="py-1">☐</td><td className="py-1">{lineName(l, t)}{l.custom && <GiftDetails c={l.custom} t={(a, e) => `${a} / ${e}`} compact />}</td><td className="text-center font-bold">{l.qty}</td><td className="text-left">{l.unit * l.qty}</td></tr>)}
    </tbody></table>
    <div className="mt-2 text-left" dir="ltr"><p>Subtotal {o.totals.subtotal}{o.totals.offerDiscount ? ` · Offers −${o.totals.offerDiscount}` : ''}{o.totals.discount ? ` · Discount −${o.totals.discount} (${o.totals.coupon})` : ''} · Delivery {o.totals.shipping}</p><p className="text-lg font-bold">TOTAL {o.totals.total} EGP</p></div>
    {o.giftNote && <p className="mt-2 border border-black p-2">🎁 رسالة هدية: {o.giftNote}</p>}
    <p className="mt-4 border-t border-dashed border-black pt-2 text-center">❄️ يُشحن في صندوق ثلج عازل · Ship in insulated ice box — keep away from heat</p>
  </div>
}

export function OrderDetail() {
  const { id } = useParams(); const { t, lang } = useStore(); const { isAdmin } = useAdmin()
  const { data, reload, setData } = useLoad('/orders/' + encodeURIComponent(id))
  const [st, setSt] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null); const [staff, setStaff] = useState(''); const [preview, setPreview] = useState(null); const [payRef, setPayRef] = useState('')
  if (!data) return <Spinner />
  const o = data.order; const final = ['delivered', 'cancelled'].includes(o.status); const locked = final && !isAdmin
  const change = async (status) => {
    if (status === 'cancelled' && !window.confirm(t('إلغاء الطلب؟ سيتم إرجاع المخزون وإخطار العميل.', 'Cancel this order? Stock will be released and the customer notified.'))) return
    setBusy(true); setErr(null); try { await aapi(`/orders/${o.id}/status`, { method: 'POST', body: { status, note } }); setNote(''); setSt(''); await reload() } catch (e) { setErr(errText(e, t)) } finally { setBusy(false) } }
  // Manual transfer (InstaPay): verify the uploaded receipt, then confirm or reject the payment.
  const pay = async (status) => {
    if (status === 'failed' && !window.confirm(t('رفض التحويل؟ سيبقى الطلب بانتظار الدفع وسيُخطر العميل.', 'Reject the transfer? The order stays awaiting payment and the customer is notified.'))) return
    setBusy(true); setErr(null)
    try { const r = await aapi(`/orders/${o.id}/payment`, { method: 'POST', body: { status, ref: payRef || o.payment.ref || '', note } }); setData({ ...data, order: r.order }); setNote('') }
    catch (e) { setErr(errText(e, t)) } finally { setBusy(false) }
  }
  const addNote = async () => { if (!staff.trim()) return; const r = await aapi(`/orders/${o.id}/note`, { method: 'POST', body: { text: staff } }); setData({ ...data, order: r.order }); setStaff('') }
  const next = NEXT[o.status]
  return <>
    <div className="print:hidden">
      <Link to="/admin/orders" className="text-sm text-ink/50 hover:text-gold">← {t('الطلبات', 'Orders')}</Link>
      <PageTitle title={<span dir="ltr">#{o.id}</span>} sub={dt(o.createdAt, lang, { dateStyle: 'full', timeStyle: 'short' })} actions={<><Status s={o.status} /><Btn kind="ghost" onClick={() => window.print()}>🖨 {t('طباعة إيصال التحضير', 'Print slip')}</Btn></>} />
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5"><h2 className="font-serif text-lg text-choco mb-3">{t('المنتجات', 'Items')}</h2>
            <ul className="divide-y divide-choco/5">{o.totals.lines.map((l, i) => <li key={i} className="py-3 text-sm"><div className="flex justify-between gap-3"><span><b className="text-choco">{l.qty}×</b> {lineName(l, t)}</span><span className="whitespace-nowrap">{money(l.unit * l.qty, lang)}</span></div>{l.custom && <GiftDetails c={l.custom} t={t} />}</li>)}</ul>
            <div className="border-t border-choco/10 mt-2 pt-3 text-sm space-y-1"><div className="flex justify-between"><span>{t('المجموع الفرعي', 'Subtotal')}</span><span>{money(o.totals.subtotal, lang)}</span></div>{o.totals.offerDiscount > 0 && <div className="flex justify-between text-green-700"><span>{t('خصم العروض', 'Offer discount')}{o.totals.offers?.length ? ` (${o.totals.offers.map((x) => t(x.title)).join('، ')})` : ''}</span><span>−{money(o.totals.offerDiscount, lang)}</span></div>}{o.totals.discount > 0 && <div className="flex justify-between text-green-700"><span>{t('خصم', 'Discount')} ({o.totals.coupon})</span><span>−{money(o.totals.discount, lang)}</span></div>}<div className="flex justify-between"><span>{t('التوصيل', 'Delivery')}</span><span>{o.totals.shipping ? money(o.totals.shipping, lang) : t('مجاني', 'Free')}</span></div><div className="flex justify-between font-serif text-lg text-choco pt-1"><span>{t('الإجمالي', 'Total')}</span><span>{money(o.totals.total, lang)}</span></div></div>
            {o.giftNote && <p className="mt-3 text-sm bg-cream rounded-xl p-3">🎁 {o.giftNote}</p>}
          </Card>
          <Card className="p-5"><h2 className="font-serif text-lg text-choco mb-3">{t('تغيير الحالة', 'Update status')}</h2>
            {locked ? <p className="text-sm text-ink/50">{t('الطلب في حالة نهائية — يمكن للمدير فقط تعديله.', 'This order is final — only an admin can change it.')}</p> : <>
              {next && <Btn kind="gold" disabled={busy} onClick={() => change(next)} className="mb-3">→ {t(STATUS[next][0], STATUS[next][1])}</Btn>}
              <div className="grid sm:grid-cols-[1fr_2fr_auto] gap-2"><select className="border border-choco/15 rounded-xl px-3 py-2 text-sm bg-white" value={st} onChange={(e) => setSt(e.target.value)}><option value="">{t('اختر حالة…', 'Choose status…')}</option>{Object.keys(STATUS).filter((s) => s !== 'pending_payment' && s !== o.status).map((s) => <option key={s} value={s}>{t(STATUS[s][0], STATUS[s][1])}</option>)}</select>
                <Input placeholder={t('ملاحظة للعميل (اختياري)', 'Note to customer (optional)')} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /><Btn disabled={!st || busy} onClick={() => change(st)}>{t('تحديث', 'Update')}</Btn></div>
              <p className="text-[11px] text-ink/40 mt-2">📣 {t('كل تغيير يرسل بريداً للعميل (إن كان لديه بريد) ويظهر في صفحة تتبع الطلب.', 'Every change emails the customer (if they gave an email) and appears on their tracking timeline.')}</p></>}
            {err && <p className="text-sm text-red-700 mt-2">{err}</p>}
            <ol className="mt-5 border-s-2 border-choco/10 ms-2 space-y-3">{[...o.timeline].reverse().map((e, i) => <li key={i} className="ps-5 relative"><span className="absolute -start-[7px] top-1.5 w-3 h-3 rounded-full bg-gold ring-4 ring-white" /><div className="flex flex-wrap items-center gap-2"><Status s={e.status} /><span className="text-[11px] text-ink/40">{dt(e.at, lang)}{e.by && ` · ${e.by}`}</span></div>{e.note && <p className="text-xs text-ink/60 mt-1">“{e.note}”</p>}</li>)}</ol>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-5 text-sm space-y-1"><h2 className="font-serif text-lg text-choco mb-2">{t('العميل', 'Customer')}</h2><p className="font-medium">{o.customer.name} {o.guest && <span className="text-[10px] bg-cream px-2 py-0.5 rounded-full">{t('زائر', 'Guest')}</span>}</p><p dir="ltr" className="text-start"><a href={`tel:${o.customer.phone}`} className="text-gold">{o.customer.phone}</a> · <a href={`https://wa.me/2${o.customer.phone}`} target="_blank" rel="noreferrer" className="text-green-700">WhatsApp</a></p>{o.customer.email && <p dir="ltr" className="text-start text-ink/60">{o.customer.email}</p>}</Card>
          <Card className="p-5 text-sm space-y-1"><h2 className="font-serif text-lg text-choco mb-2">{t('التوصيل', 'Delivery')}</h2><p>{o.address.street}</p>{o.address.landmark && <p className="text-ink/60">{o.address.landmark}</p>}<p>{o.address.areaName} · Cairo</p>{o.address.notes && <p className="text-xs bg-cream rounded-lg p-2 mt-2">{o.address.notes}</p>}{o.deliveryDate && <p className="text-xs mt-1">📅 {o.deliveryDate}</p>}</Card>
          <Card className="p-5 text-sm space-y-2"><h2 className="font-serif text-lg text-choco mb-2">{t('الدفع', 'Payment')}</h2>
            <p>{t(...(PAY[o.payment.method] || [o.payment.method, o.payment.method]))} · <span className={PAYST[o.payment.status]?.[2]}>{t(...(PAYST[o.payment.status] || [o.payment.status, o.payment.status]).slice(0, 2))}</span></p>
            {o.payment.ref && <p className="text-xs text-ink/60">{t('الرقم المرجعي للتحويل', 'Transfer reference')}: <span dir="ltr">{o.payment.ref}</span></p>}
            {o.payment.txnId && <p className="text-xs text-ink/50 font-mono" dir="ltr">txn {o.payment.txnId}</p>}
            {o.payment.mode === 'mock' && o.payment.provider && o.payment.provider !== 'manual' && <p className="text-[11px] text-caramel">Paymob sandbox (mock)</p>}
            {o.payment.proof && <div className="pt-2"><p className="text-xs text-ink/50 mb-1">{t('إيصال التحويل المرفوع', 'Transfer receipt uploaded')}</p><a href={o.payment.proof} target="_blank" rel="noreferrer" title={t('افتح الصورة كاملة', 'Open full size')}><img src={o.payment.proof} alt={t('إيصال التحويل', 'Transfer receipt')} className="w-full rounded-xl border border-choco/10 hover:opacity-90" /></a></div>}
            {o.payment.provider === 'manual' && o.payment.status !== 'paid' && (
              <div className="border-t border-choco/10 pt-3 space-y-2">
                <Input dir="ltr" value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder={o.payment.ref || t('الرقم المرجعي (اختياري)', 'Reference (optional)')} />
                <div className="flex gap-2"><Btn kind="gold" disabled={busy} onClick={() => pay('paid')} className="flex-1">✓ {t('تأكيد استلام التحويل', 'Confirm transfer')}</Btn><Btn kind="ghost" disabled={busy} onClick={() => pay('failed')} className="text-red-700">✕ {t('رفض', 'Reject')}</Btn></div>
                <p className="text-[11px] text-ink/40">📣 {t('عند التأكيد يتحول الطلب إلى «طلب جديد» ويصله إيميل التأكيد.', 'On confirm the order moves to “New” and the customer gets the confirmation email.')}</p>
              </div>
            )}
            {o.payment.status === 'paid' && o.payment.confirmedBy && <p className="text-[11px] text-green-700">✓ {o.payment.confirmedBy} · {dt(o.payment.paidAt, lang)}</p>}
          </Card>
          <Card className="p-5 text-sm"><h2 className="font-serif text-lg text-choco mb-2">{t('ملاحظات داخلية', 'Staff notes')}</h2><ul className="space-y-2 mb-2">{(o.staffNotes || []).map((n, i) => <li key={i} className="bg-cream rounded-lg p-2 text-xs"><p>{n.text}</p><p className="text-ink/40 mt-1">{n.by} · {dt(n.at, lang)}</p></li>)}</ul><Textarea rows={2} value={staff} onChange={(e) => setStaff(e.target.value)} placeholder={t('لا تظهر للعميل', 'Not visible to the customer')} /><Btn kind="ghost" className="mt-2 w-full" onClick={addNote}>{t('إضافة ملاحظة', 'Add note')}</Btn></Card>
          <Card className="p-5 text-sm"><h2 className="font-serif text-lg text-choco mb-2">{t('الإشعارات المرسلة', 'Notifications sent')}</h2>{data.notifications.length ? <ul className="space-y-2">{data.notifications.map((n) => <li key={n.id} className="text-xs flex gap-2"><span>✉️</span><span className="flex-1"><b>{n.event}</b> → <span dir="ltr">{n.to}</span><br /><span className="text-ink/40">{dt(n.createdAt, lang)} · <span className={n.status === 'failed' ? 'text-red-700' : 'text-green-700'}>{n.status}</span></span>{n.channel === 'email' && n.status === 'sent' && <a className="text-gold ms-1" href="#" onClick={async (e) => { e.preventDefault(); const r = await aapi('/outbox/' + n.id); setPreview(r.html) }}>{t('معاينة', 'Preview')}</a>}</span></li>)}</ul> : <p className="text-xs text-ink/40">—</p>}</Card>
        </div>
      </div>
    </div>
    <Slip o={o} t={t} lang={lang} />
    <Drawer open={!!preview} onClose={() => setPreview(null)} title={t('معاينة البريد', 'Email preview')} wide><iframe title="email" sandbox="" srcDoc={preview || ''} className="w-full h-[75vh] rounded-xl bg-white border border-choco/10" /></Drawer>
  </>
}
