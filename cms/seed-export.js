// Exports the local seed content as NDJSON for Sanity:  node cms/seed-export.js > seed.ndjson && cd cms && npx sanity dataset import ../seed.ndjson production
import * as seed from '../src/content/seed.js'
let n = 0; const key = () => 'k' + (n++).toString(36)
const asset = (url) => url && { _type: 'image', _sanityAsset: `image@${url}` }
const pt = (b) => b && { ar: b.ar.map((x) => ({ ...x, _key: key(), markDefs: [], children: x.children.map((c) => ({ _type: 'span', _key: key(), marks: [], ...c })) })), en: b.en.map((x) => ({ ...x, _key: key(), markDefs: [], children: x.children.map((c) => ({ _type: 'span', _key: key(), marks: [], ...c })) })) }
const slug = (s) => ({ _type: 'slug', current: s })
const docs = [
  ...seed.offers.map(({ _id, image, ...o }) => ({ _id, _type: 'offer', ...o, discountLabel: typeof o.discountLabel === 'string' ? o.discountLabel : o.discountLabel?.en, image: asset(image) })),
  ...seed.bundles.map(({ _id, image, slug: s, items, ...b }) => ({ _id, _type: 'bundle', ...b, slug: slug(s), image: asset(image), items: items.map((i) => ({ ...i, _key: key() })) })),
  ...seed.posts.map(({ slug: s, cover, body, ...p }) => ({ _id: 'post-' + s, _type: 'post', ...p, slug: slug(s), cover: asset(cover), body: pt(body) })),
  ...seed.policies.map(({ slug: s, body, ...p }) => ({ _id: 'policy-' + s, _type: 'policy', ...p, slug: slug(s), body: pt(body) })),
  { _id: 'about', _type: 'about', ...seed.about, hero: asset(seed.about.hero), storyImage: asset(seed.about.storyImage), story: pt(seed.about.story), milestones: seed.about.milestones.map((m) => ({ ...m, _key: key() })), values: seed.about.values.map((v) => ({ ...v, _key: key() })) },
  // settings (address/contact) are managed in /admin → Settings, not Sanity
]
for (const d of docs) console.log(JSON.stringify(d))
