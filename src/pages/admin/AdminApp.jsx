import { useEffect, useState, lazy, Suspense } from 'react'
import { Routes, Route, NavLink, Navigate, useNavigate, Link } from 'react-router-dom'
import { useStore } from '../../store'
import Logo from '../../components/Logo'
import { AdminCtx, aapi, setCsrf, Btn, Input, Field, Spinner, Drawer, errText } from './kit'
import Dashboard from './Dashboard'
import { Orders, OrderDetail } from './Orders'
const Catalog = lazy(() => import('./Catalog'))
const Marketing = lazy(() => import('./Marketing'))
const People = lazy(() => import('./People'))

const NAV = [
  ['', 'لوحة التحكم', 'Dashboard', '◧', ['admin']], ['orders', 'الطلبات', 'Orders', '🧾', ['admin', 'staff']], ['products', 'المنتجات', 'Products', '🍫', ['admin']],
  ['giftbox', 'علب الهدايا', 'Gift box', '🎁', ['admin']], ['coupons', 'الكوبونات', 'Coupons', '🏷️', ['admin']], ['shipping', 'الشحن', 'Shipping', '🚚', ['admin']],
  ['offers', 'العروض والباقات', 'Offers & bundles', '✨', ['admin']], ['reviews', 'التقييمات', 'Reviews', '★', ['admin']], ['customers', 'العملاء', 'Customers', '👥', ['admin']],
  ['blog', 'المدونة', 'Blog', '✎', ['admin']], ['admins', 'المستخدمون', 'Admin users', '🔐', ['admin']], ['audit', 'سجل التدقيق', 'Audit log', '📜', ['admin']],
]

function Login({ onIn }) {
  const { t, lang, setLang } = useStore(); const [f, setF] = useState({ email: '', password: '' }); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(null)
    try { const r = await fetch('/api/admin/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) }); const j = await r.json(); if (!r.ok) throw j; onIn(j) }
    catch (x) { setErr(x.error === 'too_many_attempts' ? t('محاولات كثيرة. حاول بعد ١٥ دقيقة.', 'Too many attempts. Try again in 15 minutes.') : t('البريد أو كلمة المرور غير صحيحة', 'Invalid email or password')) } finally { setBusy(false) } }
  return <div className="min-h-screen bg-choco grid place-items-center p-5 relative overflow-hidden">
    <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: 'radial-gradient(#C9A86A 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
    <form onSubmit={submit} className="relative w-full max-w-sm bg-cream rounded-3xl p-8 shadow-2xl space-y-4">
      <div className="text-center"><div className="inline-block bg-choco rounded-2xl p-3"><Logo height={56} link={false} /></div><h1 className="font-serif text-2xl text-choco mt-4">{t('لوحة الإدارة', 'Admin console')}</h1><p className="text-xs text-ink/50 mt-1">{t('للموظفين المصرح لهم فقط', 'Authorised staff only')}</p></div>
      <Field label={t('البريد الإلكتروني', 'Email')}><Input dir="ltr" type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label={t('كلمة المرور', 'Password')}><Input dir="ltr" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      {err && <p className="text-sm text-red-700 bg-red-50 rounded-xl px-3 py-2" role="alert">{err}</p>}
      <Btn className="w-full py-3" disabled={busy}>{busy ? '…' : t('تسجيل الدخول', 'Sign in')}</Btn>
      <div className="flex justify-between text-xs text-ink/50"><Link to="/" className="hover:text-gold">← {t('المتجر', 'Store')}</Link><button type="button" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className="hover:text-gold">{lang === 'ar' ? 'English' : 'العربية'}</button></div>
    </form></div>
}

function Password({ open, onClose }) {
  const { t } = useStore(); const [f, setF] = useState({ current: '', next: '' }); const [msg, setMsg] = useState(null)
  const save = async () => { try { await aapi('/auth/password', { method: 'POST', body: f }); setMsg(t('تم تغيير كلمة المرور ✓', 'Password changed ✓')); setF({ current: '', next: '' }) } catch (e) { setMsg(e.data?.error === 'wrong_password' ? t('كلمة المرور الحالية غير صحيحة', 'Current password is wrong') : errText(e, t)) } }
  return <Drawer open={open} onClose={onClose} title={t('تغيير كلمة المرور', 'Change password')} footer={<Btn onClick={save}>{t('حفظ', 'Save')}</Btn>}>
    <div className="space-y-4"><Field label={t('الحالية', 'Current')}><Input type="password" dir="ltr" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field><Field label={t('الجديدة', 'New')} hint={t('١٠ أحرف على الأقل، حروف وأرقام', 'At least 10 chars, letters and digits')}><Input type="password" dir="ltr" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>{msg && <p className="text-sm text-choco">{msg}</p>}</div>
  </Drawer>
}

export default function AdminApp() {
  const { t, lang, setLang } = useStore(); const nav = useNavigate()
  const [me, setMe] = useState(undefined); const [menu, setMenu] = useState(false); const [pw, setPw] = useState(false)
  const accept = (j) => { setCsrf(j.csrf); setMe(j.admin) }
  useEffect(() => { document.title = 'Admin · Moda Sweets'; const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m); fetch('/api/admin/auth/session').then((r) => (r.ok ? r.json() : null)).then((j) => (j ? accept(j) : setMe(null))).catch(() => setMe(null)); return () => m.remove() }, [])
  if (me === undefined) return <div className="min-h-screen bg-cream"><Spinner /></div>
  if (!me) return <Login onIn={(j) => { accept(j); nav(j.admin.role === 'staff' ? '/admin/orders' : '/admin') }} />
  const logout = async () => { await aapi('/auth/logout', { method: 'POST' }).catch(() => {}); setMe(null) }
  const items = NAV.filter((n) => n[4].includes(me.role)); const isAdmin = me.role === 'admin'
  const sidebar = <nav className="flex flex-col h-full">
    <div className="px-5 py-5 flex items-center gap-3 border-b border-cream/10"><Logo height={40} link={false} /><div><p className="font-serif text-cream leading-none">Moda Sweets</p><p className="text-[10px] tracking-[.25em] text-gold mt-1">ADMIN</p></div></div>
    <div className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">{items.map(([p, a, e, ic]) => <NavLink key={p} end={p === ''} to={'/admin' + (p ? '/' + p : '')} onClick={() => setMenu(false)} className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${isActive ? 'bg-gold text-choco font-semibold' : 'text-cream/75 hover:bg-cream/5 hover:text-cream'}`}><span className="w-5 text-center">{ic}</span>{t(a, e)}</NavLink>)}</div>
    <div className="p-4 border-t border-cream/10 text-cream/80 text-xs space-y-2"><p className="truncate"><b className="text-cream">{me.name}</b> · <span className="text-gold">{me.role === 'admin' ? t('مدير', 'Admin') : t('موظف', 'Staff')}</span></p><p className="truncate text-cream/50" dir="ltr">{me.email}</p>
      <div className="flex flex-wrap gap-x-3 gap-y-1"><button onClick={() => setPw(true)} className="hover:text-gold">{t('كلمة المرور', 'Password')}</button><button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className="hover:text-gold">{lang === 'ar' ? 'EN' : 'ع'}</button><Link to="/" className="hover:text-gold">{t('المتجر', 'Store')} ↗</Link><button onClick={logout} className="hover:text-gold">{t('خروج', 'Sign out')}</button></div></div>
  </nav>
  return <AdminCtx.Provider value={{ me, isAdmin }}>
    <div className="min-h-screen bg-cream text-ink font-sans">
      <aside className="hidden lg:block fixed inset-y-0 start-0 w-64 bg-choco print:hidden">{sidebar}</aside>
      {menu && <div className="lg:hidden fixed inset-0 z-40 print:hidden"><div className="absolute inset-0 bg-choco/50" onClick={() => setMenu(false)} /><aside className="absolute inset-y-0 start-0 w-72 bg-choco animate-fadeUp">{sidebar}</aside></div>}
      <header className="lg:hidden sticky top-0 z-30 bg-choco text-cream flex items-center justify-between px-4 h-14 print:hidden"><button onClick={() => setMenu(true)} className="text-2xl w-10" aria-label="menu">☰</button><span className="font-serif">Moda <span className="text-gold">Admin</span></span><span className="w-10" /></header>
      <main className="lg:ps-64 print:ps-0"><div className="max-w-7xl mx-auto p-4 md:p-8 print:p-0">
        <Suspense fallback={<Spinner />}><Routes>
          <Route index element={isAdmin ? <Dashboard /> : <Navigate to="orders" replace />} />
          <Route path="orders" element={<Orders />} /><Route path="orders/:id" element={<OrderDetail />} />
          {isAdmin && <>
            <Route path="products" element={<Catalog tab="products" />} /><Route path="giftbox" element={<Catalog tab="giftbox" />} />
            <Route path="coupons" element={<Marketing tab="coupons" />} /><Route path="shipping" element={<Marketing tab="shipping" />} /><Route path="offers" element={<Marketing tab="offers" />} />
            <Route path="reviews" element={<People tab="reviews" />} /><Route path="customers" element={<People tab="customers" />} /><Route path="blog" element={<People tab="blog" />} /><Route path="admins" element={<People tab="admins" />} /><Route path="audit" element={<People tab="audit" />} />
          </>}
          <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/admin/orders'} replace />} />
        </Routes></Suspense>
      </div></main>
      <Password open={pw} onClose={() => setPw(false)} />
    </div>
  </AdminCtx.Provider>
}
