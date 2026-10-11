import { PRODUCTS } from '../data'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, egp } from '../store'
import { AREAS, activeAreas, areaFee } from '../lib/pricing'
import { api, cartPayload } from '../lib/api'
import { Img } from '../components/ui'
import { compressImage, dataUrlKb } from '../lib/image'
import { SITE } from '../lib/site'

const COUPON_ERR = {
  invalid: ['كود غير صالح', 'Invalid code'], expired: ['انتهت صلاحية الكود', 'This code has expired'],
  first_order: ['هذا الكود لأول طلب فقط', 'This code is for first orders only'], empty: ['أدخل الكود', 'Enter a code'],
}
const couponMsg = (e, t) => e.error === 'min' ? t(`الحد الأدنى للطلب ${e.min} ج.م`, `Minimum order ${e.min} EGP`) : t(...(COUPON_ERR[e.error] || COUPON_ERR.invalid))

export function AreaSelect({ value, onChange, error, className = '' }) {
  const { t, lang } = useStore()
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`input ${error ? '!border-red-400' : ''} ${className}`} aria-invalid={!!error}>
      <option value="">{t('اختر المنطقة (القاهرة)', 'Select area (Cairo)')}</option>
      {activeAreas().map((a) => <option key={a.id} value={a.id}>{t(a)} — {egp(areaFee(a), lang)}</option>)}
    </select>
  )
}

export function Summary({ phone, showItems = false }) {
  const { t, lang, cart, quote, coupon, setCoupon, areaId, setAreaId, notify } = useStore()
  const [code, setCode] = useState(coupon); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false)
  // if cart changes and coupon no longer qualifies (e.g. below min), surface it
  useEffect(() => { if (coupon && quote.couponError) setErr(quote.couponError) }, [coupon, quote.couponError])
  const apply = async (e) => {
    if (e && e.preventDefault) e.preventDefault(); setErr(null)
    const local = { code: String(code || '').trim().toUpperCase() }
    if (!local.code) return
    setBusy(true)
    try { const r = await api('/coupons/validate', { method: 'POST', body: { code, subtotal: quote.subtotal, phone } }); if (!r.ok) return setErr(r); setCoupon(r.code); notify(t('تم تطبيق الكوبون ✓', 'Coupon applied ✓')) }
    catch { setCoupon(local.code) } // offline fallback; server re-validates at order time
    finally { setBusy(false) }
  }
  const row = (a, b, cls = '') => <div className={`flex justify-between ${cls}`}><span>{a}</span><span>{b}</span></div>
  return (
    <div className="card p-6 space-y-3 text-sm">
      <h3 className="font-serif text-2xl text-choco mb-2">{t('ملخص الطلب', 'Order Summary')}</h3>
      {showItems && <div className="space-y-3 max-h-60 overflow-auto pb-2 border-b border-choco/10">{cart.map((i) => <div key={i.key} className="flex gap-3 items-center"><div className="relative"><Img src={i.img} alt="" className="w-12 h-12 rounded-lg" /><span className="absolute -top-1.5 -end-1.5 bg-choco text-cream text-[10px] w-5 h-5 rounded-full grid place-items-center">{i.qty}</span></div><span className="flex-1 truncate">{t(i.name)}</span><span>{egp(i.price * i.qty, lang)}</span></div>)}</div>}
      {coupon && !quote.couponError ? (
        <div className="flex justify-between items-center bg-green-50 text-green-800 rounded-xl px-4 py-2"><span>🏷️ {coupon}</span><button onClick={() => { setCoupon(''); setCode('') }} className="text-xs underline">{t('إزالة', 'Remove')}</button></div>
      ) : (
        /* a div, not a form: the summary is rendered inside the checkout <form> and nested forms are invalid HTML */
        <div className="flex gap-2"><input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(null) }} onKeyDown={(e) => { if (e.key === 'Enter') apply() }} placeholder={t('كود الخصم', 'Coupon code')} className="input !py-2 uppercase" /><button type="button" onClick={() => apply()} disabled={busy} className="btn-outline !px-4 !py-2">{busy ? '…' : t('تطبيق', 'Apply')}</button></div>
      )}
      {err && <p className="text-xs text-red-700">{couponMsg(err, t)}</p>}
      {!showItems && <div><p className="text-xs text-ink/50 mb-1">{t('احسب التوصيل', 'Estimate delivery')}</p><AreaSelect value={areaId} onChange={setAreaId} className="!py-2" /></div>}
      {row(t('المجموع الفرعي', 'Subtotal'), egp(quote.subtotal, lang))}
      {quote.offerDiscount > 0 && row(t('خصم العروض', 'Offer discount'), '−' + egp(quote.offerDiscount, lang), 'text-green-700')}
      {quote.offerDiscount > 0 && quote.offers?.map((x) => <p key={x.id} className="text-[11px] text-green-700/80 -mt-2">✓ {t(x.title)}</p>)}
      {quote.discount > 0 && row(`${t('خصم', 'Discount')} (${quote.coupon})`, '−' + egp(quote.discount, lang), 'text-green-700')}
      {row(t('التوصيل', 'Delivery'), !areaId ? <span className="text-ink/40">{t('اختر المنطقة', 'Select area')}</span> : quote.shipping ? egp(quote.shipping, lang) : <span className="text-green-700">{t('مجاني', 'Free')}</span>)}
      {quote.remainingForFree > 0 && <p className="text-[11px] text-gold">{t(`أضف ${quote.remainingForFree} ج.م للتوصيل المجاني`, `Add ${quote.remainingForFree} EGP for free delivery`)}</p>}
      {row(t('الإجمالي', 'Total'), egp(quote.total, lang), 'font-semibold text-lg text-choco border-t border-choco/10 pt-3')}
      <p className="text-[11px] text-ink/50">❄️ {t('يُشحن في صندوق ثلج عازل · التوصيل داخل القاهرة فقط', 'Ships in an insulated ice box · Cairo only')}</p>
    </div>
  )
}

const FIELD_ERR = { name: ['الاسم مطلوب', 'Name is required'], phone: ['رقم موبايل مصري غير صحيح (01xxxxxxxxx)', 'Invalid Egyptian mobile (01xxxxxxxxx)'], email: ['بريد غير صحيح', 'Invalid email'], areaId: ['اختر منطقة داخل القاهرة', 'Choose an area in Cairo'], street: ['العنوان مطلوب', 'Address is required'], walletPhone: ['رقم المحفظة غير صحيح', 'Invalid wallet number'] }
const PHONE = /^01[0125][0-9]{8}$/

export default function Checkout() {
  const { t, lang, cart, quote, user, areaId, setAreaId, coupon, clearCart, rememberOrder, setCoupon, openAuth } = useStore()
  const nav = useNavigate()
  const [f, setF] = useState({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '', street: user?.street || '', landmark: '', notes: '', giftNote: '', pay: 'cod', walletPhone: '', paymentRef: '', notifyEmail: true })
  const [proof, setProof] = useState(null)          // InstaPay receipt: { dataUrl, name, kb }
  const [proofErr, setProofErr] = useState('')
  const [copied, setCopied] = useState(false)
  const [errors, setErrors] = useState({}); const [loading, setLoading] = useState(false); const [fatal, setFatal] = useState('')
  const [addresses, setAddresses] = useState([]); const [addrId, setAddrId] = useState('')
  useEffect(() => { if (!user) return; setF((x) => ({ ...x, name: x.name || user.name || '', phone: x.phone || user.phone || '', email: x.email || user.email || '' }))
    api('/account/addresses').then(({ addresses }) => { setAddresses(addresses); const d = addresses.find((a) => a.isDefault); if (d) pickAddr(d) }).catch(() => {}) }, [user])
  const pickAddr = (a) => { setAddrId(a?.id || ''); if (a) { setAreaId(a.areaId); setF((x) => ({ ...x, street: a.street, landmark: a.landmark || '', name: a.recipient || x.name, phone: a.phone || x.phone })) } }
  const set = (k) => (e) => { if (k === 'street' || k === 'landmark') setAddrId(''); setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setErrors({ ...errors, [k]: null }) }
  if (!cart.length) return <div className="container-x py-32 text-center"><p className="font-serif text-3xl text-choco">{t('السلة فارغة', 'Cart is empty')}</p><Link to="/shop" className="btn-primary mt-6">{t('تسوق', 'Shop')}</Link></div>

  const validate = () => {
    const e = {}
    if (f.name.trim().length < 3) e.name = 1
    if (!PHONE.test(f.phone)) e.phone = 1
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 1
    if (!areaId) e.areaId = 1
    if (f.street.trim().length < 5) e.street = 1
    if (f.pay === 'wallet' && f.walletPhone && !PHONE.test(f.walletPhone)) e.walletPhone = 1
    if (f.pay === 'instapay' && !proof?.dataUrl) setProofErr(t('من فضلك ارفع صورة إيصال التحويل', 'Please upload a photo of the transfer receipt'))
    setErrors(e); if (Object.keys(e).length) document.querySelector(`[name="${Object.keys(e)[0]}"]`)?.focus()
    return !Object.keys(e).length
  }

  const submit = async (e) => {
    e.preventDefault(); setFatal(''); if (!validate()) return
    setLoading(true)
    try {
      const r = await api('/orders', { method: 'POST', body: {
        items: cartPayload(cart), coupon, paymentMethod: f.pay, addressId: addrId || undefined, giftNote: f.giftNote,
        ...(f.pay === 'instapay' ? { paymentProof: proof?.dataUrl, paymentRef: f.paymentRef || '' } : {}),
        customer: { name: f.name, phone: f.phone, email: f.email, walletPhone: f.walletPhone, notifyEmail: f.notifyEmail },
        address: { areaId, street: f.street, landmark: f.landmark, notes: f.notes },
      } })
      rememberOrder(r.order.id, r.key); clearCart(); setCoupon('')
      window.gtag?.('event', 'purchase', { transaction_id: r.order.id, value: r.order.totals.total, currency: 'EGP' })
      if (r.redirectUrl?.startsWith('/#')) nav(r.redirectUrl.slice(2))
      else if (r.redirectUrl) window.location.href = r.redirectUrl
      else nav(r.next || `/order/${r.order.id}`)
    } catch (err) {
      if (err.data?.fields) setErrors(err.data.fields)
      else if (err.data?.error === 'payment_init_failed') { rememberOrder(err.data.orderId, err.data.key); clearCart(); nav(`/order/${err.data.orderId}?key=${err.data.key}`) }
      else if (err.data?.error === 'out_of_stock') setFatal(t(`عذراً، نفدت كمية: ${err.data.products.map((id) => PRODUCTS.find((p) => p.id === id)?.name.ar || id).join('، ')}. عدّل سلتك.`, `Sorry, sold out: ${err.data.products.map((id) => PRODUCTS.find((p) => p.id === id)?.name.en || id).join(', ')}. Please update your cart.`))
      else setFatal(t('تعذر الاتصال بالخادم. حاول مرة أخرى أو اطلب عبر واتساب.', 'Could not reach the server. Please retry or order via WhatsApp.'))
    } finally { setLoading(false) }
  }
  const E = ({ k }) => errors[k] ? <p className="text-xs text-red-700 mt-1">{t(...FIELD_ERR[k])}</p> : null
  const inp = (k, ph, props = {}) => <div className={props.wide ? 'sm:col-span-2' : ''}><input name={k} className={`input ${errors[k] ? '!border-red-400' : ''}`} placeholder={ph} value={f[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} wide={undefined} /><E k={k} /></div>
  // Card / wallet run through Paymob, so they only appear once real keys exist — otherwise the
  // shop takes cash on delivery and InstaPay transfers (the customer uploads the receipt).
  const PAY = [
    ['cod', '💵', 'الدفع عند الاستلام', 'Cash on Delivery', 'ادفع نقداً عند وصول طلبك', 'Pay cash when your order arrives'],
    ...(SITE.instapay ? [['instapay', '📲', 'تحويل إنستاباي', 'InstaPay transfer', 'حوّل المبلغ ثم ارفع صورة الإيصال', 'Transfer the amount, then upload the receipt']] : []),
    ...(SITE.payments?.card ? [['card', '💳', 'بطاقة بنكية', 'Credit / Debit Card', 'Visa · Mastercard · Meeza', 'Visa · Mastercard · Meeza'], ['wallet', '📱', 'محفظة إلكترونية', 'Mobile Wallet', 'فودافون كاش · اتصالات كاش · أورانج كاش', 'Vodafone Cash · Etisalat Cash · Orange Cash']] : []),
  ]
  const pickProof = async (file) => {
    setProofErr('')
    if (!file) return
    if (!/^image\//.test(file.type)) return setProofErr(t('الملف لازم يكون صورة', 'The file must be an image'))
    try {
      const dataUrl = await compressImage(file)
      setProof({ dataUrl, name: file.name, kb: dataUrlKb(dataUrl) })
    } catch { setProofErr(t('تعذر قراءة الصورة، جرّب صورة تانية', 'Could not read that image, please try another')) }
  }

  return (
    <section className="container-x py-12">
      <h1 className="h-title mb-2">{t('إتمام الطلب', 'Checkout')}</h1>
      <div className="mb-8 text-sm">{user
        ? <p className="text-ink/60">✓ {t('مسجل الدخول باسم', 'Signed in as')} <b className="text-choco">{user.email}</b> — {t('سيُحفظ الطلب في حسابك', 'order will be saved to your account')}</p>
        : <div className="bg-white rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between"><span className="text-ink/70">{t('تطلب كضيف — لا تحتاج لحساب.', 'Checking out as a guest — no account needed.')}</span><button type="button" onClick={() => openAuth('/checkout')} className="text-gold underline">{t('لديك حساب؟ سجل الدخول', 'Have an account? Sign in')}</button></div>}</div>
      <form onSubmit={submit} noValidate className="grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          <fieldset className="card p-6 grid sm:grid-cols-2 gap-4">
            <legend className="font-serif text-xl text-choco px-2">١. {t('بيانات التواصل', 'Contact')}</legend>
            {inp('name', t('الاسم الكامل *', 'Full name *'), { autoComplete: 'name' })}
            {inp('phone', t('رقم الموبايل * 01xxxxxxxxx', 'Mobile * 01xxxxxxxxx'), { type: 'tel', inputMode: 'numeric', maxLength: 11, autoComplete: 'tel', dir: 'ltr' })}
            {inp('email', t('البريد الإلكتروني (لتأكيد الطلب)', 'Email (for confirmation)'), { type: 'email', autoComplete: 'email', wide: true, dir: 'ltr' })}
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.notifyEmail} onChange={set('notifyEmail')} className="accent-choco" />{t('أرسل لي تحديثات الطلب على البريد (إن وُجد)', 'Email me order updates (if provided)')}</label>
          </fieldset>
          <fieldset className="card p-6 grid sm:grid-cols-2 gap-4">
            <legend className="font-serif text-xl text-choco px-2">٢. {t('عنوان التوصيل', 'Delivery Address')}</legend>
            {addresses.length > 0 && <div className="sm:col-span-2 grid sm:grid-cols-2 gap-2">{addresses.map((a) => <button type="button" key={a.id} onClick={() => pickAddr(a)} className={`text-start p-3 rounded-xl border-2 text-sm transition ${addrId === a.id ? 'border-gold bg-gold/5' : 'border-choco/10'}`}><b className="text-choco">{a.label}</b><span className="block text-xs text-ink/60 truncate">{a.street} · {t(AREAS.find((x) => x.id === a.areaId))}</span></button>)}<button type="button" onClick={() => { pickAddr(null); setF((x) => ({ ...x, street: '', landmark: '' })) }} className={`p-3 rounded-xl border-2 border-dashed text-sm ${!addrId ? 'border-gold' : 'border-choco/15'}`}>+ {t('عنوان جديد', 'New address')}</button></div>}
            <input disabled className="input bg-cream" value={t('القاهرة، مصر 🇪🇬', 'Cairo, Egypt 🇪🇬')} />
            <div><AreaSelect value={areaId} onChange={(v) => { setAreaId(v); setErrors({ ...errors, areaId: null }) }} error={errors.areaId} /><E k="areaId" />{areaId && <p className="text-[11px] text-ink/50 mt-1">🚚 {t(`التوصيل خلال ${AREAS.find((a) => a.id === areaId).eta === 1 ? '٢٤ ساعة' : '٤٨ ساعة'}`, `Delivery within ${AREAS.find((a) => a.id === areaId).eta * 24}h`)}</p>}</div>
            {inp('street', t('الشارع، رقم المبنى، الدور، الشقة *', 'Street, building, floor, apartment *'), { wide: true, autoComplete: 'street-address' })}
            {inp('landmark', t('علامة مميزة (اختياري)', 'Landmark (optional)'), { wide: true })}
            <textarea className="input sm:col-span-2" rows="2" placeholder={t('ملاحظات للمندوب (اختياري)', 'Notes for courier (optional)')} value={f.notes} onChange={set('notes')} />
            <p className="sm:col-span-2 text-xs text-ink/50">📍 {t('التوصيل متاح حالياً داخل القاهرة فقط.', 'Delivery currently available in Cairo only.')} ❄️ {t('كل الطلبات تُشحن في صندوق ثلج عازل.', 'All orders ship in an insulated ice box.')}</p>
          </fieldset>
          <fieldset className="card p-6 space-y-3">
            <legend className="font-serif text-xl text-choco px-2">٣. {t('طريقة الدفع', 'Payment')}</legend>
            {PAY.map(([k, i, a, e, da, de]) => <label key={k} className={`flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition ${f.pay === k ? 'border-gold bg-gold/5' : 'border-choco/10 hover:border-caramel'}`}><input type="radio" name="pay" value={k} checked={f.pay === k} onChange={set('pay')} className="accent-choco" /><span className="text-2xl">{i}</span><span><b className="text-choco text-sm block">{t(a, e)}</b><span className="text-xs text-ink/50">{t(da, de)}</span></span></label>)}
            {f.pay === 'wallet' && <div className="animate-fadeUp">{inp('walletPhone', t('رقم المحفظة (إن كان مختلفاً عن رقم الموبايل)', 'Wallet number (if different from mobile)'), { type: 'tel', maxLength: 11, dir: 'ltr' })}</div>}
            {(f.pay === 'card' || f.pay === 'wallet') && <p className="text-[11px] text-ink/50 flex items-center gap-1">🔒 {t('سيتم تحويلك إلى صفحة الدفع الآمنة. لا نحتفظ ببيانات بطاقتك.', 'You will be redirected to a secure payment page. We never store card details.')}</p>}
            {f.pay === 'instapay' && SITE.instapay && (
              <div className="animate-fadeUp rounded-2xl border border-caramel/40 bg-caramel/5 p-4 space-y-3 text-sm">
                <p className="font-semibold text-choco">{t('١. حوّل المبلغ على عنوان إنستاباي ده', '1. Transfer the amount to this InstaPay address')}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <code dir="ltr" className="bg-white border border-caramel/40 rounded-xl px-3 py-2 text-choco select-all">{SITE.instapay}</code>
                  <button type="button" onClick={() => { navigator.clipboard?.writeText(SITE.instapay); setCopied(true); setTimeout(() => setCopied(false), 2000) }} className="text-xs text-gold underline">{copied ? '✓' : t('نسخ', 'Copy')}</button>
                  <span className="text-ink/70">{t('المبلغ:', 'Amount:')} <b className="text-choco">{egp(quote.total, lang)}</b></span>
                </div>
                <p className="font-semibold text-choco">{t('٢. ارفع صورة إيصال التحويل', '2. Upload a photo of the transfer receipt')}</p>
                {proof ? (
                  <div className="flex items-center gap-3 bg-white rounded-xl p-3 border border-choco/10">
                    <img src={proof.dataUrl} alt="" className="w-16 h-16 object-cover rounded-lg border border-choco/10" />
                    <div className="flex-1 min-w-0 text-xs text-ink/60"><p className="truncate">{proof.name || 'receipt.jpg'}</p><p>{proof.kb} KB</p></div>
                    <button type="button" onClick={() => setProof(null)} className="text-xs text-red-700 underline">{t('حذف', 'Remove')}</button>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 justify-center border-2 border-dashed border-caramel/60 rounded-xl py-6 cursor-pointer text-ink/60 hover:border-gold hover:text-choco transition">
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => pickProof(e.target.files?.[0])} />
                    📎 {t('اضغط لاختيار صورة الإيصال', 'Tap to choose the receipt image')}
                  </label>
                )}
                {proofErr && <p className="text-xs text-red-700">{proofErr}</p>}
                {inp('paymentRef', t('اسم صاحب التحويل أو الرقم المرجعي (اختياري)', 'Sender name or reference (optional)'))}
                <p className="text-[11px] text-ink/50">⏳ {t('يتم تأكيد طلبك فور مراجعة التحويل — عادةً خلال ساعات قليلة، ونتواصل معاك لو حصل أي مشكلة.', 'Your order is confirmed as soon as we check the transfer — usually within a few hours. We will contact you if anything is wrong.')}</p>
              </div>
            )}
          </fieldset>
          <fieldset className="card p-6"><legend className="font-serif text-xl text-choco px-2">🎁 {t('رسالة هدية (اختياري)', 'Gift message (optional)')}</legend><textarea maxLength={160} rows="2" className="input" value={f.giftNote} onChange={set('giftNote')} placeholder={t('تُطبع على كارت داخل الطلب', 'Printed on a card inside the order')} /></fieldset>
        </div>
        <div className="space-y-4 lg:sticky lg:top-36 h-fit">
          <Summary phone={f.phone} showItems />
          {fatal && <p className="text-sm text-red-700 bg-red-50 rounded-xl p-3">{fatal}</p>}
          <button disabled={loading} className="btn-primary w-full !py-4 disabled:opacity-60">{loading ? t('جارٍ إنشاء الطلب…', 'Placing order…') : f.pay === 'cod' ? `${t('تأكيد الطلب', 'Place Order')} · ${egp(quote.total, lang)}` : f.pay === 'instapay' ? `${t('إرسال الطلب والإيصال', 'Send order & receipt')} · ${egp(quote.total, lang)}` : `${t('ادفع الآن', 'Pay now')} · ${egp(quote.total, lang)}`}</button>
          <p className="text-[11px] text-center text-ink/50">{t('بالضغط أنت توافق على', 'By ordering you agree to our')} <Link to="/policy/terms" className="underline">{t('الشروط', 'Terms')}</Link> {t('و', '&')} <Link to="/policy/returns" className="underline">{t('سياسة الاسترجاع', 'Return Policy')}</Link></p>
        </div>
      </form>
    </section>
  )
}
