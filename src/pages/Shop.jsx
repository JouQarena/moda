import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { PRODUCTS, CATEGORIES, IMG } from '../data'
import { ProductCard, PageHero, Reveal } from '../components/ui'
import Seo from '../components/Seo'

export default function Shop() {
  const { t } = useStore()
  const [sp, setSp] = useSearchParams()
  const cat = sp.get('cat') || 'all'; const pure = sp.get('pure') === '1'
  const [sort, setSort] = useState('featured'); const [q, setQ] = useState('')
  const list = useMemo(() => {
    let l = PRODUCTS.filter((p) => (cat === 'all' || p.cat.includes(cat)) && (!pure || p.pure) && (!q || (p.name.ar + p.name.en).toLowerCase().includes(q.toLowerCase())))
    if (sort === 'low') l = [...l].sort((a, b) => a.price - b.price)
    if (sort === 'high') l = [...l].sort((a, b) => b.price - a.price)
    if (sort === 'rating') l = [...l].sort((a, b) => b.rating - a.rating)
    return l
  }, [cat, pure, sort, q])
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n) }
  return (
    <>
      <Seo title={t('المتجر', 'Shop')} description={t('تشكيلة مودا شوكليت المصنوعة يدوياً: داكن، بالحليب، أبيض، مكسرات، تمور وعلب هدايا. توصيل داخل القاهرة.', 'The Moda Sweets handmade collection: dark, milk, white, nuts, dates and gift boxes. Delivered across Cairo.')} image={IMG.box} />
      <PageHero title={t('المتجر', 'Shop')} sub={t('اكتشف تشكيلتنا المصنوعة يدوياً', 'Discover our handmade collection')} img={IMG.pieces} />
      <section className="container-x py-10">
        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between mb-8">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((c) => <button key={c.id} onClick={() => set('cat', c.id === 'all' ? '' : c.id)} className={`shrink-0 px-5 py-2 rounded-full text-sm border transition ${cat === c.id ? 'bg-choco text-cream border-choco' : 'border-choco/20 text-choco hover:border-gold'}`}>{t(c)}</button>)}
            <button onClick={() => set('pure', pure ? '' : '1')} className={`shrink-0 px-5 py-2 rounded-full text-sm border transition ${pure ? 'bg-gold text-choco border-gold' : 'border-gold text-gold'}`}>MODA PURE</button>
          </div>
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('ابحث', 'Search')} placeholder={t('ابحث…', 'Search…')} className="input !py-2 !rounded-full md:w-48" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input !py-2 !rounded-full !w-auto">
              <option value="featured">{t('المميز', 'Featured')}</option><option value="low">{t('السعر: الأقل', 'Price: Low')}</option><option value="high">{t('السعر: الأعلى', 'Price: High')}</option><option value="rating">{t('الأعلى تقييماً', 'Top Rated')}</option>
            </select>
          </div>
        </div>
        <p className="text-sm text-ink/50 mb-5">{list.length} {t('منتج', 'products')}</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-7">
          {list.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 80}><ProductCard p={p} /></Reveal>)}
        </div>
        {!list.length && <p className="text-center py-20 text-ink/50">{t('لا توجد منتجات مطابقة', 'No matching products')}</p>}
      </section>
    </>
  )
}
