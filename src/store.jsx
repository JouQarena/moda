import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { PRODUCTS } from './data'
import { computeTotals } from './lib/pricing'
import { api, cartPayload } from './lib/api'

const Ctx = createContext(null)
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const usePersist = (k, d) => { const [v, s] = useState(() => load(k, d)); useEffect(() => localStorage.setItem(k, JSON.stringify(v)), [k, v]); return [v, s] }

export function StoreProvider({ children }) {
  const [lang, setLang] = usePersist('moda_lang', 'ar')
  const [cart, setCart] = usePersist('moda_cart', [])
  const [wish, setWish] = usePersist('moda_wish', [])
  const [user, setUser] = useState(null)          // from server session (httpOnly cookie)
  const [authReady, setAuthReady] = useState(false)
  const [myOrdersRaw, setMyOrders] = usePersist('moda_my_orders', []) // {id,key} placed from this device (guest access)
  const myOrders = myOrdersRaw.filter((x) => typeof x === 'object')
  const [coupon, setCoupon] = usePersist('moda_coupon', '')
  const [areaId, setAreaId] = usePersist('moda_area', '')
  const [toast, setToast] = useState(null)
  const [cartOpen, setCartOpen] = useState(false)
  // Sign-in is a layer over the shop, not a page of its own: the store is always the first thing a
  // visitor sees, and even a bookmarked /#/login or /#/admin lands on the shop with the dialog open.
  const [authOpen, setAuthOpen] = useState(false)
  const [authNext, setAuthNext] = useState(null)
  const openAuth = (next = null) => { setAuthNext(next); setAuthOpen(true) }

  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr' }, [lang])
  const t = useCallback((o, en) => (typeof o === 'string' ? (lang === 'ar' ? o : en) : o?.[lang]), [lang])
  const notify = (m) => { setToast(m); clearTimeout(window.__tt); window.__tt = setTimeout(() => setToast(null), 2500) }

  // cart item: { key, id, name{ar,en}, price, img, qty, meta }
  const addToCart = (item, qty = 1) => {
    const key = item.key || item.id + (item.filling ? ':' + item.filling : '')
    setCart((c) => { const f = c.find((i) => i.key === key); return f ? c.map((i) => i.key === key ? { ...i, qty: i.qty + qty } : i) : [...c, { ...item, key, qty }] })
    notify(t('تمت الإضافة إلى السلة ✓', 'Added to cart ✓')); setCartOpen(true)
  }
  const setQty = (key, qty) => setCart((c) => qty <= 0 ? c.filter((i) => i.key !== key) : c.map((i) => i.key === key ? { ...i, qty } : i))
  const toggleWish = (id) => { const has = wish.includes(id); const next = has ? wish.filter((x) => x !== id) : [...wish, id]; setWish(next); if (user) api('/account/wishlist', { method: 'PUT', body: { wishlist: next } }).catch(() => {}); notify(has ? t('أزيل من المفضلة', 'Removed from wishlist') : t('أضيف إلى المفضلة ♥', 'Saved to wishlist ♥')) }
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const count = cart.reduce((s, i) => s + i.qty, 0)
  const product = (id) => PRODUCTS.find((p) => p.id === id)

  const clearCart = () => setCart([])
  // Replace a line (used when editing a custom gift box); merges if the new config already exists
  const updateCartItem = (oldKey, item) => setCart((c) => { const old = c.find((i) => i.key === oldKey); const rest = c.filter((i) => i.key !== oldKey); const dup = rest.find((i) => i.key === item.key); return dup ? rest.map((i) => i.key === item.key ? { ...i, qty: i.qty + (old?.qty || 1) } : i) : [...rest, { ...item, qty: old?.qty || 1 }] })
  const rememberOrder = (id, key) => setMyOrders((x) => [{ id, key }, ...x.filter((y) => y.id !== id)].slice(0, 50))
  const orderKey = (id) => myOrders.find((x) => x.id === id)?.key

  // ── Auth (NextAuth-like API: session / signIn / signOut) ──
  const refreshSession = useCallback(async () => {
    const s = await api('/auth/session').catch(() => ({}))
    setUser(s.user || null); setAuthReady(true)
    if (s.user) { // merge guest wishlist into account
      const { wishlist: server } = await api('/account/wishlist').catch(() => ({ wishlist: [] }))
      const local = JSON.parse(localStorage.getItem('moda_wish') || '[]'); const merged = [...new Set([...server, ...local])]
      setWish(merged); if (merged.length !== server.length) api('/account/wishlist', { method: 'PUT', body: { wishlist: merged } }).catch(() => {})
    }
    return s.user
  }, [])
  useEffect(() => { refreshSession() }, [refreshSession])
  const signIn = async (provider, data = {}) => {
    const path = { credentials: '/auth/signin/credentials', register: '/auth/register' }[provider]
    const r = await api(path, { method: 'POST', body: data }); await refreshSession(); return r
  }
  const signOut = async () => { await api('/auth/signout', { method: 'POST' }).catch(() => {}); setUser(null); setWish([]) }

  // Client-side quote uses the SAME rules as the server (src/lib/pricing.js); server re-validates on order.
  const q = computeTotals({ items: cart, coupon, areaId })
  // Coupons live on the server (admin-managed) → when one is set, use the authoritative server quote.
  const [sq, setSq] = useState(null)
  useEffect(() => {
    if (!coupon || !cart.length) { setSq(null); return }
    const tm = setTimeout(() => { api('/quote', { method: 'POST', body: { items: cartPayload(cart), coupon, areaId } }).then(setSq).catch(() => setSq(null)) }, 300)
    return () => clearTimeout(tm)
  }, [coupon, areaId, JSON.stringify(cartPayload(cart))])
  const base = q.error ? { subtotal, discount: 0, shipping: 0, total: subtotal, remainingForFree: 0 } : q
  const quote = coupon && sq && !sq.error ? { ...sq, couponError: sq.couponError || (sq.coupon ? null : { ok: false, error: 'invalid' }) } : base

  return <Ctx.Provider value={{ lang, setLang, t, cart, addToCart, setQty, subtotal, count, wish, toggleWish, user, setUser, authReady, signIn, signOut, refreshSession, orderKey, myOrders, rememberOrder, clearCart, updateCartItem, coupon, setCoupon, areaId, setAreaId, quote, toast, notify, cartOpen, setCartOpen, product, authOpen, authNext, openAuth, closeAuth: () => setAuthOpen(false) }}>{children}</Ctx.Provider>
}
export const useStore = () => useContext(Ctx)
export const egp = (n, lang) => lang === 'ar' ? `${n.toLocaleString('ar-EG')} ج.م` : `${n.toLocaleString('en-US')} EGP`
