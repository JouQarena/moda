// Sanity schema — drop into a Sanity Studio (`npm create sanity@latest`) and replace src/data.js with GROQ queries.
export default {
  name: 'product', title: 'Product', type: 'document',
  fields: [
    { name: 'nameAr', title: 'Name (AR)', type: 'string', validation: (R) => R.required() },
    { name: 'nameEn', title: 'Name (EN)', type: 'string' },
    { name: 'slug', type: 'slug', options: { source: 'nameEn' } },
    { name: 'price', type: 'number' }, { name: 'oldPrice', type: 'number' },
    { name: 'categories', type: 'array', of: [{ type: 'string' }], options: { list: ['dark', 'milk', 'white', 'nuts', 'dates', 'box'] } },
    { name: 'pure', title: 'MODA PURE line', type: 'boolean' }, { name: 'featured', type: 'boolean' },
    { name: 'images', type: 'array', of: [{ type: 'image', options: { hotspot: true } }] },
    { name: 'descAr', type: 'text' }, { name: 'descEn', type: 'text' },
    { name: 'fillings', type: 'array', of: [{ type: 'reference', to: [{ type: 'filling' }] }] },
    { name: 'allergensAr', type: 'string' }, { name: 'allergensEn', type: 'string' }, { name: 'weight', type: 'string' },
  ],
}
