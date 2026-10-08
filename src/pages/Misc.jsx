import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useStore, egp } from '../store'
import { PRODUCTS } from '../data'
import { Img, PageHero, Reveal, SectionHead, ProductCard } from '../components/ui'

export function Wishlist() {
  const { t, wish } = useStore(); const list = PRODUCTS.filter((p) => wish.includes(p.id))
  return (<section className="container-x py-12"><h1 className="h-title mb-10">{t('المفضلة', 'Wishlist')}</h1>
    {list.length ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-7">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <div className="text-center py-20"><p className="text-ink/50">{t('لم تحفظ أي منتج بعد', 'No saved items yet')}</p><Link to="/shop" className="btn-primary mt-6">{t('تصفح المتجر', 'Browse shop')}</Link></div>}</section>)
}


