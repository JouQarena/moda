import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import { useParams, Link } from 'react-router-dom'
import { useStore, egp } from '../store'
import { PRODUCTS, FILLINGS, IMG } from '../data'
import { Img, Stars, Heart, ProductCard, SectionHead } from '../components/ui'
import Seo from '../components/Seo'


export default function Product() {
  const { id } = useParams()
  const { t, lang, addToCart, wish, toggleWish, notify } = useStore()
  const p = PRODUCTS.find((x) => x.id === id && x.visible !== false)
  const [qty, setQty] = useState(1); const [fill, setFill] = useState(p?.fillings[0]); const [img, setImg] = useState(0); const [tab, setTab] = useState('desc')
  const [reviews, setReviews] = useState([]); const [sent, setSent] = useState(false); const [rvErr, setRvErr] = useState(null)
  const [rv, setRv] = useState({ n: '', s: 5, c: '', website: '' })
  useEffect(() => { setSent(false); api(`/products/${encodeURIComponent(id)}/reviews`).then((r) => setReviews(r.reviews)).catch(() => setReviews([])) }, [id])
  if (!p) return <div className="container-x py-32 text-center"><p className="font-serif text-3xl text-choco">{t('المنتج غير موجود', 'Product not found')}</p><Link to="/shop" className="btn-primary mt-6">{t('العودة للمتجر', 'Back to shop')}</Link></div>
  const gallery = p.images?.length ? p.images : [p.img, IMG.box, IMG.pieces]
  const soldOut = p.inStock === false
  const f = FILLINGS.find((x) => x.id === fill)
  const submit = async (e) => {
    e.preventDefault(); setRvErr(null)
    try { await api(`/products/${encodeURIComponent(id)}/reviews`, { method: 'POST', body: { name: rv.n, stars: rv.s, comment: rv.c, website: rv.website } }); setSent(true); setRv({ n: '', s: 5, c: '', website: '' }); notify(t('شكراً! سيظهر تقييمك بعد المراجعة', 'Thanks! Your review will appear after moderation')) }
    catch (x) { setRvErr(x.status === 429 ? t('محاولات كثيرة، حاول لاحقاً', 'Too many reviews, try later') : t('تأكد من الاسم والتعليق (٥ أحرف على الأقل)', 'Check your name and comment (min 5 chars)')) }
  }
  return (
    <>
      <Seo title={t(p.name.ar, p.name.en)} description={t(p.desc.ar, p.desc.en).slice(0, 155)} image={gallery[0]}
           jsonLd={{ '@context': 'https://schema.org', '@type': 'Product', name: p.name.en || p.name.ar,
                     image: gallery, description: (p.desc.en || p.desc.ar || '').slice(0, 300),
                     brand: { '@type': 'Brand', name: 'Moda Sweets' },
                     offers: { '@type': 'Offer', price: p.price, priceCurrency: 'EGP', availability: soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' },
                     ...(p.rating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviews || 1 } } : {}) }} />
      <nav className="container-x py-5 text-xs text-ink/50" aria-label="breadcrumb"><Link to="/">{t('الرئيسية', 'Home')}</Link> / <Link to="/shop">{t('المتجر', 'Shop')}</Link> / <span className="text-choco">{t(p.name)}</span></nav>
      <section className="container-x grid md:grid-cols-2 gap-10 lg:gap-16 pb-14" itemScope itemType="https://schema.org/Product">
        <div>
          <div className="relative rounded-3xl overflow-hidden bg-white aspect-square"><Img src={gallery[img]} alt={t(p.name)} className="w-full h-full animate-fadeUp" key={img} />{p.pure && <span className="absolute top-4 start-4 bg-choco text-gold text-xs tracking-widest px-3 py-1.5 rounded-full">MODA PURE</span>}</div>
          <div className="flex gap-3 mt-4">{gallery.map((g, i) => <button key={i} onClick={() => setImg(i)} className={`w-20 h-20 rounded-2xl overflow-hidden border-2 transition ${img === i ? 'border-gold' : 'border-transparent opacity-60'}`}><Img src={g} alt="" className="w-full h-full" /></button>)}</div>
        </div>
        <div className="animate-fadeUp">
          <div className="flex items-center gap-2"><Stars n={p.rating} /><span className="text-xs text-ink/50">({p.reviews + reviews.length} {t('تقييم', 'reviews')})</span></div>
          <h1 className="font-serif text-4xl md:text-5xl text-choco mt-3" itemProp="name">{t(p.name)}</h1>
          <div className="flex items-baseline gap-3 mt-4"><span className="text-3xl text-gold font-semibold">{egp(p.price, lang)}</span>{p.old && <span className="line-through text-ink/40">{egp(p.old, lang)}</span>}{soldOut ? <span className="text-xs px-2.5 py-1 rounded-full bg-red-50 text-red-700">{t('نفدت الكمية', 'Sold out')}</span> : p.lowStock ? <span className="text-xs px-2.5 py-1 rounded-full bg-caramel/20 text-choco">{t(`متبقي ${p.lowStock} فقط`, `Only ${p.lowStock} left`)}</span> : null}<span className="text-xs text-ink/50">/ {p.cat.includes('box') ? t('علبة', 'box') : t('قطعة', 'piece')} · {p.weight}</span></div>
          <p className="mt-5 text-ink/70 leading-relaxed" itemProp="description">{t(p.desc)}</p>
          {p.fillings.length > 0 && <div className="mt-7"><p className="text-sm font-semibold text-choco mb-3">{t('اختر الحشوة', 'Choose filling')}: <span className="text-gold font-normal">{t(f)}</span></p>
            <div className="flex flex-wrap gap-2">{p.fillings.map((fid) => { const x = FILLINGS.find((y) => y.id === fid); return <button key={fid} onClick={() => setFill(fid)} className={`px-4 py-2 rounded-full text-sm border transition ${fill === fid ? 'bg-choco text-cream border-choco' : 'border-choco/20 hover:border-gold'}`}>{t(x)}</button> })}</div></div>}
          <div className="flex gap-3 mt-8">
            <div className="flex items-center border border-choco/20 rounded-full bg-white"><button onClick={() => setQty(Math.max(1, qty - 1))} className="w-11 h-12 text-lg">−</button><span className="w-8 text-center font-semibold">{qty}</span><button onClick={() => setQty(qty + 1)} className="w-11 h-12 text-lg">+</button></div>
            <button onClick={() => addToCart({ id: p.id, name: f ? { ar: `${p.name.ar} – ${f.ar}`, en: `${p.name.en} – ${f.en}` } : p.name, price: p.price, img: p.img, filling: fill }, qty)} disabled={soldOut} className="btn-primary flex-1 disabled:opacity-50 disabled:pointer-events-none">{soldOut ? t('نفدت الكمية', 'Sold out') : <>{t('أضف إلى السلة', 'Add to Cart')} · {egp(p.price * qty, lang)}</>}</button>
            <button onClick={() => toggleWish(p.id)} className="w-12 h-12 rounded-full border border-choco/20 grid place-items-center text-choco hover:border-gold shrink-0" aria-label="wishlist"><Heart on={wish.includes(p.id)} /></button>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-ink/70">
            <div className="bg-white rounded-2xl p-3">✋<br />{t('صنع يدوي', 'Handmade')}</div><div className="bg-white rounded-2xl p-3">❄️<br />{t('تغليف عازل', 'Ice box')}</div><div className="bg-white rounded-2xl p-3">🚚<br />{t('القاهرة ٢٤-٤٨ ساعة', 'Cairo 24-48h')}</div>
          </div>
          <div className="mt-8 border-t border-choco/10">
            <div className="flex gap-6 text-sm">{[['desc', 'التفاصيل', 'Details'], ['allergen', 'مسببات الحساسية', 'Allergens'], ['ship', 'التوصيل', 'Delivery']].map(([k, a, e]) => <button key={k} onClick={() => setTab(k)} className={`py-4 border-b-2 transition ${tab === k ? 'border-gold text-choco' : 'border-transparent text-ink/50'}`}>{t(a, e)}</button>)}</div>
            <div className="text-sm text-ink/70 leading-relaxed py-2">
              {tab === 'desc' && <p>{t('مصنوعة يدوياً من شوكولاتة كوفرتور بلجيكية. تُحفظ في مكان بارد وجاف (١٦-١٨°م). صالحة لمدة ٣ أسابيع.', 'Handmade from Belgian couverture. Store in a cool, dry place (16-18°C). Best within 3 weeks.')}</p>}
              {tab === 'allergen' && <p>⚠️ {t(p.allergens)}</p>}
              {tab === 'ship' && <p>{t('التوصيل داخل القاهرة فقط خلال ٢٤-٤٨ ساعة. مجاني للطلبات فوق ١٠٠٠ ج.م. يتم شحن كل الطلبات في صندوق عازل مع ثلج للحفاظ على الشوكولاتة من الحرارة.', 'Cairo-only delivery within 24-48h. Free over 1000 EGP. All orders ship in an insulated ice box to protect from heat.')}</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-10 grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <h2 className="font-serif text-3xl text-choco mb-6">{t('تقييمات العملاء', 'Customer Reviews')}</h2>
          <div className="space-y-4">{reviews.length === 0 && <p className="text-sm text-ink/50">{t('كن أول من يقيّم هذا المنتج', 'Be the first to review this product')}</p>}{reviews.map((r) => <div key={r.id} className="card p-5"><div className="flex justify-between"><b className="text-choco">{r.name}</b><Stars n={r.stars} /></div><p className="text-sm text-ink/70 mt-2">{r.comment}</p></div>)}</div>
        </div>
        <form onSubmit={submit} className="card p-6 h-fit space-y-3">
          <h3 className="font-serif text-xl text-choco">{t('اكتب تقييمك', 'Write a review')}</h3>
          <div className="flex gap-1 text-2xl">{[1, 2, 3, 4, 5].map((s) => <button type="button" key={s} onClick={() => setRv({ ...rv, s })} className={s <= rv.s ? 'text-gold' : 'text-gold/30'}>★</button>)}</div>
          <input required className="input" placeholder={t('اسمك', 'Your name')} value={rv.n} onChange={(e) => setRv({ ...rv, n: e.target.value })} />
          <textarea required rows="3" className="input" placeholder={t('تعليقك', 'Your comment')} value={rv.c} onChange={(e) => setRv({ ...rv, c: e.target.value })} />
          <input tabIndex="-1" autoComplete="off" className="hidden" value={rv.website} onChange={(e) => setRv({ ...rv, website: e.target.value })} aria-hidden="true" />
          {rvErr && <p className="text-xs text-red-700">{rvErr}</p>}{sent && <p className="text-xs text-green-700">{t('تم الإرسال — بانتظار المراجعة', 'Submitted — awaiting moderation')}</p>}
          <button className="btn-primary w-full">{t('إرسال', 'Submit')}</button>
        </form>
      </section>

      <section className="container-x py-14">
        <SectionHead title={t('قد يعجبك أيضاً', 'You may also like')} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-7">{PRODUCTS.filter((x) => x.id !== p.id && x.visible !== false).slice(0, 4).map((x) => <ProductCard key={x.id} p={x} />)}</div>
      </section>
    </>
  )
}
