import { useEffect, useState, lazy, Suspense } from 'react'
import { Routes, Route, NavLink, Navigate, useNavigate, Link } from 'react-router-dom'
import { useStore } from '../../store'
import Logo from '../../components/Logo'
import { AdminCtx, setCsrf, Spinner } from './kit'
import Dashboard from './Dashboard'
import { Orders, OrderDetail } from './Orders'
const Catalog = lazy(() => import('./Catalog'))
const Marketing = lazy(() => import('./Marketing'))
const People = lazy(() => import('./People'))
const Settings = lazy(() => import('./Settings'))

const NAV = [
  ['', 'لوحة التحكم', 'Dashboard', '◧', ['admin']], ['orders', 'الطلبات', 'Orders', '🧾', ['admin', 'staff']], ['products', 'المنتجات', 'Products', '🍫', ['admin']],
  ['giftbox', 'علب الهدايا', 'Gift box', '🎁', ['admin']], ['coupons', 'الكوبونات', 'Coupons', '🏷️', ['admin']], ['shipping', 'الشحن', 'Shipping', '🚚', ['admin']],
  ['offers', 'العروض والباقات', 'Offers & bundles', '◈', ['admin']], ['reviews', 'التقييمات', 'Reviews', '★', ['admin']], ['customers', 'العملاء', 'Customers', '👥', ['admin']],
  ['blog', 'المدونة', 'Blog', '✎', ['admin']], ['admins', 'المستخدمون', 'Admin users', '🔐', ['admin']], ['settings', 'الإعدادات', 'Settings', '⚙', ['admin']], ['audit', 'سجل التدقيق', 'Audit log', '📜', ['admin']],
]

// No separate admin login: the shared customer login form is used, and the server decides by role.
function Forbidden() {
  const { t, user } = useStore()
  return <div className="min-h-screen bg-cream grid place-items-center p-6 text-center"><div><p className="font-serif text-6xl text-gold">403</p><h1 className="font-serif text-2xl text-choco mt-3">{t('غير مصرح لك بالدخول', 'You don’t have access to this page')}</h1>
    <p className="text-sm text-ink/60 mt-2">{t('هذه الصفحة لفريق مودا فقط.', 'This page is for the Moda team only.')}</p><div className="flex gap-3 justify-center mt-6"><Link to={user ? '/account' : '/'} className="btn-primary">{user ? t('حسابي', 'My account') : t('الرئيسية', 'Home')}</Link></div></div></div>
}

export default function AdminApp() {
  const { t, lang, setLang, user, authReady, signOut } = useStore(); const nav = useNavigate()
  const [me, setMe] = useState(undefined); const [menu, setMenu] = useState(false)
  const accept = (j) => { setCsrf(j.csrf); setMe(j.admin) }
  useEffect(() => { document.title = 'Admin · Moda Sweets'; const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m); return () => m.remove() }, [])
  // Ask the SERVER (role re-checked every request): 200 → admin/staff, 403 → everyone else
  useEffect(() => { if (!authReady) return; setMe(undefined); fetch('/api/admin/auth/session').then((r) => (r.ok ? r.json() : null)).then((j) => (j ? accept(j) : setMe(null))).catch(() => setMe(null)) }, [authReady, user?.id])
  if (!authReady || me === undefined) return <div className="min-h-screen bg-cream"><Spinner /></div>
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (!me) return <Forbidden />
  const logout = async () => { await signOut(); nav('/') }
  const items = NAV.filter((n) => n[4].includes(me.role)); const isAdmin = me.role === 'admin'
  const sidebar = <nav className="flex flex-col h-full">
    <div className="px-5 py-5 flex items-center gap-3 border-b border-cream/10"><Logo height={40} link={false} /><div><p className="font-serif text-cream leading-none">Moda Sweets</p><p className="text-[10px] text-gold mt-1">ADMIN</p></div></div>
    <div className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">{items.map(([p, a, e, ic]) => <NavLink key={p} end={p === ''} to={'/admin' + (p ? '/' + p : '')} onClick={() => setMenu(false)} className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${isActive ? 'bg-gold text-choco font-semibold' : 'text-cream/75 hover:bg-cream/5 hover:text-cream'}`}><span className="w-5 text-center">{ic}</span>{t(a, e)}</NavLink>)}</div>
    <div className="p-4 border-t border-cream/10 text-cream/80 text-xs space-y-2"><p className="truncate"><b className="text-cream">{me.name}</b> · <span className="text-gold">{me.role === 'admin' ? t('مدير', 'Admin') : t('موظف', 'Staff')}</span></p><p className="truncate text-cream/50" dir="ltr">{me.email}</p>
      <div className="flex flex-wrap gap-x-3 gap-y-1"><Link to="/account/profile" className="hover:text-gold">{t('حسابي', 'My account')}</Link><button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className="hover:text-gold">{lang === 'ar' ? 'EN' : 'ع'}</button><Link to="/" className="hover:text-gold">{t('المتجر', 'Store')} ↗</Link><button onClick={logout} className="hover:text-gold">{t('خروج', 'Sign out')}</button></div></div>
  </nav>
  return <AdminCtx.Provider value={{ me, isAdmin }}>
    <div className="min-h-screen bg-cream text-ink font-sans">
      <aside className="hidden lg:block fixed inset-y-0 start-0 w-64 bg-choco print:hidden">{sidebar}</aside>
      {menu && <div className="lg:hidden fixed inset-0 z-40 print:hidden"><div className="absolute inset-0 bg-choco/50" onClick={() => setMenu(false)} aria-hidden="true" /><aside className="absolute inset-y-0 start-0 w-72 bg-choco animate-fadeUp">{sidebar}</aside></div>}
      <header className="lg:hidden sticky top-0 z-30 bg-choco text-cream flex items-center justify-between px-4 h-14 print:hidden"><button onClick={() => setMenu(true)} className="text-2xl w-10" aria-label="menu">☰</button><span className="font-serif">Moda <span className="text-gold">Admin</span></span><span className="w-10" /></header>
      <main className="lg:ps-64 print:ps-0"><div className="max-w-7xl mx-auto p-4 md:p-8 print:p-0">
        <Suspense fallback={<Spinner />}><Routes>
          <Route index element={isAdmin ? <Dashboard /> : <Navigate to="orders" replace />} />
          <Route path="orders" element={<Orders />} /><Route path="orders/:id" element={<OrderDetail />} />
          {isAdmin && <>
            <Route path="products" element={<Catalog tab="products" />} /><Route path="giftbox" element={<Catalog tab="giftbox" />} />
            <Route path="coupons" element={<Marketing tab="coupons" />} /><Route path="shipping" element={<Marketing tab="shipping" />} /><Route path="offers" element={<Marketing tab="offers" />} />
            <Route path="reviews" element={<People tab="reviews" />} /><Route path="customers" element={<People tab="customers" />} /><Route path="blog" element={<People tab="blog" />} /><Route path="admins" element={<People tab="admins" />} /><Route path="audit" element={<People tab="audit" />} /><Route path="settings" element={<Settings />} />
          </>}
          <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/admin/orders'} replace />} />
        </Routes></Suspense>
      </div></main>
    </div>
  </AdminCtx.Provider>
}
