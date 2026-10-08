import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, egp } from '../store'

const FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5D4037"/><stop offset="1" stop-color="#3E2723"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="70" fill="#C9A86A" opacity=".25"/><text x="200" y="210" font-family="serif" font-size="28" fill="#D7A86E" text-anchor="middle">MODA</text></svg>')
export const Img = ({ src, alt, className = '' }) => <img src={src} alt={alt} loading="lazy" onError={(e) => { e.currentTarget.src = FALLBACK }} className={`object-cover ${className}`} />

export const Reveal = ({ children, className = '', delay = 0 }) => {
  const r = useRef(); const [v, setV] = useState(false)
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && (setV(true), o.disconnect()), { threshold: .12 }); o.observe(r.current); return () => o.disconnect() }, [])
  return <div ref={r} style={{ transitionDelay: delay + 'ms' }} className={`transition-all duration-700 ${v ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'} ${className}`}>{children}</div>
}

export const Stars = ({ n = 5, size = 'text-sm' }) => <span className={`text-gold ${size}`} aria-label={`${n} stars`}>{'★'.repeat(Math.round(n))}<span className="text-gold/30">{'★'.repeat(5 - Math.round(n))}</span></span>

export const Heart = ({ on }) => <svg viewBox="0 0 24 24" className="w-5 h-5" fill={on ? '#C9A86A' : 'none'} stroke={on ? '#C9A86A' : 'currentColor'} strokeWidth="1.6"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8.2 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 6 3.7 4.5 7.3C19.5 16.4 12 21 12 21z"/></svg>

export const SectionHead = ({ eyebrow, title, sub, center = true }) => (
  <Reveal className={`mb-10 md:mb-14 ${center ? 'text-center' : ''}`}>
    {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
    <h2 className="h-title">{title}</h2>
    <div className={`h-px w-16 bg-gold my-5 ${center ? 'mx-auto' : ''}`} />
    {sub && <p className="text-ink/70 max-w-2xl mx-auto leading-relaxed">{sub}</p>}
  </Reveal>
)

export function ProductCard({ p }) {
  const { t, lang, addToCart, wish, toggleWish } = useStore()
  return (
    <article className="group card overflow-hidden flex flex-col">
      <div className="relative aspect-square overflow-hidden bg-choco/5">
        <Link to={`/product/${p.id}`}><Img src={p.img} alt={t(p.name)} className="w-full h-full group-hover:scale-110 transition-transform duration-[1.2s]" /></Link>
        <div className="absolute top-3 start-3 flex flex-col gap-1.5">
          {p.pure && <span className="bg-choco text-gold text-[10px] tracking-widest px-2.5 py-1 rounded-full">MODA PURE</span>}
          {p.inStock === false && <span className="bg-white/95 text-red-700 text-[10px] font-bold px-2.5 py-1 rounded-full">{t('نفدت الكمية', 'Sold out')}</span>}
          {p.badge && t(p.badge) && <span className="bg-gold text-choco text-[10px] font-bold px-2.5 py-1 rounded-full">{t(p.badge)}</span>}
          {p.old && <span className="bg-caramel text-choco text-[10px] font-bold px-2.5 py-1 rounded-full">-{Math.round((1 - p.price / p.old) * 100)}%</span>}
        </div>
        <button onClick={() => toggleWish(p.id)} aria-label="wishlist" className="absolute top-3 end-3 w-10 h-10 rounded-full bg-white/90 backdrop-blur grid place-items-center text-choco hover:scale-110 transition"><Heart on={wish.includes(p.id)} /></button>
        {p.inStock !== false && <button onClick={() => addToCart({ id: p.id, name: p.name, price: p.price, img: p.img })} className="absolute bottom-0 inset-x-0 bg-choco/95 text-cream py-3 text-sm translate-y-full group-hover:translate-y-0 transition-transform duration-500 hidden md:block">{t('أضف إلى السلة', 'Add to cart')}</button>}
      </div>
      <div className="p-4 md:p-5 flex flex-col flex-1 text-center">
        <Stars n={p.rating} size="text-xs" />
        <Link to={`/product/${p.id}`} className="font-serif text-base md:text-lg text-choco mt-1 hover:text-gold transition line-clamp-1">{t(p.name)}</Link>
        <div className="mt-auto pt-2 flex items-center justify-center gap-2">
          <span className="font-semibold text-choco">{egp(p.price, lang)}</span>
          {p.old && <span className="text-xs text-ink/40 line-through">{egp(p.old, lang)}</span>}
        </div>
        <button disabled={p.inStock === false} onClick={() => addToCart({ id: p.id, name: p.name, price: p.price, img: p.img })} className="md:hidden mt-3 btn-primary !py-2 text-sm disabled:opacity-40">{p.inStock === false ? t('نفدت', 'Sold out') : t('أضف', 'Add')}</button>
      </div>
    </article>
  )
}

export const PageHero = ({ title, sub, img }) => (
  <section className="relative h-56 md:h-72 overflow-hidden">
    <Img src={img} alt="" className="absolute inset-0 w-full h-full" />
    <div className="absolute inset-0 bg-gradient-to-t from-choco via-choco/70 to-choco/40" />
    <div className="relative container-x h-full flex flex-col justify-center items-center text-center animate-fadeUp">
      <h1 className="font-serif text-4xl md:text-6xl text-cream">{title}</h1>
      {sub && <p className="text-caramel mt-3">{sub}</p>}
    </div>
  </section>
)
