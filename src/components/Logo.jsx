import { Link } from 'react-router-dom'
import { BRAND } from '../brand'
// Next.js equivalent: <Image src={BRAND.mark.src} width={..} height={..} priority alt={BRAND.alt} />
export default function Logo({ variant = 'mark', height = 56, priority = false, link = true, className = '' }) {
  const a = variant === 'full' ? BRAND.logo : BRAND.mark
  const w = Math.round(height * a.width / a.height)
  const img = <img src={a.src} width={w} height={height} alt={BRAND.alt} loading={priority ? 'eager' : 'lazy'} fetchpriority={priority ? 'high' : 'auto'} decoding="async" style={{ width: w, height, objectFit: 'contain' }} className={className} />
  return link ? <Link to="/" aria-label={BRAND.alt} className="inline-block p-1">{img}</Link> : img
}
