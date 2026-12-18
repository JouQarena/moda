import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useStore, egp } from '../store'
import AuthModal from './AuthModal'
import { Img, Heart } from './ui'
import { SITE, socials, waLink, telLink, hasAddress, loc } from '../lib/site'
import { tr } from '../i18n'
// UI convenience only — the server enforces roles on every /api/admin request
const isTeam = (u) => ['admin', 'staff'].includes(u?.role)
import { FREE_SHIP } from '../lib/pricing'

const NAV = [['/', 'الرئيسية', 'Home'], ['/shop', 'المتجر', 'Shop'], ['/gift-builder', 'صمم هديتك', 'Gift Builder'], ['/offers', 'العروض', 'Offers'], ['/about', 'قصتنا', 'Our Story'], ['/blog', 'المدونة', 'Blog'], ['/contact', 'تواصل', 'Contact']]

import Logo from './Logo'

function Header() {
  const { t, lang, setLang, count, setCartOpen, wish, user, openAuth } = useStore()
  const [open, setOpen] = useState(false); const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => { const f = () => setScrolled(window.scrollY > 20); window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f) }, [])
  const icon = 'w-10 h-10 grid place-items-center rounded-full hover:text-gold transition relative text-choco'
  return (
    <>
      <div className="bg-choco text-caramel text-xs text-center py-2 px-4">{t(`توصيل مجاني للطلبات فوق ${FREE_SHIP} ج.م، التوصيل داخل القاهرة فقط`, `Free delivery over ${FREE_SHIP} EGP, delivering within Cairo only`)}</div>
      <header className={`sticky top-0 z-40 transition-colors duration-300 ${scrolled ? 'bg-cream/95 backdrop-blur shadow-sm' : 'bg-cream'}`}>
        <div className="container-x grid grid-cols-3 items-center h-20 md:h-24">
          <div className="flex items-center gap-1">
            <button className={`${icon} lg:hidden`} onClick={() => setOpen(true)} aria-label="menu"><svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>
            <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} className="text-xs font-semibold border border-choco/20 rounded-full px-3 py-1.5 hover:border-gold hover:text-gold transition text-choco">{lang === 'ar' ? 'EN' : 'عربي'}</button>
          </div>
          <div className="justify-self-center"><Logo height={scrolled ? 56 : 72} priority className="transition-opacity duration-300" /></div>
          <div className="flex items-center justify-self-end">
            {isTeam(user) && <Link to="/admin" className="hidden sm:inline-flex items-center gap-1 me-1 text-[11px] font-semibold bg-choco text-gold rounded-full px-3 py-1.5 hover:bg-gold hover:text-choco transition">⚙ {t('لوحة الإدارة', 'Admin Dashboard')}</Link>}
            {user ? <Link to="/account" className={`${icon} hidden sm:grid`} aria-label="account"><svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg></Link>
              : <button onClick={() => openAuth()} className={`${icon} hidden sm:grid`} aria-label="sign in"><svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg></button>}
            <Link to="/wishlist" className={icon} aria-label="wishlist"><Heart />{wish.length > 0 && <span className="absolute top-1 end-1 w-4 h-4 bg-gold text-[10px] rounded-full grid place-items-center text-choco font-bold">{wish.length}</span>}</Link>
            <button onClick={() => setCartOpen(true)} className={icon} aria-label="cart"><svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>{count > 0 && <span className="absolute top-1 end-1 w-4 h-4 bg-choco text-[10px] rounded-full grid place-items-center text-cream">{count}</span>}</button>
          </div>
        </div>
        <nav className="hidden lg:flex justify-center gap-9 text-sm border-t border-choco/10 py-3" aria-label="main">
          {NAV.map(([to, ar, en]) => <NavLink key={to} to={to} end className={({ isActive }) => `relative py-1 transition hover:text-gold after:absolute after:-bottom-0.5 after:start-0 after:h-px after:bg-gold after:transition ${isActive ? 'text-gold after:w-full' : 'text-choco after:w-0 hover:after:w-full'}`}>{t(ar, en)}</NavLink>)}
        </nav>
      </header>
      <AuthModal />
      <div className={`fixed inset-0 z-50 lg:hidden transition ${open ? 'visible' : 'invisible'}`}>
        <div className={`absolute inset-0 bg-choco/50 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} aria-hidden="true" />
        <aside className={`absolute top-0 bottom-0 start-0 w-80 max-w-[85%] bg-cream p-6 transition-transform duration-500 ${open ? 'translate-x-0' : lang === 'ar' ? 'translate-x-full' : '-translate-x-full'}`}>
          <div className="flex justify-between items-center mb-8"><Logo height={56} /><button onClick={() => setOpen(false)} className="text-2xl text-choco">×</button></div>
          {[...NAV, ...(user ? [['/account', 'حسابي', 'My Account']] : []), ...(isTeam(user) ? [['/admin', 'لوحة الإدارة', 'Admin Dashboard']] : []), ['/track', 'تتبع الطلب', 'Track Order']].map(([to, ar, en]) => <NavLink key={to} to={to} end className={({ isActive }) => `block py-3 border-b border-choco/10 font-serif text-lg ${isActive ? 'text-gold' : 'text-choco'}`}>{t(ar, en)}</NavLink>)}
          {!user && <button onClick={() => { setOpen(false); openAuth() }} className="block w-full text-start py-3 border-b border-choco/10 font-serif text-lg text-gold">{t('دخول / إنشاء حساب', 'Sign in / Register')}</button>}
        </aside>
      </div>
    </>
  )
}

function CartDrawer() {
  const { t, lang, cart, setQty, subtotal, cartOpen, setCartOpen, quote } = useStore()
  const left = quote.remainingForFree ?? Math.max(0, FREE_SHIP - subtotal)
  return (
    <div className={`fixed inset-0 z-50 transition ${cartOpen ? 'visible' : 'invisible'}`}>
      <div className={`absolute inset-0 bg-choco/50 transition-opacity duration-500 ${cartOpen ? 'opacity-100' : 'opacity-0'}`} onClick={() => setCartOpen(false)} aria-hidden="true" />
      <aside className={`absolute top-0 bottom-0 end-0 w-[420px] max-w-full bg-cream flex flex-col transition-transform duration-500 ${cartOpen ? 'translate-x-0' : lang === 'ar' ? '-translate-x-full' : 'translate-x-full'}`}>
        <div className="flex justify-between items-center p-5 border-b border-choco/10"><h3 className="font-serif text-2xl text-choco">{t('سلة التسوق', 'Your Cart')}</h3><button onClick={() => setCartOpen(false)} className="text-3xl text-choco leading-none">×</button></div>
        <div className="px-5 py-3 bg-white/60">
          <p className="text-xs text-choco mb-2">{left > 0 ? t(`أضف ${left} ج.م للحصول على توصيل مجاني`, `Add ${left} EGP for free delivery`) : t('حصلت على توصيل مجاني!', 'You unlocked free delivery!')}</p>
          <div className="h-1.5 bg-choco/10 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-caramel to-gold" style={{ width: Math.min(100, (FREE_SHIP - left) / FREE_SHIP * 100) + '%' }} /></div>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 && <div className="text-center py-16 text-ink/50"><div className="text-5xl mb-3">🍫</div>{t('سلتك فارغة', 'Your cart is empty')}</div>}
          {cart.map((i) => (
            <div key={i.key} className="flex gap-3">
              <Img src={i.img} alt="" className="w-20 h-20 rounded-xl" />
              <div className="flex-1 min-w-0">
                <p className="font-serif text-choco truncate">{t(i.name)}</p>
                {i.meta && <p className="text-xs text-ink/50 truncate">{t(i.meta)}</p>}
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center border border-choco/20 rounded-full text-sm"><button className="w-7 h-7" onClick={() => setQty(i.key, i.qty - 1)}>−</button><span className="w-6 text-center">{i.qty}</span><button className="w-7 h-7" onClick={() => setQty(i.key, i.qty + 1)}>+</button></div>
                  <span className="text-sm font-semibold text-choco">{egp(i.price * i.qty, lang)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        {cart.length > 0 && <div className="p-5 border-t border-choco/10 space-y-3">
          <div className="flex justify-between font-semibold text-choco"><span>{t('المجموع', 'Subtotal')}</span><span>{egp(subtotal, lang)}</span></div>
          {quote.offerDiscount > 0 && <div className="flex justify-between text-sm text-green-700"><span>{t('خصم العروض', 'Offer discount')}</span><span>−{egp(quote.offerDiscount, lang)}</span></div>}
          {quote.discount > 0 && <div className="flex justify-between text-sm text-green-700"><span>{t('خصم', 'Discount')} ({quote.coupon})</span><span>−{egp(quote.discount, lang)}</span></div>}
          <p className="text-[11px] text-ink/50">❄️ {t('نغلف طلبك في صندوق عازل (Ice box) للحفاظ على الشوكولاتة', 'Shipped in an insulated ice box to protect your chocolate')}</p>
          <Link to="/cart" onClick={() => setCartOpen(false)} className="btn-outline w-full">{t('عرض السلة', 'View Cart')}</Link>
          <Link to="/checkout" onClick={() => setCartOpen(false)} className="btn-primary w-full">{t('إتمام الطلب', 'Checkout')}</Link>
        </div>}
      </aside>
    </div>
  )
}

function Footer() {
  const { t, lang } = useStore()
  const [mail, setMail] = useState(''); const [ok, setOk] = useState(false)
  const col = (title, links) => <div><h4 className="font-serif text-lg text-gold mb-4">{title}</h4><ul className="space-y-2 text-sm text-cream/70">{links.map(([to, ar, en]) => <li key={to}><Link to={to} className="hover:text-gold transition">{t(ar, en)}</Link></li>)}</ul></div>
  return (
    <footer className="bg-choco text-cream mt-24">
      <div className="container-x py-14 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div><Logo variant="full" height={150} /><p className="text-sm text-cream/70 mt-5 leading-relaxed">{t('شوكولاتة فاخرة مصنوعة يدوياً ١٠٠٪ في القاهرة، بسعر يليق بك.', '100% handmade luxury chocolate from Cairo, at a price that feels right.')}</p>
          <ul className="mt-5 space-y-1.5 text-sm text-cream/70">
            {hasAddress() && <li>📍 {loc(SITE.address, lang)}</li>}
            {SITE.phone && <li>📞 <a href={telLink()} dir="ltr" className="hover:text-gold">{SITE.phone}</a></li>}
            {SITE.email && <li>✉️ <a href={`mailto:${SITE.email}`} className="hover:text-gold">{SITE.email}</a></li>}
          </ul>
          <div className="flex gap-3 mt-5">{[...socials().map(([k, h]) => [{ instagram: 'IG', facebook: 'FB', tiktok: 'TT' }[k], h]), ...(SITE.whatsapp ? [['WA', waLink()]] : [])].map(([l, h]) => <a key={l} href={h} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-full border border-gold/40 grid place-items-center text-xs text-gold hover:bg-gold hover:text-choco transition">{l}</a>)}</div>
        </div>
        {col(t('تسوق', 'Shop'), [['/shop', 'كل المنتجات', 'All Products'], ['/gift-builder', 'صمم هديتك', 'Gift Builder'], ['/offers', 'العروض', 'Offers'], ['/track', 'تتبع الطلب', 'Track Order']])}
        {col(t('معلومات', 'Info'), [['/about', 'قصتنا', 'Our Story'], ['/policy/returns', 'سياسة الاسترجاع', 'Return Policy'], ['/policy/terms', 'شروط الاستخدام', 'Terms of Use'], ['/policy/privacy', 'سياسة الخصوصية', 'Privacy Policy']])}
        <div><h4 className="font-serif text-lg text-gold mb-4">{t('النشرة البريدية', 'Newsletter')}</h4><p className="text-sm text-cream/70 mb-3">{t('خصم ١٠٪ على أول طلب', '10% off your first order')}</p>
          {ok ? <p className="text-caramel text-sm">{t('شكراً! كودك: MODA10', 'Thank you! Your code: MODA10')}</p> :
          <form onSubmit={(e) => { e.preventDefault(); mail && setOk(true) }} className="flex bg-cream/10 rounded-full p-1"><input type="email" required value={mail} onChange={(e) => setMail(e.target.value)} placeholder={t('بريدك الإلكتروني', 'Your email')} aria-label={t('بريدك الإلكتروني', 'Your email')} className="bg-transparent flex-1 px-4 text-sm rounded-full focus-visible:ring-2 focus-visible:ring-gold/60 placeholder:text-cream/40 min-w-0" /><button className="bg-gold text-choco rounded-full px-4 py-2 text-sm font-semibold">{t('اشترك', 'Join')}</button></form>}
        </div>
      </div>
      <div className="border-t border-cream/10 py-5 text-center text-xs text-cream/50">© 2026 Moda Sweets · {t('صُنع بحب في القاهرة', 'Handmade with love in Cairo')}
        {/* Developer credit — gold (#C9A86A) on chocolate (#3E2723) ≈ 6:1 contrast; number isolated LTR so it never flips in RTL */}
        <p className="mt-1.5 text-[11px] text-gold">{tr(lang, 'footer.credit')} · <a href={`tel:${tr(lang, 'footer.creditTel')}`} dir="ltr" className="inline-block [unicode-bidi:isolate] hover:underline underline-offset-2">{tr(lang, 'footer.creditPhone')}</a></p>
        {/* Second contact line: Youssef's own number, published here with his consent. Footer only. */}
        <p className="mt-1 text-[11px] text-gold">{t('للتواصل', 'Contact')}: <a href="tel:+201132694653" dir="ltr" className="inline-block [unicode-bidi:isolate] hover:underline underline-offset-2">01132694653</a></p>
      </div>
    </footer>
  )
}

export default function Layout({ children }) {
  const { t, toast } = useStore()
  return (
    <div className="min-h-screen flex flex-col">
      <Header /><CartDrawer />
      <main className="flex-1">{children}</main>
      <Footer />
      {SITE.whatsapp && <a href={waLink('مرحباً مودا شوكليت، أود الطلب')} target="_blank" rel="noreferrer" aria-label="WhatsApp"
        className="fixed bottom-5 end-5 z-40 w-14 h-14 rounded-full bg-[#25D366] grid place-items-center shadow-xl hover:opacity-90 transition group">
        <svg viewBox="0 0 32 32" className="w-7 h-7 fill-white relative"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7c-2 0-4-.6-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.200 1.200 0 0 0-.9.4 3.700 3.700 0 0 0-1.100 2.700c0 1.600 1.200 3.100 1.300 3.300.2.200 2.300 3.500 5.500 4.900 2.100.9 2.900 1 3.900.8.600-.1 1.900-.8 2.200-1.500.3-.7.3-1.400.2-1.500-.1-.2-.3-.3-.6-.4z"/></svg>
        <span className="absolute end-16 bg-white text-choco text-xs px-3 py-1.5 rounded-full shadow whitespace-nowrap opacity-0 group-hover:opacity-100 transition">{t('اطلب عبر واتساب', 'Order on WhatsApp')}</span>
      </a>}
      <div className={`fixed bottom-24 inset-x-0 mx-auto w-fit max-w-[92%] z-50 bg-choco text-cream px-6 py-3 rounded-full shadow-2xl text-sm transition duration-300 ${toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>{toast}</div>
    </div>
  )
}
