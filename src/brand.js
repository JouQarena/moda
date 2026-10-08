// Single source of truth for brand assets — replace files in /public/brand to update everywhere.
export const BRAND = {
  name: 'Moda Sweets', nameAr: 'مودا شوكليت',
  alt: 'Moda Sweets - مودا شوكليت',
  logo: { src: '/brand/logo.png', width: 551, height: 875 },          // full lockup, transparent (gold)
  mark: { src: '/brand/logo-mark.png', width: 501, height: 550 },     // emblem only (crown + M)
  original: '/brand/logo-original.jpg',                               // untouched upload on dark bg
  og: '/brand/og-image.jpg',
}
