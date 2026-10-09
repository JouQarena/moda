import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useStore, egp } from '../store'
import { api } from '../lib/api'
import { AREAS, areaById, activeAreas } from '../lib/pricing'
import { PRODUCTS } from '../data'
import { ProductCard } from '../components/ui'
import { Timeline, itemName, itemImg } from './Order'
import { Img } from '../components/ui'

const STATUS_CHIP = { new: ['تم الاستلام', 'Received', 'bg-cream text-choco border border-gold/40'], pending_payment: ['بانتظار الدفع', 'Awaiting payment', 'bg-yellow-50 text-yellow-800'], confirmed: ['مؤكد', 'Confirmed', 'bg-blue-50 text-blue-800'], preparing: ['قيد التحضير', 'Preparing', 'bg-caramel/20 text-choco'], out_for_delivery: ['في الطريق', 'Out for delivery', 'bg-gold/20 text-choco'], delivered: ['تم التوصيل', 'Delivered', 'bg-green-50 text-green-800'], cancelled: ['ملغي', 'Cancelled', 'bg-red-50 text-red-700'] }
const Chip = ({ s }) => { const { t } = useStore(); const [a, e, c] = STATUS_CHIP[s] || STATUS_CHIP.confirmed; return <span className={`text-[11px] px-2.5 py-1 rounded-full ${c}`}>{t(a, e)}</span> }
const useOrders = () => { const [o, setO] = useState(null); useEffect(() => { api('/account/orders').then((r) => setO(r.orders)).catch(() => setO([])) }, []); return o }

export default function Account() {
  const { t, user, authReady, signOut } = useStore(); const nav = useNavigate(); const { tab = 'overview', id } = useParams()
  if (!authReady) return <div className="container-x py-32 text-center text-ink/40 animate-pulse">…</div>
  if (!user) return <Navigate to={`/login?next=/account${tab !== 'overview' ? '/' + tab : ''}`} replace />
  const TABS = [['overview', 'نظرة عامة', 'Overview', '◎'], ['orders', 'طلباتي', 'Orders', '📦'], ['wishlist', 'المفضلة', 'Wishlist', '♥'], ['addresses', 'العناوين', 'Addresses', '📍'], ['profile', 'الحساب والإشعارات', 'Profile & alerts', '⚙︎']]
  return (
    <section className="container-x py-10 md:py-14">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-full bg-choco text-gold grid place-items-center font-serif text-2xl overflow-hidden">{user.image ? <img src={user.image} alt="" className="w-full h-full object-cover" /> : (user.name || user.phone || '?')[0]?.toUpperCase()}</div>
        <div><p className="eyebrow">{t('حسابي', 'My Account')}</p><h1 className="font-serif text-3xl text-choco">{t('أهلاً', 'Hello')}{user.name ? `، ${user.name}` : ''}</h1></div>
      </div>
      <div className="grid lg:grid-cols-4 gap-8">
        <nav className="lg:col-span-1 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 lg:mx-0 lg:px-0" aria-label="account">
          {TABS.map(([k, a, e, i]) => <NavLink key={k} to={k === 'overview' ? '/account' : `/account/${k}`} end={k === 'overview'} className={({ isActive }) => `shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition ${isActive || (k === tab) ? 'bg-choco text-cream' : 'bg-white text-choco hover:bg-caramel/20'}`}><span className="w-5 text-center">{i}</span>{t(a, e)}</NavLink>)}
          {['admin', 'staff'].includes(user?.role) && <Link to="/admin" className="shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl text-sm bg-choco text-gold hover:bg-gold hover:text-choco transition"><span className="w-5 text-center">⚙</span>{t('لوحة الإدارة', 'Admin Dashboard')}</Link>}
          <button onClick={async () => { await signOut(); nav('/') }} className="shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl text-sm text-red-700 hover:bg-red-50 text-start"><span className="w-5 text-center">⎋</span>{t('تسجيل الخروج', 'Sign out')}</button>
        </nav>
        <div className="lg:col-span-3 animate-fadeUp" key={tab + (id || '')}>
          {tab === 'overview' && <Overview />}
          {tab === 'orders' && (id ? <OrderDetail id={id} /> : <Orders />)}
          {tab === 'wishlist' && <WishlistTab />}
          {tab === 'addresses' && <Addresses />}
          {tab === 'profile' && <Profile />}
        </div>
      </div>
    </section>
  )
}

function Overview() {
  const { t, lang, wish } = useStore(); const orders = useOrders()
  const active = orders?.find((o) => ['new', 'confirmed', 'preparing', 'out_for_delivery'].includes(o.status))
  const stat = (n, a, e, to) => <Link to={to} className="card p-5 text-center"><p className="font-serif text-3xl text-choco">{n}</p><p className="text-xs text-ink/50">{t(a, e)}</p></Link>
  return (<div className="space-y-6">
    <div className="grid grid-cols-3 gap-4">{stat(orders?.length ?? '…', 'طلبات', 'Orders', '/account/orders')}{stat(wish.length, 'في المفضلة', 'Wishlist', '/account/wishlist')}{stat(egp(orders?.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.totals.total, 0) || 0, lang), 'إجمالي المشتريات', 'Total spent', '/account/orders')}</div>
    {active ? <div className="card p-6"><div className="flex justify-between items-center"><div><p className="eyebrow">{t('طلب نشط', 'Active order')}</p><p className="font-serif text-xl text-choco mt-1">#{active.id}</p></div><Link to={`/account/orders/${active.id}`} className="btn-outline !py-2 text-sm">{t('تتبع', 'Track')}</Link></div><Timeline o={active} /></div>
      : <div className="card p-8 text-center"><p className="text-ink/50">{t('لا توجد طلبات نشطة حالياً', 'No active orders right now')}</p><Link to="/shop" className="btn-primary mt-4">{t('تسوق الآن', 'Shop now')}</Link></div>}
  </div>)
}

function Orders() {
  const { t, lang } = useStore(); const orders = useOrders()
  if (!orders) return <p className="text-ink/40 animate-pulse">{t('جارٍ التحميل…', 'Loading…')}</p>
  if (!orders.length) return <div className="card p-10 text-center"><p className="text-4xl">📦</p><p className="text-ink/50 mt-2">{t('لا توجد طلبات بعد', 'No orders yet')}</p><Link to="/shop" className="btn-primary mt-5">{t('ابدأ التسوق', 'Start shopping')}</Link></div>
  return <div className="space-y-4">{orders.map((o) => (
    <Link to={`/account/orders/${o.id}`} key={o.id} className="card p-5 flex gap-4 items-center hover:-translate-y-0.5 transition">
      <div className="flex -space-x-3 rtl:space-x-reverse shrink-0">{o.totals.lines.slice(0, 3).map((l, i) => <Img key={i} src={itemImg(l)} alt="" className="w-12 h-12 rounded-full border-2 border-white" />)}</div>
      <div className="flex-1 min-w-0"><div className="flex flex-wrap items-center gap-2"><b className="text-choco" dir="ltr">#{o.id}</b><Chip s={o.status} /></div><p className="text-xs text-ink/50 truncate mt-1">{new Date(o.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' })} · {o.totals.lines.map((i) => `${i.qty}× ${itemName(i, t)}`).join(' · ')}</p></div>
      <span className="text-gold font-semibold shrink-0">{egp(o.totals.total, lang)}</span>
    </Link>))}</div>
}

function OrderDetail({ id }) {
  const { t, lang, addToCart } = useStore(); const [o, setO] = useState(null); const [err, setErr] = useState(false)
  useEffect(() => { api(`/orders/${id}`).then((r) => setO(r.order)).catch(() => setErr(true)) }, [id])
  if (err) return <p className="text-ink/50">{t('الطلب غير موجود', 'Order not found')}</p>
  if (!o) return <p className="text-ink/40 animate-pulse">…</p>
  const reorder = () => o.totals.lines.forEach((l) => { const p = PRODUCTS.find((x) => x.id === l.id); if (p) addToCart({ id: p.id, name: p.name, price: p.price, img: p.img, filling: l.filling }, l.qty) })
  return (<div className="space-y-6">
    <Link to="/account/orders" className="text-sm text-gold">← {t('كل الطلبات', 'All orders')}</Link>
    <div className="card p-6"><div className="flex flex-wrap justify-between gap-2 items-center"><h2 className="font-serif text-2xl text-choco" dir="ltr">#{o.id}</h2><Chip s={o.status} /></div>
      <p className="text-xs text-ink/50 mt-1">{new Date(o.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}</p>
      {o.status === 'pending_payment' ? <Link to={`/order/${o.id}`} className="btn-primary mt-4">{t('إكمال الدفع', 'Complete payment')}</Link> : <Timeline o={o} />}
    </div>
    <div className="card p-6"><h3 className="font-serif text-xl text-choco mb-3">{t('المنتجات', 'Items')}</h3>
      {o.totals.lines.map((l, i) => <div key={i} className="flex gap-3 items-center py-2 border-b border-choco/5"><Img src={itemImg(l)} alt="" className="w-12 h-12 rounded-lg" /><span className="flex-1 text-sm">{l.qty}× {itemName(l, t)}</span><span className="text-sm">{egp(l.unit * l.qty, lang)}</span></div>)}
      <div className="text-sm space-y-1 mt-3">{o.totals.offerDiscount > 0 && <div className="flex justify-between text-green-700"><span>{t('خصم العروض', 'Offer discount')}</span><span>−{egp(o.totals.offerDiscount, lang)}</span></div>}<div className="flex justify-between"><span>{t('التوصيل', 'Delivery')}</span><span>{o.totals.shipping ? egp(o.totals.shipping, lang) : t('مجاني', 'Free')}</span></div>{o.totals.discount > 0 && <div className="flex justify-between text-green-700"><span>{t('خصم', 'Discount')}</span><span>−{egp(o.totals.discount, lang)}</span></div>}<div className="flex justify-between font-semibold text-choco text-base"><span>{t('الإجمالي', 'Total')}</span><span>{egp(o.totals.total, lang)}</span></div></div>
      <div className="grid sm:grid-cols-2 gap-4 mt-5 text-sm bg-cream rounded-2xl p-4"><div><p className="text-xs text-ink/50">{t('العنوان', 'Address')}</p><p>{o.address.street}، {t(areaById(o.address.areaId))}</p></div><div><p className="text-xs text-ink/50">{t('الدفع', 'Payment')}</p><p>{{ cod: t('عند الاستلام', 'Cash on delivery'), card: t('بطاقة', 'Card'), wallet: t('محفظة', 'Wallet') }[o.payment.method]} · {o.payment.status === 'paid' ? t('مدفوع ✓', 'Paid ✓') : t('غير مدفوع', 'Unpaid')}</p></div></div>
      <button onClick={reorder} className="btn-outline mt-5">{t('اطلب مرة أخرى', 'Order again')}</button>
    </div>
  </div>)
}

function WishlistTab() {
  const { t, wish } = useStore(); const list = PRODUCTS.filter((p) => wish.includes(p.id))
  return list.length ? <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    : <div className="card p-10 text-center"><p className="text-4xl text-gold">♥</p><p className="text-ink/50 mt-2">{t('مفضلتك فارغة', 'Your wishlist is empty')}</p><Link to="/shop" className="btn-primary mt-5">{t('تصفح المتجر', 'Browse shop')}</Link></div>
}

const blank = { label: 'Home', recipient: '', phone: '', areaId: '', street: '', landmark: '' }
function Addresses() {
  const { t, notify } = useStore(); const [list, setList] = useState(null); const [edit, setEdit] = useState(null); const [errors, setErrors] = useState({})
  useEffect(() => { api('/account/addresses').then((r) => setList(r.addresses)) }, [])
  const save = async (e) => {
    e.preventDefault(); setErrors({})
    try { if (edit.id) { const r = await api(`/account/addresses/${edit.id}`, { method: 'PUT', body: edit }); setList(r.addresses) } else { const r = await api('/account/addresses', { method: 'POST', body: edit }); setList([...list, r.address]) } setEdit(null); notify(t('تم حفظ العنوان ✓', 'Address saved ✓')) }
    catch (err) { setErrors(err.data?.fields || {}) }
  }
  const del = async (id) => { if (!confirm(t('حذف هذا العنوان؟', 'Delete this address?'))) return; const r = await api(`/account/addresses/${id}`, { method: 'DELETE' }); setList(r.addresses) }
  const makeDefault = async (id) => { const r = await api(`/account/addresses/${id}`, { method: 'PUT', body: { isDefault: true } }); setList(r.addresses) }
  if (!list) return <p className="text-ink/40 animate-pulse">…</p>
  return (<div className="space-y-4">
    <div className="flex justify-between items-center"><h2 className="font-serif text-2xl text-choco">{t('عناويني', 'My addresses')}</h2>{!edit && <button onClick={() => setEdit({ ...blank })} className="btn-primary !py-2 text-sm">+ {t('عنوان جديد', 'New address')}</button>}</div>
    <p className="text-xs text-ink/50">📍 {t('التوصيل متاح داخل القاهرة فقط', 'Delivery available in Cairo only')}</p>
    {edit && <form onSubmit={save} className="card p-6 grid sm:grid-cols-2 gap-3 animate-fadeUp">
      <div className="sm:col-span-2 flex gap-2">{['Home', 'Work', 'Family'].map((l) => <button type="button" key={l} onClick={() => setEdit({ ...edit, label: l })} className={`px-4 py-1.5 rounded-full text-xs border ${edit.label === l ? 'bg-choco text-cream border-choco' : 'border-choco/20'}`}>{t({ Home: 'المنزل', Work: 'العمل', Family: 'العائلة' }[l], l)}</button>)}</div>
      <input className="input" placeholder={t('اسم المستلم', 'Recipient name')} value={edit.recipient} onChange={(e) => setEdit({ ...edit, recipient: e.target.value })} />
      <div><input className={`input ${errors.phone ? '!border-red-400' : ''}`} dir="ltr" maxLength={11} placeholder="01xxxxxxxxx" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />{errors.phone && <p className="text-xs text-red-700">{t('رقم غير صحيح', 'Invalid number')}</p>}</div>
      <div className="sm:col-span-2"><select className={`input ${errors.areaId ? '!border-red-400' : ''}`} value={edit.areaId} onChange={(e) => setEdit({ ...edit, areaId: e.target.value })}><option value="">{t('المنطقة (القاهرة)', 'Area (Cairo)')}</option>{activeAreas().map((a) => <option key={a.id} value={a.id}>{t(a)}</option>)}</select>{errors.areaId && <p className="text-xs text-red-700">{t('اختر منطقة', 'Choose an area')}</p>}</div>
      <div className="sm:col-span-2"><input className={`input ${errors.street ? '!border-red-400' : ''}`} placeholder={t('الشارع، المبنى، الدور، الشقة', 'Street, building, floor, apt')} value={edit.street} onChange={(e) => setEdit({ ...edit, street: e.target.value })} />{errors.street && <p className="text-xs text-red-700">{t('العنوان مطلوب', 'Address required')}</p>}</div>
      <input className="input sm:col-span-2" placeholder={t('علامة مميزة', 'Landmark')} value={edit.landmark} onChange={(e) => setEdit({ ...edit, landmark: e.target.value })} />
      <div className="sm:col-span-2 flex gap-2"><button className="btn-primary">{t('حفظ', 'Save')}</button><button type="button" onClick={() => setEdit(null)} className="btn-outline">{t('إلغاء', 'Cancel')}</button></div>
    </form>}
    {!list.length && !edit && <div className="card p-10 text-center text-ink/50">{t('لا توجد عناوين محفوظة', 'No saved addresses')}</div>}
    <div className="grid sm:grid-cols-2 gap-4">{list.map((a) => <div key={a.id} className={`card p-5 border-2 ${a.isDefault ? 'border-gold' : 'border-transparent'}`}>
      <div className="flex justify-between items-center"><b className="text-choco">{t({ Home: 'المنزل', Work: 'العمل', Family: 'العائلة' }[a.label] || a.label, a.label)}</b>{a.isDefault && <span className="text-[10px] bg-gold/20 text-choco px-2 py-0.5 rounded-full">{t('افتراضي', 'Default')}</span>}</div>
      <p className="text-sm text-ink/70 mt-2">{a.recipient && <>{a.recipient} · <span dir="ltr">{a.phone}</span><br /></>}{a.street}<br />{t(areaById(a.areaId))}، {t('القاهرة', 'Cairo')}</p>
      <div className="flex gap-3 mt-3 text-xs"><button onClick={() => setEdit(a)} className="text-gold underline">{t('تعديل', 'Edit')}</button>{!a.isDefault && <button onClick={() => makeDefault(a.id)} className="text-choco underline">{t('اجعله افتراضياً', 'Set default')}</button>}<button onClick={() => del(a.id)} className="text-red-700 underline">{t('حذف', 'Delete')}</button></div>
    </div>)}</div>
  </div>)
}

function Profile() {
  const { t, user, refreshSession, notify } = useStore()
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', phone: user.phone || '', prefs: user.prefs || { email: true, sms: true, marketing: false } })
  const [errors, setErrors] = useState({}); const [pw, setPw] = useState({ current: '', next: '' }); const [pwMsg, setPwMsg] = useState(''); const [log, setLog] = useState([])
  useEffect(() => { api('/account/notifications').then((r) => setLog(r.notifications)).catch(() => {}) }, [])
  const save = async (e) => { e.preventDefault(); setErrors({}); try { await api('/account/profile', { method: 'PATCH', body: f }); await refreshSession(); notify(t('تم الحفظ ✓', 'Saved ✓')) } catch (err) { setErrors(err.data?.fields || {}) } }
  const changePw = async (e) => { e.preventDefault(); try { await api('/auth/password', { method: 'POST', body: pw }); setPw({ current: '', next: '' }); setPwMsg(t('تم تحديث كلمة المرور ✓', 'Password updated ✓')) } catch (err) { setPwMsg(err.data?.error === 'wrong_password' ? t('كلمة المرور الحالية غير صحيحة', 'Current password is wrong') : t('٨ أحرف على الأقل', 'At least 8 characters')) } }
  const toggle = (k, a, e, d) => <label className="flex items-start gap-3 py-3 border-b border-choco/5 cursor-pointer"><input type="checkbox" className="accent-choco mt-1" checked={f.prefs[k]} onChange={(ev) => setF({ ...f, prefs: { ...f.prefs, [k]: ev.target.checked } })} /><span><b className="text-sm text-choco block">{t(a, e)}</b><span className="text-xs text-ink/50">{d}</span></span></label>
  const hasPw = user.providers?.includes('credentials')
  return (<div className="space-y-6">
    <form onSubmit={save} className="card p-6 space-y-4">
      <h2 className="font-serif text-2xl text-choco">{t('البيانات الشخصية', 'Personal details')}</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><input className="input" placeholder={t('الاسم', 'Name')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />{errors.name && <p className="text-xs text-red-700">{t('مطلوب', 'Required')}</p>}</div>
        <div><input className="input" dir="ltr" type="email" placeholder="email@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />{errors.email && <p className="text-xs text-red-700">{errors.email === 'taken' ? t('البريد مستخدم', 'Email in use') : t('بريد غير صحيح', 'Invalid email')}</p>}</div>
        <div><input className="input" dir="ltr" maxLength={11} placeholder="01xxxxxxxxx" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />{errors.phone && <p className="text-xs text-red-700">{t('رقم غير صحيح', 'Invalid number')}</p>}</div>
        <p className="text-xs text-ink/50 self-center">{t('طرق الدخول', 'Sign-in methods')}: {(user.providers || []).map((p) => ({ credentials: 'Email', phone: 'SMS', google: 'Google' }[p])).join(' · ')}</p>
      </div>
      <h3 className="font-serif text-xl text-choco pt-2">{t('تفضيلات الإشعارات', 'Notification preferences')}</h3>
      {toggle('email', 'تحديثات الطلب عبر البريد', 'Order updates by email', t('التحضير، الشحن، التوصيل', 'Preparing, shipping, delivered'))}
      {toggle('sms', 'تحديثات الطلب عبر SMS', 'Order updates by SMS', t('رسالة قصيرة عند كل تغيير في حالة الطلب', 'A text on every status change'))}
      {toggle('marketing', 'العروض والجديد', 'Offers & news', t('عروض رمضان والعيد والمنتجات الجديدة', 'Ramadan/Eid offers and new products'))}
      <p className="text-[11px] text-ink/40">{t('رسائل تأكيد الطلب ورموز التحقق تُرسل دائماً.', 'Order confirmations and verification codes are always sent.')}</p>
      <button className="btn-primary">{t('حفظ التغييرات', 'Save changes')}</button>
    </form>
    <form onSubmit={changePw} className="card p-6 space-y-3">
      <h2 className="font-serif text-xl text-choco">{hasPw ? t('تغيير كلمة المرور', 'Change password') : t('أضف كلمة مرور', 'Add a password')}</h2>
      <div className="grid sm:grid-cols-2 gap-3">{hasPw && <input type="password" className="input" placeholder={t('الحالية', 'Current')} value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />}<input type="password" minLength={8} className="input" placeholder={t('الجديدة (٨+ أحرف)', 'New (8+ chars)')} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></div>
      {pwMsg && <p className="text-sm text-choco">{pwMsg}</p>}<button className="btn-outline">{t('تحديث', 'Update')}</button>
    </form>
    {log.length > 0 && <div className="card p-6"><h2 className="font-serif text-xl text-choco mb-3">{t('آخر الإشعارات المرسلة', 'Recent notifications')}</h2><ul className="text-sm divide-y divide-choco/5">{log.slice(0, 10).map((n) => <li key={n.id} className="py-2 flex gap-3 items-center"><span>{n.channel === 'email' ? '📧' : '📱'}</span><span className="flex-1 truncate">{n.subject || n.text}</span><span className={`text-[10px] px-2 rounded-full ${n.status === 'sent' ? 'bg-green-50 text-green-700' : n.status === 'failed' ? 'bg-red-50 text-red-700' : 'bg-cream'}`}>{n.status}</span></li>)}</ul></div>}
  </div>)
}
