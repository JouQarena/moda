import { loc, img } from './_fields'
export default {
  name: 'offer', title: 'Offer (daily / seasonal)', type: 'document',
  fields: [
    loc('title', 'Title'), loc('subtitle', 'Subtitle', 'text'), loc('tag', 'Badge (e.g. Deal of the day)'), img(),
    { name: 'kind', type: 'string', options: { list: ['daily', 'seasonal', 'flash'], layout: 'radio' }, initialValue: 'daily' },
    { name: 'season', type: 'string', options: { list: ['ramadan', 'eid', 'valentine', 'mothers-day', 'other'] }, hidden: ({ document }) => document?.kind !== 'seasonal' },
    { name: 'couponCode', title: 'Coupon code (must exist in pricing rules)', type: 'string' },
    { name: 'discountLabel', title: 'Discount label (e.g. -20%)', type: 'string' },
    { name: 'products', type: 'array', of: [{ type: 'string' }], description: 'Product IDs featured in this offer' },
    { name: 'repeatsDaily', title: 'Repeats daily (countdown to midnight Cairo)', type: 'boolean', initialValue: false },
    { name: 'startsAt', type: 'datetime' }, { name: 'endsAt', type: 'datetime' },
    { name: 'order', type: 'number', initialValue: 0 },
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title.ar', subtitle: 'kind', media: 'image' } },
}
