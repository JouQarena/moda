import { useEffect } from 'react'
import { BRAND } from '../brand'
// Sets <title>, description, OG tags and optional JSON-LD for SPA routes.
export default function Seo({ title, description, image, jsonLd, type = 'website' }) {
  useEffect(() => {
    const full = title ? `${title} | ${BRAND.name} · ${BRAND.nameAr}` : `${BRAND.nameAr} | ${BRAND.name}`
    document.title = full
    const meta = (attr, key, val) => { if (!val) return; let m = document.head.querySelector(`meta[${attr}="${key}"]`); if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m) } m.setAttribute('content', val) }
    meta('name', 'description', description); meta('property', 'og:title', full); meta('property', 'og:description', description); meta('property', 'og:type', type); meta('property', 'og:image', image || BRAND.og)
    let s = document.getElementById('jsonld'); if (s) s.remove()
    if (jsonLd) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'jsonld'; s.text = JSON.stringify(jsonLd); document.head.appendChild(s) }
  }, [title, description, image])
  return null
}
