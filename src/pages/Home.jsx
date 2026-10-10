import { Link } from 'react-router-dom'
import { useStore } from '../store'
import { useEffect, useState } from 'react'
import { PRODUCTS, IMG, REVIEWS, CATEGORIES, INSTAGRAM } from '../data'
import { Img, Reveal, SectionHead, ProductCard, Stars } from '../components/ui'
import { useContent } from '../lib/useContent'
import { getOffers } from '../lib/content'
import { OfferCard } from './Content'
import { SITE, localBusinessLd } from '../lib/site'
import Seo from '../components/Seo'

export default function Home() {
  const { t, lang } = useStore()
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'Organization', name: 'Moda Sweets', alternateName: 'مودا شوكليت', url: typeof location !== 'undefined' ? location.origin : '' }, localBusinessLd()] }
  return (
    <>
      <Seo title={lang === 'ar' ? 'شوكولاتة فاخرة مصنوعة يدوياً في القاهرة' : 'Handmade Luxury Chocolate in Cairo'}
           description={lang === 'ar' ? 'مودا شوكليت — شوكولاتة فاخرة مصنوعة يدوياً في القاهرة. علب هدايا ٦–٢٤ قطعة، خط MODA PURE الطبيعي، وتوصيل مجاني فوق ١٠٠٠ ج.م داخل القاهرة.' : 'Moda Sweets — handmade luxury chocolate in Cairo. Gift boxes of 6–24 pieces, the all-natural MODA PURE line, and free delivery over 1000 EGP within Cairo.'}
           jsonLd={ld} />
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="container-x grid lg:grid-cols-2 gap-10 items-center py-12 md:py-20">
          <div className="animate-fadeUp text-center lg:text-start order-2 lg:order-1">
            <p className="eyebrow mb-4">{t('مصنوعة يدوياً ١٠٠٪', '100% Handmade')}</p>
            <h1 className="font-serif text-5xl md:text-7xl text-choco leading-[1.15]">{t('فخامة', 'Luxury')} <span className="italic text-gold">{t('تذوب', 'that melts')}</span><br />{t('في كل قطعة', 'in every bite')}</h1>
            <p className="mt-6 text-ink/70 text-lg max-w-lg mx-auto lg:mx-0 leading-relaxed">{t('شوكولاتة فاخرة مصنوعة بحب في مطبخنا بالقاهرة — بجودة عالمية وسعر أقل مما تتوقع.', 'Premium chocolate crafted with love in our Cairo kitchen — world-class quality at a price you won\'t expect.')}</p>
            <div className="flex flex-wrap gap-3 mt-8 justify-center lg:justify-start">
              <Link to="/shop" className="btn-primary">{t('تسوق الآن', 'Shop Now')} <span className="rtl:rotate-180">→</span></Link>
              <Link to="/gift-builder" className="btn-outline">{t('صمم علبة هدية', 'Build a Gift Box')}</Link>
            </div>
            <div className="flex gap-8 mt-10 justify-center lg:justify-start text-choco">
              {[['+١٠', '+10', 'نكهة', 'Fillings'], ['٤.٩', '4.9', 'تقييم العملاء', 'Rating'], ['+٥٠٠٠', '+5k', 'عميل سعيد', 'Happy clients']].map(([a, e, la, le]) => <div key={le}><p className="font-serif text-3xl">{t(a, e)}</p><p className="text-xs text-ink/60">{t(la, le)}</p></div>)}
            </div>
          </div>
          <div className="relative order-1 lg:order-2">
            <div className="absolute -inset-6 bg-caramel/20 rounded-[3rem] rotate-3" />
            <Img src={IMG.hero} alt={t('شوكولاتة مودا الفاخرة', 'Moda luxury chocolates')} className="relative w-full aspect-[4/5] md:aspect-[5/5] rounded-[2.5rem] shadow-2xl" />
            <div className="absolute -bottom-5 start-4 md:-start-8 bg-white rounded-2xl shadow-xl p-4 flex items-center gap-3 animate-fadeUp" style={{ animationDelay: '.4s' }}>
              <span className="w-11 h-11 rounded-full bg-choco text-gold grid place-items-center">🌿</span>
              <div><p className="font-serif text-choco">MODA PURE</p><p className="text-xs text-ink/60">{t('١٠٠٪ طبيعي', '100% natural')}</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-x py-10">
        <div className="flex gap-3 overflow-x-auto pb-2 justify-start md:justify-center no-scrollbar">
          {CATEGORIES.slice(1).map((c) => <Link key={c.id} to={`/shop?cat=${c.id}`} className="shrink-0 px-6 py-3 rounded-full border border-choco/15 bg-white text-choco text-sm hover:bg-choco hover:text-cream transition">{t(c)}</Link>)}
        </div>
      </section>

      {/* FEATURED */}
      <section className="container-x py-14">
        <SectionHead eyebrow={t('الأكثر طلباً', 'Bestsellers')} title={t('مختاراتنا المميزة', 'Featured Collection')} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-7">
          {PRODUCTS.filter((p) => p.featured).slice(0, 4).map((p, i) => <Reveal key={p.id} delay={i * 100}><ProductCard p={p} /></Reveal>)}
        </div>
        <div className="text-center mt-10"><Link to="/shop" className="btn-outline">{t('عرض كل المنتجات', 'View all products')}</Link></div>
      </section>

      {/* MODA PURE */}
      <section className="bg-choco text-cream my-14 overflow-hidden">
        <div className="container-x grid md:grid-cols-2 gap-10 items-center py-16 md:py-24">
          <Reveal><Img src={IMG.bar} alt="MODA PURE" className="w-full aspect-square rounded-full border-8 border-gold/20 shadow-2xl" /></Reveal>
          <Reveal delay={150}>
            <p className="eyebrow mb-3">{t('خط جديد', 'New Line')}</p>
            <h2 className="font-serif text-5xl md:text-6xl">MODA <span className="italic text-gold">PURE</span></h2>
            <p className="mt-6 text-cream/75 leading-relaxed text-lg">{t('شوكولاتة نقية كما يجب أن تكون: مكونات طبيعية ١٠٠٪، بدون زيوت مهدرجة، بدون مواد حافظة. فقط كاكاو حقيقي وحب حقيقي.', 'Chocolate as it should be: 100% natural ingredients, no hydrogenated oils, no preservatives. Just real cocoa and real love.')}</p>
            <ul className="grid grid-cols-2 gap-4 mt-8 text-sm">
              {[['🌿', 'طبيعي ١٠٠٪', '100% Natural'], ['🚫', 'بدون زيوت مهدرجة', 'No Hydrogenated Oils'], ['🍫', 'كاكاو ٧٠٪', '70% Real Cocoa'], ['✋', 'مصنوع يدوياً', 'Handcrafted']].map(([i, a, e]) => <li key={e} className="flex items-center gap-3 border border-gold/20 rounded-2xl p-3"><span className="text-xl">{i}</span>{t(a, e)}</li>)}
            </ul>
            <Link to="/shop?pure=1" className="btn-gold mt-9">{t('اكتشف MODA PURE', 'Discover MODA PURE')}</Link>
          </Reveal>
        </div>
      </section>

      {/* STORY */}
      <section className="container-x py-14 grid md:grid-cols-2 gap-12 items-center">
        <Reveal className="relative"><Img src={IMG.kitchen} alt={lang === 'ar' ? 'شوكولاتة مودا تُحضَّر يدوياً في مطبخنا بالقاهرة' : 'Moda chocolate being made by hand in our Cairo kitchen'} className="w-full aspect-[4/3] rounded-3xl" /><div className="absolute -bottom-6 end-6 bg-gold text-choco rounded-2xl px-6 py-4 font-serif text-xl shadow-xl">{t('منذ ٢٠٢٠', 'Since 2020')}</div></Reveal>
        <Reveal delay={150}>
          <p className="eyebrow mb-3">{t('قصتنا', 'Our Story')}</p>
          <h2 className="h-title">{t('من مطبخ صغير… إلى قلوبكم', 'From a small kitchen… to your heart')}</h2>
          <p className="mt-6 text-ink/70 leading-relaxed">{t('بدأت مودا بحلم بسيط في مطبخ منزلي: أن تكون الشوكولاتة الفاخرة في متناول الجميع. كل قطعة ما زالت تُصنع يدوياً بنفس الشغف والحب.', 'Moda began with a simple dream in a home kitchen: luxury chocolate that everyone can enjoy. Every piece is still made by hand with the same passion and love.')}</p>
          <Link to="/about" className="inline-block mt-6 text-choco border-b border-gold pb-1 hover:text-gold transition">{t('اقرأ قصتنا كاملة', 'Read our full story')}</Link>
        </Reveal>
      </section>

      {/* FEATURES STRIP */}
      <section className="container-x py-10 grid grid-cols-2 md:grid-cols-4 gap-4">
        {[['✋', 'صنع يدوي', 'Handmade', 'كل قطعة بحب', 'Every piece by hand'], ['💰', 'سعر أفضل', 'Better Price', 'فخامة بسعر أقل', 'Luxury for less'], ['❄️', 'تغليف عازل', 'Ice Box', 'تصلك كما خرجت', 'Arrives perfect'], ['🚚', 'توصيل مجاني', 'Free Delivery', 'فوق ١٠٠٠ ج.م', 'Over 1000 EGP']].map(([i, a, e, sa, se]) => (
          <div key={e} className="text-center p-6 rounded-3xl bg-white"><div className="text-3xl mb-2">{i}</div><p className="font-serif text-choco">{t(a, e)}</p><p className="text-xs text-ink/60 mt-1">{t(sa, se)}</p></div>
        ))}
      </section>

      <HomeOffers />

      {/* REVIEWS */}
      <section className="container-x py-14">
        <SectionHead eyebrow={t('آراء العملاء', 'Testimonials')} title={t('ماذا يقول عملاؤنا', 'Loved by our customers')} />
        <ReviewsCarousel />
      </section>

      {/* INSTAGRAM */}
      <section className="py-14">
        <SectionHead eyebrow="@modasweets" title={t('تابعونا على إنستجرام', 'Follow us on Instagram')} />
        {/* Mock feed — swap INSTAGRAM in data.js for Instagram Graph API / Behold.so response */}
        <div className="grid grid-cols-3 md:grid-cols-6">
          {INSTAGRAM.map((p) => (
            <a key={p.id} href={SITE.social.instagram || undefined} target="_blank" rel="noreferrer" className="relative group aspect-square overflow-hidden"><Img src={p.img} alt={t(p.caption)} className="w-full h-full group-hover:scale-110 transition duration-700" /><span className="absolute inset-0 bg-choco/70 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-cream text-xs gap-1 p-2 text-center"><b className="text-base">♥ {p.likes}</b><span className="line-clamp-2">{t(p.caption)}</span></span></a>
          ))}
        </div>
        {SITE.social.instagram && <div className="text-center mt-8"><a href={SITE.social.instagram} target="_blank" rel="noreferrer" className="btn-outline">{t('تابعونا على إنستجرام', 'Follow us on Instagram')}</a></div>}
      </section>
    </>
  )
}

function ReviewsCarousel() {
  const { t, lang } = useStore(); const [i, setI] = useState(0); const [pause, setPause] = useState(false)
  const n = REVIEWS.length
  useEffect(() => { if (pause) return; const id = setInterval(() => setI((x) => (x + 1) % n), 5000); return () => clearInterval(id) }, [pause, n])
  const dir = lang === 'ar' ? 1 : -1
  return (
    <div className="relative max-w-3xl mx-auto" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)} aria-roledescription="carousel">
      <div className="overflow-hidden rounded-3xl">
        <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(${dir * i * 100}%)` }}>
          {REVIEWS.map((r, k) => <figure key={k} className="min-w-full card p-8 md:p-12 text-center" aria-hidden={k !== i}>
            <Stars n={r.stars} size="text-lg" />
            <blockquote className="mt-5 text-ink/80 leading-relaxed font-serif text-xl md:text-2xl">“{t(r.text)}”</blockquote>
            <figcaption className="mt-6 text-sm text-gold font-semibold">— {t(r.name, r.en)}</figcaption>
          </figure>)}
        </div>
      </div>
      <button onClick={() => setI((i - 1 + n) % n)} aria-label="previous" className="absolute top-1/2 -translate-y-1/2 -start-3 md:-start-14 w-10 h-10 rounded-full bg-white shadow grid place-items-center text-choco hover:bg-gold transition rtl:rotate-180">‹</button>
      <button onClick={() => setI((i + 1) % n)} aria-label="next" className="absolute top-1/2 -translate-y-1/2 -end-3 md:-end-14 w-10 h-10 rounded-full bg-white shadow grid place-items-center text-choco hover:bg-gold transition rtl:rotate-180">›</button>
      <div className="flex justify-center gap-2 mt-6">{REVIEWS.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`review ${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? 'w-8 bg-gold' : 'w-2 bg-choco/20'}`} />)}</div>
    </div>
  )
}

// Live admin-managed offers; the whole section is hidden when none are active
function HomeOffers() {
  const { t } = useStore(); const { data } = useContent(getOffers)
  if (!data?.length) return null
  return <section className="container-x py-14"><SectionHead eyebrow={t('لفترة محدودة', 'Limited time')} title={t('العروض', 'Offers')} />
    <div className="grid md:grid-cols-3 gap-6">{data.slice(0, 3).map((o, i) => <Reveal key={o.id} delay={i * 100}><OfferCard o={o} /></Reveal>)}</div>
    {data.length > 3 && <div className="text-center mt-8"><Link to="/offers" className="btn-outline">{t('كل العروض', 'All offers')}</Link></div>}</section>
}
