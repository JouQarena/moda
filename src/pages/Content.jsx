import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams, Navigate } from 'react-router-dom'
import { useStore, egp } from '../store'
import { PRODUCTS, IMG } from '../data'
import { Img, PageHero, Reveal, SectionHead, ProductCard } from '../components/ui'
import Seo from '../components/Seo'
import PortableText, { headingsOf } from '../components/PortableText'
import { useContent } from '../lib/useContent'
import { getOffers, getBundles, getPosts, getPost, getPolicy, getAbout, getSettings } from '../lib/content'
import { api } from '../lib/api'

const L = (t, x) => (x == null ? '' : typeof x === 'string' ? x : t(x))
const Skeleton = ({ className = '' }) => <div className={`animate-pulse bg-choco/10 rounded-3xl ${className}`} />

// ───────────────────────── Countdown ─────────────────────────
function cairoMidnight() { // next 00:00 in Africa/Cairo
  const now = new Date(); const cairo = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }))
  const diff = new Date(cairo).setHours(24, 0, 0, 0) - cairo.getTime(); return new Date(now.getTime() + diff)
}
function Countdown({ to, compact }) {
  const { t } = useStore(); const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const ms = Math.max(0, new Date(to) - now); const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60
  const cell = (v, a, e) => <div className={`text-center ${compact ? '' : 'bg-choco text-cream rounded-xl px-2.5 py-1.5 min-w-[3rem]'}`}><b className="font-mono text-lg tabular-nums">{String(v).padStart(2, '0')}</b><span className="block text-[9px] opacity-70">{t(a, e)}</span></div>
  return <div className="flex gap-1.5 items-center" dir="ltr" aria-label="time left">{d > 0 && cell(d, 'يوم', 'days')}{cell(h, 'ساعة', 'hrs')}{cell(m, 'دقيقة', 'min')}{cell(s, 'ثانية', 'sec')}</div>
}

// ───────────────────────── OFFERS ─────────────────────────
export function Offers() {
  const { t, lang, notify, addToCart, setCoupon } = useStore()
  const offers = useContent(getOffers); const bundles = useContent(getBundles)
  const [season, setSeason] = useState('all')
  const daily = offers.data?.filter((o) => o.kind !== 'seasonal') || []
  const seasonal = offers.data?.filter((o) => o.kind === 'seasonal') || []
  const shownBundles = (bundles.data || []).filter((b) => season === 'all' || b.season === season)
  const apply = (code) => { if (!code) return; setCoupon(code); navigator.clipboard?.writeText(code).catch(() => {}); notify(t(`تم تطبيق الكود ${code} على سلتك ✓`, `Code ${code} applied to your cart ✓`)) }
  const addBundle = (b) => addToCart({ key: 'bundle:' + b.slug, id: 'bundle', bundle: b.slug, title: b.title, name: { ar: `${b.title.ar} (باقة)`, en: `${b.title.en} (bundle)` }, meta: { ar: b.items.map((i) => `${i.qty}× ${PRODUCTS.find((p) => p.id === i.productId)?.name.ar || i.productId}`).join('، '), en: b.items.map((i) => `${i.qty}× ${PRODUCTS.find((p) => p.id === i.productId)?.name.en || i.productId}`).join(', ') }, price: b.price, img: b.image, freeDelivery: b.freeDelivery })

  return (<>
    <Seo title={t('العروض', 'Offers')} description={t('عروض يومية وباقات رمضان والعيد من مودا شوكليت', 'Daily deals and Ramadan & Eid bundles from Moda Sweets')} />
    <PageHero title={t('العروض', 'Offers')} sub={t('عروض يومية وباقات موسمية', 'Daily deals & seasonal bundles')} img={IMG.dates} />

    {/* Daily & flash */}
    <section className="container-x py-14">
      <SectionHead eyebrow={t('لفترة محدودة', 'Limited time')} title={t('عروض اليوم', 'Today\'s Deals')} />
      {offers.loading ? <div className="grid md:grid-cols-3 gap-6">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96" />)}</div> :
      <div className="grid md:grid-cols-3 gap-6">{daily.map((o, i) => (
        <Reveal key={o._id} delay={i * 100}><article className="card overflow-hidden h-full flex flex-col group">
          <div className="relative aspect-[4/3] overflow-hidden"><Img src={o.image} alt={L(t, o.title)} className="w-full h-full group-hover:scale-105 transition duration-700" />
            <span className="absolute top-4 start-4 bg-choco text-gold text-xs px-3 py-1 rounded-full">{L(t, o.tag)}</span>
            {o.discountLabel && <span className="absolute top-4 end-4 bg-gold text-choco font-bold text-sm px-3 py-1 rounded-full">{L(t, o.discountLabel)}</span>}</div>
          <div className="p-6 flex flex-col flex-1">
            <h3 className="font-serif text-xl text-choco">{L(t, o.title)}</h3><p className="text-sm text-ink/60 mt-2 flex-1">{L(t, o.subtitle)}</p>
            {(o.repeatsDaily || o.endsAt) && <div className="mt-4"><p className="text-[11px] text-ink/50 mb-1">{t('ينتهي خلال', 'Ends in')}</p><Countdown to={o.repeatsDaily ? cairoMidnight() : o.endsAt} /></div>}
            <div className="flex flex-wrap gap-2 mt-5">{o.couponCode && <button onClick={() => apply(o.couponCode)} className="border-2 border-dashed border-gold rounded-full px-4 py-2 text-sm text-choco font-mono hover:bg-gold/10" title={t('اضغط للتطبيق', 'Tap to apply')}>{o.couponCode} ✓</button>}
              <Link to={o.products?.length === 1 ? `/product/${o.products[0]}` : '/shop'} className="btn-primary !py-2 text-sm">{t('تسوق', 'Shop')}</Link></div>
          </div></article></Reveal>))}</div>}
    </section>

    {/* Seasonal campaigns banner */}
    {seasonal.length > 0 && <section className="bg-choco text-cream py-16"><div className="container-x grid md:grid-cols-2 gap-6">{seasonal.map((o) => (
      <article key={o._id} className="relative rounded-3xl overflow-hidden min-h-[16rem] flex items-end">
        <Img src={o.image} alt="" className="absolute inset-0 w-full h-full" /><div className="absolute inset-0 bg-gradient-to-t from-choco via-choco/70 to-transparent" />
        <div className="relative p-7"><span className="text-gold text-xs tracking-widest">{o.season === 'ramadan' ? '🌙' : '✨'} {L(t, o.tag)}</span><h3 className="font-serif text-2xl mt-2">{L(t, o.title)}</h3><p className="text-cream/70 text-sm mt-1">{L(t, o.subtitle)}</p>
          {o.couponCode && <button onClick={() => apply(o.couponCode)} className="mt-4 bg-gold text-choco rounded-full px-5 py-2 text-sm font-semibold font-mono">{o.couponCode} · {t('طبّق', 'Apply')}</button>}</div>
      </article>))}</div></section>}

    {/* Bundles */}
    <section className="container-x py-16">
      <SectionHead eyebrow={t('وفّر أكثر', 'Save more')} title={t('باقات رمضان والعيد', 'Ramadan & Eid Bundles')} sub={t('تشكيلات جاهزة بسعر أقل من شراء القطع منفردة.', 'Ready-made selections, priced below buying each piece separately.')} />
      <div className="flex justify-center gap-2 mb-10">{[['all', 'الكل', 'All'], ['ramadan', '🌙 رمضان', '🌙 Ramadan'], ['eid', '✨ العيد', '✨ Eid']].map(([k, a, e]) => <button key={k} onClick={() => setSeason(k)} aria-pressed={season === k} className={`px-5 py-2 rounded-full text-sm border transition ${season === k ? 'bg-choco text-cream border-choco' : 'border-choco/20 hover:border-gold'}`}>{t(a, e)}</button>)}</div>
      {bundles.loading ? <div className="grid md:grid-cols-2 gap-8">{[0, 1].map((i) => <Skeleton key={i} className="h-80" />)}</div> :
      !shownBundles.length ? <p className="text-center text-ink/50 py-10">{t('لا توجد باقات متاحة حالياً لهذا الموسم — تابعنا قريباً!', 'No bundles available for this season right now — stay tuned!')}</p> :
      <div className="grid md:grid-cols-2 gap-8">{shownBundles.map((b, i) => { const worth = b.items.reduce((s, it) => s + (PRODUCTS.find((p) => p.id === it.productId)?.price || 0) * it.qty, 0); const compare = b.compareAt || worth; return (
        <Reveal key={b._id} delay={i * 80}><article className="card overflow-hidden grid sm:grid-cols-5 h-full">
          <div className="relative sm:col-span-2 aspect-square sm:aspect-auto"><Img src={b.image} alt={L(t, b.title)} className="absolute inset-0 w-full h-full" /><span className="absolute top-3 start-3 bg-choco text-gold text-[11px] px-3 py-1 rounded-full">{b.season === 'ramadan' ? t('🌙 رمضان', '🌙 Ramadan') : t('✨ العيد', '✨ Eid')}</span></div>
          <div className="sm:col-span-3 p-6 flex flex-col">
            <h3 className="font-serif text-2xl text-choco">{L(t, b.title)}</h3><p className="text-sm text-ink/60 mt-1">{L(t, b.description)}</p>
            <ul className="text-sm mt-4 space-y-1.5 flex-1">{b.items.map((it, k) => { const p = PRODUCTS.find((x) => x.id === it.productId); return <li key={k} className="flex gap-2"><span className="text-gold">✦</span><span>{it.qty}× {it.label ? L(t, it.label) : p ? t(p.name) : it.productId}</span></li> })}</ul>
            {b.freeDelivery && <p className="text-xs text-green-700 mt-3">🚚 {t('يشمل توصيل مجاني', 'Includes free delivery')}</p>}
            {b.endsAt && <div className="mt-3 text-xs text-ink/50 flex items-center gap-2">{t('ينتهي خلال', 'Ends in')} <Countdown to={b.endsAt} compact /></div>}
            <div className="flex items-end justify-between mt-5 gap-3"><div><span className="font-serif text-2xl text-choco">{egp(b.price, lang)}</span>{compare > b.price && <><span className="text-sm text-ink/40 line-through ms-2">{egp(compare, lang)}</span><span className="block text-xs text-green-700">{t(`وفّر ${compare - b.price} ج.م`, `Save ${compare - b.price} EGP`)}</span></>}</div>
              <button onClick={() => addBundle(b)} className="btn-primary !px-5">{t('أضف الباقة', 'Add bundle')}</button></div>
          </div></article></Reveal>) })}</div>}
      <div className="text-center mt-12 card p-8 max-w-2xl mx-auto"><p className="font-serif text-xl text-choco">{t('تريد باقة خاصة لشركتك أو مناسبتك؟', 'Need a custom bundle for your company or event?')}</p><div className="flex flex-wrap gap-3 justify-center mt-4"><Link to="/gift-builder" className="btn-outline !py-2">{t('صمم علبتك', 'Build your box')}</Link><Link to="/contact?topic=corporate" className="btn-primary !py-2">{t('تواصل معنا', 'Contact us')}</Link></div></div>
    </section>
  </>)
}

// ───────────────────────── ABOUT ─────────────────────────
export function About() {
  const { t, lang } = useStore(); const { data: a, loading } = useContent(getAbout)
  if (loading) return <div className="container-x py-20 space-y-6"><Skeleton className="h-64" /><Skeleton className="h-40" /></div>
  return (<>
    <Seo title={t('قصتنا', 'Our Story')} description={L(t, a.quote)} image={a.hero} />
    <PageHero title={t('قصتنا', 'Our Story')} sub={t('صُنعت يدوياً، بحب', 'Handmade, with love')} img={a.hero} />
    <section className="container-x py-16 max-w-4xl text-center"><Reveal><span className="font-serif text-6xl text-gold leading-none">“</span><p className="font-serif text-2xl md:text-3xl text-choco leading-relaxed -mt-4">{L(t, a.quote)}</p><p className="text-sm text-gold mt-5">— {t('مؤسسة مودا شوكليت', 'Founder, Moda Sweets')}</p></Reveal></section>
    <section className="container-x grid md:grid-cols-2 gap-12 items-center pb-16">
      <Reveal className="relative"><Img src={a.storyImage} alt="" className="w-full aspect-[4/5] rounded-3xl" /><div className="absolute -bottom-6 end-6 bg-gold text-choco rounded-2xl px-6 py-4 font-serif text-xl shadow-xl">{t('منذ ٢٠٢٠', 'Since 2020')}</div></Reveal>
      <Reveal delay={120}><p className="eyebrow mb-3">{t('الحكاية', 'The story')}</p><h2 className="h-title">{L(t, a.heading)}</h2><div className="h-px w-16 bg-gold my-5" /><PortableText value={a.story?.[lang]?.length ? a.story[lang] : a.story?.ar} /></Reveal>
    </section>
    <section className="bg-white py-16"><div className="container-x"><SectionHead eyebrow={t('رحلتنا', 'Our journey')} title={t('محطات مهمة', 'Milestones')} />
      <ol className="relative grid md:grid-cols-4 gap-8 md:gap-4"><span className="hidden md:block absolute top-6 inset-x-[12%] h-px bg-gold/40" />{a.milestones?.map((m, i) => <Reveal key={i} delay={i * 100}><li className="text-center relative"><span className="relative z-10 mx-auto w-12 h-12 rounded-full bg-choco text-gold grid place-items-center font-serif text-sm">{m.year.slice(2)}</span><p className="font-serif text-2xl text-gold mt-4">{m.year}</p><p className="text-sm text-ink/70 mt-1">{L(t, m.text)}</p></li></Reveal>)}</ol></div></section>
    <section className="container-x py-16"><SectionHead eyebrow={t('قيمنا', 'Our values')} title={t('ما يميزنا', 'What makes us different')} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{a.values?.map((v, i) => <Reveal key={i} delay={i * 80}><div className="card p-7 text-center h-full"><span className="text-4xl">{v.icon}</span><h3 className="font-serif text-xl text-choco mt-3">{L(t, v.title)}</h3><p className="text-sm text-ink/60 mt-2">{L(t, v.text)}</p></div></Reveal>)}</div>
      <div className="text-center mt-12 flex flex-wrap gap-3 justify-center"><Link to="/shop" className="btn-primary">{t('تذوق الفرق', 'Taste the difference')}</Link><Link to="/blog?cat=stories" className="btn-outline">{t('كواليس المطبخ', 'Behind the scenes')}</Link></div>
    </section>
  </>)
}

// ───────────────────────── BLOG ─────────────────────────
const CATS = { recipes: ['وصفات', 'Recipes'], gifts: ['أفكار هدايا', 'Gift ideas'], stories: ['كواليس', 'Stories'] }
const fmtDate = (d, lang) => new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const readMins = (post, lang) => Math.max(1, Math.round(JSON.stringify(post.body?.[lang] || post.excerpt || '').split(/\s+/).length / 180))

export function Blog() {
  const { t, lang } = useStore(); const { data: posts, loading } = useContent(getPosts)
  const [sp, setSp] = useSearchParams(); const cat = sp.get('cat') || 'all'; const [q, setQ] = useState('')
  const list = useMemo(() => (posts || []).filter((p) => (cat === 'all' || p.category === cat) && (!q || (L(t, p.title) + L(t, p.excerpt)).toLowerCase().includes(q.toLowerCase()))), [posts, cat, q, lang])
  const [hero, ...rest] = list
  return (<>
    <Seo title={t('المدونة', 'Journal')} description={t('وصفات بالشوكولاتة وأفكار هدايا وكواليس مطبخ مودا', 'Chocolate recipes, gift ideas and stories from the Moda kitchen')} />
    <PageHero title={t('المدونة', 'Journal')} sub={t('وصفات، أفكار هدايا، وكواليس', 'Recipes, gift ideas & stories')} img={IMG.kitchen} />
    <section className="container-x py-12">
      <div className="flex flex-col md:flex-row gap-4 justify-between mb-10">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">{[['all', 'الكل', 'All'], ...Object.entries(CATS).map(([k, [a, e]]) => [k, a, e])].map(([k, a, e]) => <button key={k} onClick={() => setSp(k === 'all' ? {} : { cat: k })} className={`shrink-0 px-5 py-2 rounded-full text-sm border transition ${cat === k ? 'bg-choco text-cream border-choco' : 'border-choco/20 hover:border-gold'}`}>{t(a, e)}</button>)}</div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ابحث في المدونة…', 'Search articles…')} className="input !rounded-full md:w-64 !py-2" />
      </div>
      {loading ? <div className="grid md:grid-cols-3 gap-8"><Skeleton className="md:col-span-3 h-80" /><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div> :
      !list.length ? <p className="text-center text-ink/50 py-16">{t('لا توجد مقالات', 'No articles found')}</p> : <>
        <Reveal><Link to={`/blog/${hero.slug}`} className="group card overflow-hidden grid md:grid-cols-2 mb-10">
          <div className="overflow-hidden aspect-[4/3] md:aspect-auto"><Img src={hero.cover} alt={L(t, hero.title)} className="w-full h-full group-hover:scale-105 transition duration-700" /></div>
          <div className="p-8 md:p-12 flex flex-col justify-center"><p className="eyebrow">{t(...CATS[hero.category])} · {fmtDate(hero.publishedAt, lang)}</p><h2 className="font-serif text-3xl md:text-4xl text-choco mt-3 group-hover:text-gold transition">{L(t, hero.title)}</h2><p className="text-ink/60 mt-4 leading-relaxed">{L(t, hero.excerpt)}</p><span className="mt-6 text-sm text-choco border-b border-gold self-start pb-1">{t('اقرأ المقال', 'Read article')} <span className="rtl:rotate-180 inline-block">→</span></span></div>
        </Link></Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">{rest.map((p, i) => <Reveal key={p.slug} delay={i * 80}><PostCard p={p} /></Reveal>)}</div>
      </>}
    </section>
  </>)
}
function PostCard({ p }) {
  const { t, lang } = useStore()
  return <Link to={`/blog/${p.slug}`} className="group card overflow-hidden block h-full"><div className="overflow-hidden aspect-[4/3]"><Img src={p.cover} alt={L(t, p.title)} className="w-full h-full group-hover:scale-105 transition duration-700" /></div><div className="p-6"><p className="eyebrow !text-[10px]">{t(...(CATS[p.category] || CATS.stories))} · {fmtDate(p.publishedAt, lang)}</p><h3 className="font-serif text-xl text-choco mt-2 group-hover:text-gold transition">{L(t, p.title)}</h3><p className="text-sm text-ink/60 mt-2 line-clamp-2">{L(t, p.excerpt)}</p></div></Link>
}

export function Post() {
  const { slug } = useParams(); const { t, lang, notify } = useStore()
  const { data: p, loading } = useContent(() => getPost(slug), [slug]); const all = useContent(getPosts)
  if (loading) return <div className="container-x max-w-3xl py-14 space-y-6"><Skeleton className="h-10 w-2/3" /><Skeleton className="aspect-video" /><Skeleton className="h-60" /></div>
  if (!p) return <div className="container-x py-32 text-center"><p className="font-serif text-3xl text-choco">{t('المقال غير موجود', 'Article not found')}</p><Link to="/blog" className="btn-primary mt-6">{t('المدونة', 'Journal')}</Link></div>
  const body = p.body?.[lang]?.length ? p.body[lang] : p.body?.ar || []; const toc = headingsOf(body)
  const related = (all.data || []).filter((x) => x.slug !== p.slug && x.category === p.category).concat((all.data || []).filter((x) => x.slug !== p.slug && x.category !== p.category)).slice(0, 3)
  const url = window.location.href
  const share = async () => { try { if (navigator.share) await navigator.share({ title: L(t, p.title), url }); else { await navigator.clipboard.writeText(url); notify(t('تم نسخ الرابط', 'Link copied')) } } catch {} }
  const jsonLd = p.recipe ? { '@context': 'https://schema.org', '@type': 'Recipe', name: p.title.en || p.title.ar, image: p.cover, datePublished: p.publishedAt, author: { '@type': 'Organization', name: 'Moda Sweets' }, prepTime: `PT${p.recipe.prepMinutes}M`, recipeYield: String(p.recipe.serves), recipeIngredient: (p.recipe.ingredients?.en || p.recipe.ingredients?.ar || '').split('\n') }
    : { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title.en || p.title.ar, image: p.cover, datePublished: p.publishedAt, author: { '@type': 'Organization', name: 'Moda Sweets' } }
  return (<>
    <Seo title={p.seo?.title || L(t, p.title)} description={p.seo?.description || L(t, p.excerpt)} image={p.cover} type="article" jsonLd={jsonLd} />
    <article className="container-x max-w-6xl py-10">
      <nav className="text-xs text-ink/50 mb-6" aria-label="breadcrumb"><Link to="/">{t('الرئيسية', 'Home')}</Link> / <Link to="/blog">{t('المدونة', 'Journal')}</Link> / <Link to={`/blog?cat=${p.category}`}>{t(...(CATS[p.category] || CATS.stories))}</Link></nav>
      <header className="max-w-3xl"><p className="eyebrow">{t(...(CATS[p.category] || CATS.stories))}</p><h1 className="font-serif text-4xl md:text-5xl text-choco mt-3 leading-tight">{L(t, p.title)}</h1><p className="text-lg text-ink/60 mt-4">{L(t, p.excerpt)}</p>
        <div className="flex flex-wrap items-center gap-4 text-sm text-ink/50 mt-6"><span>✍️ {p.author}</span><span>📅 {fmtDate(p.publishedAt, lang)}</span><span>⏱ {readMins(p, lang)} {t('دقائق قراءة', 'min read')}</span><button onClick={share} className="ms-auto text-gold underline">↗ {t('مشاركة', 'Share')}</button></div></header>
      <Img src={p.cover} alt={L(t, p.title)} className="w-full aspect-[16/8] rounded-3xl my-10" />
      <div className="grid lg:grid-cols-4 gap-10">
        <aside className="lg:col-span-1 lg:order-2 space-y-6 lg:sticky lg:top-36 h-fit">
          {p.recipe && <div className="card p-6"><h2 className="font-serif text-xl text-choco mb-3">{t('المقادير', 'Ingredients')}</h2><div className="flex gap-4 text-xs text-ink/60 mb-4"><span>⏱ {p.recipe.prepMinutes} {t('دقيقة', 'min')}</span><span>🍽 {p.recipe.serves} {t('أشخاص', 'servings')}</span></div><ul className="space-y-2 text-sm">{L(t, p.recipe.ingredients).split('\n').filter(Boolean).map((x, i) => <li key={i} className="flex gap-2"><input type="checkbox" className="accent-choco mt-1" id={'ing' + i} /><label htmlFor={'ing' + i}>{x}</label></li>)}</ul></div>}
          {toc.length > 1 && <nav className="card p-6 text-sm" aria-label="toc"><p className="font-serif text-choco mb-2">{t('المحتويات', 'Contents')}</p>{toc.map((h) => <a key={h.id} href={`#${h.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' }) }} className="block py-1 text-ink/60 hover:text-gold">{h.text}</a>)}</nav>}
        </aside>
        <div className="lg:col-span-3 lg:order-1 max-w-3xl text-[17px]"><PortableText value={body} />
          {p.relatedProducts?.length > 0 && <div className="mt-14"><h2 className="font-serif text-2xl text-choco mb-5">{t('منتجات في هذا المقال', 'Shop this article')}</h2><div className="grid grid-cols-2 gap-4">{p.relatedProducts.map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean).map((x) => <ProductCard key={x.id} p={x} />)}</div></div>}
        </div>
      </div>
    </article>
    {related.length > 0 && <section className="container-x py-14"><SectionHead title={t('مقالات ذات صلة', 'Related articles')} /><div className="grid md:grid-cols-3 gap-8">{related.map((r) => <PostCard key={r.slug} p={r} />)}</div></section>}
  </>)
}

// ───────────────────────── CONTACT ─────────────────────────
const TOPICS = [['general', 'استفسار عام', 'General inquiry'], ['order', 'مشكلة في طلب', 'Order issue'], ['corporate', 'طلبات الشركات والمناسبات', 'Corporate & events'], ['feedback', 'اقتراح أو رأي', 'Feedback']]
const Social = { instagram: 'M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z', facebook: 'M14 8V6c0-.9.6-1.2 1-1.2h2.5V1h-3.4C10.4 1 9.6 3.8 9.6 5.6V8H7.4v4h2.2v11H14V12h3l.4-4H14z', tiktok: 'M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9a7.4 7.4 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.3-1.5z' }

export function Contact() {
  const { t, lang } = useStore(); const { data: s } = useContent(getSettings); const [sp] = useSearchParams()
  const [f, setF] = useState({ name: '', email: '', phone: '', topic: sp.get('topic') || 'general', message: '', website: '' })
  const [errors, setErrors] = useState({}); const [state, setState] = useState('idle')
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: null }) }
  const submit = async (e) => {
    e.preventDefault(); const er = {}
    if (f.name.trim().length < 2) er.name = 1; if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 1; if (f.phone && !/^01[0125]\d{8}$/.test(f.phone)) er.phone = 1; if (f.message.trim().length < 10) er.message = 1
    setErrors(er); if (Object.keys(er).length) return
    setState('sending'); try { await api('/contact', { method: 'POST', body: f }); setState('sent') } catch (err) { setErrors(err.data?.fields || {}); setState(err.status === 429 ? 'limited' : 'error') }
  }
  if (!s) return <div className="container-x py-20"><Skeleton className="h-96" /></div>
  const wa = `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(t('مرحباً مودا شوكليت 👋', 'Hi Moda Sweets 👋'))}`
  const msg = { name: ['الاسم مطلوب', 'Name is required'], email: ['بريد غير صحيح', 'Invalid email'], phone: ['رقم موبايل غير صحيح', 'Invalid mobile'], message: ['اكتب ١٠ أحرف على الأقل', 'Write at least 10 characters'] }
  const field = (k, el) => <div>{el}{errors[k] && <p className="text-xs text-red-700 mt-1">{t(...msg[k])}</p>}</div>
  const cls = (k) => `input ${errors[k] ? '!border-red-400' : ''}`
  return (<>
    <Seo title={t('تواصل معنا', 'Contact Us')} description={t('تواصل مع مودا شوكليت عبر واتساب أو الهاتف أو البريد. القاهرة، مصر.', 'Contact Moda Sweets via WhatsApp, phone or email. Cairo, Egypt.')} jsonLd={{ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'Moda Sweets', telephone: s.phone, email: s.email, address: { '@type': 'PostalAddress', addressLocality: 'Cairo', addressCountry: 'EG' }, sameAs: Object.values(s.social || {}) }} />
    <PageHero title={t('تواصل معنا', 'Contact Us')} sub={t('يسعدنا سماعك — نرد عادة خلال ساعة', 'We\'d love to hear from you — we usually reply within an hour')} img={IMG.bonbon} />
    <section className="container-x py-14">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
        <a href={wa} target="_blank" rel="noreferrer" className="card p-6 text-center bg-[#25D366]/5 border-2 border-[#25D366]/30 hover:border-[#25D366] transition"><span className="text-3xl">💬</span><p className="font-serif text-lg text-choco mt-2">{t('واتساب', 'WhatsApp')}</p><p className="text-xs text-ink/50">{t('الأسرع للطلبات', 'Fastest for orders')}</p></a>
        <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="card p-6 text-center"><span className="text-3xl">📞</span><p className="font-serif text-lg text-choco mt-2">{t('اتصل بنا', 'Call us')}</p><p className="text-xs text-ink/50" dir="ltr">{s.phone}</p></a>
        <a href={`mailto:${s.email}`} className="card p-6 text-center"><span className="text-3xl">✉️</span><p className="font-serif text-lg text-choco mt-2">{t('البريد', 'Email')}</p><p className="text-xs text-ink/50">{s.email}</p></a>
        <div className="card p-6 text-center"><span className="text-3xl">🕘</span><p className="font-serif text-lg text-choco mt-2">{t('مواعيد العمل', 'Hours')}</p><p className="text-xs text-ink/50">{L(t, s.hours)}</p></div>
      </div>
      <div className="grid lg:grid-cols-2 gap-10">
        <form onSubmit={submit} noValidate className="card p-7 md:p-9 space-y-4">
          <h2 className="font-serif text-3xl text-choco">{t('أرسل رسالة', 'Send a message')}</h2>
          {state === 'sent' ? <div className="text-center py-14 animate-fadeUp"><div className="w-16 h-16 mx-auto rounded-full bg-choco text-gold grid place-items-center text-3xl">✓</div><p className="font-serif text-2xl text-choco mt-4">{t('تم إرسال رسالتك!', 'Message sent!')}</p><p className="text-sm text-ink/60 mt-2">{t('سنرد عليك خلال ٢٤ ساعة كحد أقصى.', 'We\'ll get back to you within 24 hours.')}</p><button type="button" onClick={() => { setState('idle'); setF({ ...f, message: '' }) }} className="btn-outline mt-6">{t('رسالة أخرى', 'Send another')}</button></div> : <>
            <div className="grid sm:grid-cols-2 gap-4">{field('name', <input className={cls('name')} placeholder={t('الاسم *', 'Name *')} value={f.name} onChange={set('name')} autoComplete="name" />)}{field('phone', <input className={cls('phone')} dir="ltr" maxLength={11} placeholder={t('الموبايل (اختياري)', 'Mobile (optional)')} value={f.phone} onChange={set('phone')} autoComplete="tel" />)}</div>
            {field('email', <input className={cls('email')} dir="ltr" type="email" placeholder={t('البريد الإلكتروني *', 'Email *')} value={f.email} onChange={set('email')} autoComplete="email" />)}
            <div className="flex flex-wrap gap-2">{TOPICS.map(([k, a, e]) => <button type="button" key={k} onClick={() => setF({ ...f, topic: k })} aria-pressed={f.topic === k} className={`px-4 py-1.5 rounded-full text-xs border transition ${f.topic === k ? 'bg-choco text-cream border-choco' : 'border-choco/20'}`}>{t(a, e)}</button>)}</div>
            {field('message', <textarea rows="5" maxLength={2000} className={cls('message')} placeholder={t('رسالتك *', 'Your message *')} value={f.message} onChange={set('message')} />)}
            <input tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={set('website')} aria-hidden="true" />
            {state === 'error' && <p className="text-sm text-red-700">{t('تعذر الإرسال. جرب واتساب.', 'Could not send. Try WhatsApp instead.')}</p>}
            {state === 'limited' && <p className="text-sm text-red-700">{t('رسائل كثيرة، حاول لاحقاً.', 'Too many messages, try later.')}</p>}
            <button disabled={state === 'sending'} className="btn-primary w-full disabled:opacity-60">{state === 'sending' ? t('جارٍ الإرسال…', 'Sending…') : t('إرسال', 'Send')}</button>
          </>}
        </form>
        <div className="space-y-6">
          <div className="rounded-3xl overflow-hidden shadow-sm bg-white"><iframe title={t('موقعنا على الخريطة', 'Our location on the map')} className="w-full h-80 border-0 block" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&hl=${lang}&z=14&output=embed`} />
            <div className="p-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-ink/50">📍 {t('العنوان', 'Address')}</p><p className="text-choco">{L(t, s.address)}</p></div><a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`} target="_blank" rel="noreferrer" className="btn-outline !py-2 text-sm">{t('الاتجاهات', 'Directions')}</a></div></div>
          <div className="card p-6"><p className="font-serif text-xl text-choco mb-4">{t('تابعنا', 'Follow us')}</p><div className="flex gap-3">{Object.entries(s.social || {}).map(([k, href]) => <a key={k} href={href} target="_blank" rel="noreferrer" aria-label={k} className="w-12 h-12 rounded-full bg-choco text-gold grid place-items-center hover:bg-gold hover:text-choco transition"><svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d={Social[k]} /></svg></a>)}</div></div>
          <div className="bg-caramel/15 rounded-3xl p-6 text-sm text-choco">🚚 {t('نوصّل داخل القاهرة فقط حالياً. التوصيل مجاني للطلبات فوق ١٠٠٠ ج.م، وكل الطلبات في صندوق ثلج عازل.', 'We currently deliver within Cairo only. Free delivery over 1000 EGP, every order packed in an insulated ice box.')}</div>
        </div>
      </div>
    </section>
  </>)
}

// ───────────────────────── POLICIES ─────────────────────────
const POLICY_NAV = [['returns', 'الاسترجاع', 'Returns'], ['terms', 'الشروط', 'Terms'], ['privacy', 'الخصوصية', 'Privacy']]
export function Policy() {
  const { type } = useParams(); const { t, lang } = useStore()
  const { data: p, loading } = useContent(() => getPolicy(type), [type])
  if (!POLICY_NAV.some(([k]) => k === type)) return <Navigate to="/policy/terms" replace />
  const body = p?.body?.[lang]?.length ? p.body[lang] : p?.body?.ar || []; const toc = headingsOf(body)
  return (<>
    <Seo title={p ? L(t, p.title) : ''} description={p ? L(t, p.title) + ' — Moda Sweets' : ''} />
    <section className="container-x max-w-6xl py-12">
      <div className="flex gap-2 mb-10 overflow-x-auto no-scrollbar">{POLICY_NAV.map(([k, a, e]) => <Link key={k} to={`/policy/${k}`} className={`shrink-0 px-5 py-2 rounded-full text-sm border transition ${type === k ? 'bg-choco text-cream border-choco' : 'border-choco/20 hover:border-gold'}`}>{t(a, e)}</Link>)}</div>
      {loading ? <div className="space-y-4"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-96" /></div> : !p ? <p className="text-ink/50">{t('الصفحة غير متاحة', 'Page unavailable')}</p> :
      <div className="grid lg:grid-cols-4 gap-10">
        <aside className="hidden lg:block lg:sticky lg:top-36 h-fit"><p className="eyebrow mb-3">{t('في هذه الصفحة', 'On this page')}</p>{toc.map((h) => <a key={h.id} href={`#${h.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' }) }} className="block py-1.5 text-sm text-ink/60 hover:text-gold border-s-2 border-choco/10 hover:border-gold ps-3">{h.text}</a>)}</aside>
        <article className="lg:col-span-3 max-w-3xl">
          <h1 className="h-title">{L(t, p.title)}</h1><div className="h-px w-16 bg-gold my-5" />
          {p.updatedAt && <p className="text-xs text-ink/40 mb-6">{t('آخر تحديث', 'Last updated')}: {fmtDate(p.updatedAt, lang)}</p>}
          <PortableText value={body} />
          <div className="mt-12 card p-6 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-ink/70">{t('لديك سؤال حول هذه السياسة؟', 'Questions about this policy?')}</p><Link to="/contact" className="btn-primary !py-2 text-sm">{t('تواصل معنا', 'Contact us')}</Link></div>
        </article>
      </div>}
    </section>
  </>)
}
