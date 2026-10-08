import { loc, locBlocks, seo } from './_fields'
export default {
  name: 'policy', title: 'Policy page', type: 'document',
  fields: [{ name: 'slug', type: 'slug', description: 'returns | terms | privacy', validation: (R) => R.required() }, loc('title', 'Title'), { name: 'updatedAt', type: 'date' }, locBlocks('body', 'Body'), seo],
  preview: { select: { title: 'title.ar', subtitle: 'slug.current' } },
}
