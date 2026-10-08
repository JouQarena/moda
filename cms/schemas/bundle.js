import { loc, img } from './_fields'
export default {
  name: 'bundle', title: 'Bundle (Ramadan / Eid…)', type: 'document',
  fields: [
    { name: 'slug', type: 'slug', options: { source: 'title.en' }, validation: (R) => R.required() },
    loc('title', 'Title'), loc('description', 'Description', 'text'), img(),
    { name: 'season', type: 'string', options: { list: ['ramadan', 'eid', 'all-year'] }, validation: (R) => R.required() },
    { name: 'items', type: 'array', of: [{ type: 'object', fields: [{ name: 'productId', type: 'string' }, { name: 'qty', type: 'number', initialValue: 1 }, loc('label', 'Label override')], preview: { select: { title: 'productId', subtitle: 'qty' } } }] },
    { name: 'price', title: 'Bundle price (EGP)', type: 'number', validation: (R) => R.required().min(1) },
    { name: 'compareAt', title: 'Compare-at price (EGP)', type: 'number' },
    { name: 'freeDelivery', type: 'boolean', initialValue: false },
    { name: 'stock', title: 'Limited quantity (optional)', type: 'number' },
    { name: 'startsAt', type: 'datetime' }, { name: 'endsAt', type: 'datetime' },
    { name: 'active', type: 'boolean', initialValue: true },
  ],
  preview: { select: { title: 'title.ar', subtitle: 'season', media: 'image' } },
}
