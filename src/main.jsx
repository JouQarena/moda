import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { StoreProvider } from './store'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import GiftBuilder from './pages/GiftBuilder'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import { OrderDone, MockPay, Track } from './pages/Order'
import Login, { Forgot, Reset } from './pages/Auth'
import Account from './pages/Account'
import { setCatalog } from './data'
import { setPricing } from './lib/pricing'
import { setSite } from './lib/site'
const AdminApp = lazy(() => import('./pages/admin/AdminApp'))
import { Wishlist } from './pages/Misc'
import { Offers, About, Blog, Post, Contact, Policy } from './pages/Content'

const Shop_ = () => (
  <Layout><Routes>
    <Route path="/" element={<Home />} /><Route path="/shop" element={<Shop />} /><Route path="/product/:id" element={<Product />} />
    <Route path="/gift-builder" element={<GiftBuilder />} /><Route path="/cart" element={<Cart />} /><Route path="/checkout" element={<Checkout />} />
    <Route path="/offers" element={<Offers />} /><Route path="/about" element={<About />} /><Route path="/blog" element={<Blog />} /><Route path="/blog/:slug" element={<Post />} />
    <Route path="/contact" element={<Contact />} /><Route path="/wishlist" element={<Wishlist />} /><Route path="/login" element={<Login />} /><Route path="/forgot" element={<Forgot />} /><Route path="/reset" element={<Reset />} /><Route path="/account" element={<Account />} /><Route path="/account/:tab" element={<Account />} /><Route path="/account/:tab/:id" element={<Account />} />
    <Route path="/order/:id" element={<OrderDone />} /><Route path="/pay/mock/:id" element={<MockPay />} /><Route path="/track" element={<Track />} /><Route path="/policy/:type" element={<Policy />} /><Route path="*" element={<Home />} />
  </Routes></Layout>
)
const Loading = () => <div className="min-h-screen grid place-items-center bg-cream"><span className="w-10 h-10 rounded-full border-4 border-gold/30 border-t-gold animate-spin" /></div>

// Live catalog (prices, stock, areas, box sizes edited in /admin) → hydrate shared modules, then render.
fetch('/api/catalog').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((c) => {
  if (c) { setCatalog(c); setPricing({ ...(c.shipping || {}), offers: c.offers || [] }); setSite({ ...(c.site || {}), payments: c.payments }) }
  ReactDOM.createRoot(document.getElementById('root')).render(
    <StoreProvider><HashRouter><Routes>
      <Route path="/admin/*" element={<Suspense fallback={<Loading />}><AdminApp /></Suspense>} />
      <Route path="*" element={<Shop_ />} />
    </Routes></HashRouter></StoreProvider>
  )
})
