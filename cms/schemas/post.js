import { loc, locBlocks, img, seo } from './_fields'
export default {
  name: 'post', title: 'Blog post', type: 'document',
  fields: [
    { name: 'slug', type: 'slug', options: { source: 'title.en' }, validation: (R) => R.required() },
    loc('title', 'Title'), loc('excerpt', 'Excerpt', 'text'), img('cover', 'Cover image'),
    { name: 'category', type: 'string', options: { list: [{ title: 'Recipes · وصفات', value: 'recipes' }, { title: 'Gift ideas · أفكار هدايا', value: 'gifts' }, { title: 'Behind the scenes · كواليس', value: 'stories' }] } },
    { name: 'publishedAt', type: 'datetime', validation: (R) => R.required() },
    { name: 'author', type: 'string', initialValue: 'Moda Sweets' },
    { name: 'recipe', type: 'object', options: { collapsible: true }, fields: [{ name: 'prepMinutes', type: 'number' }, { name: 'serves', type: 'number' }, loc('ingredients', 'Ingredients (one per line)', 'text')] },
    { name: 'relatedProducts', type: 'array', of: [{ type: 'string' }] },
    locBlocks('body', 'Body'), seo,
  ],
  orderings: [{ title: 'Newest', name: 'new', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: { select: { title: 'title.ar', subtitle: 'category', media: 'cover' } },
}
