// Content layer — mirrors Sanity schemas in /cms/schemas. Swap with GROQ fetches when CMS is live.
const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`
export const IMG = {
  hero: U('photo-1481391319762-47dff72954d9'),
  truffle: U('photo-1548907040-4baa42d10919'),
  bonbon: U('photo-1606312619070-d48b4c652a52'),
  pieces: U('photo-1511381939415-e44015466834'),
  box: U('photo-1549007994-cb92caebd54b'),
  bar: U('photo-1575377427642-087cf684f29d'),
  dates: U('photo-1599599810769-bcde5a160d32'),
  white: U('photo-1621939514649-280e2ee25f60'),
  nuts: U('photo-1542843137-8791a6904d14'),
  kitchen: U('photo-1526081347589-7fa3cb41b4b2'),
}

export const CATEGORIES = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'dark', ar: 'داكنة', en: 'Dark' },
  { id: 'milk', ar: 'بالحليب', en: 'Milk' },
  { id: 'white', ar: 'بيضاء', en: 'White' },
  { id: 'nuts', ar: 'مكسرات', en: 'Nuts' },
  { id: 'dates', ar: 'تمور', en: 'Dates' },
  { id: 'box', ar: 'علب الهدايا', en: 'Gift Boxes' },
]

export const FILLINGS = [
  { id: 'hazelnut', ar: 'برالين البندق', en: 'Hazelnut Praline', cat: 'nuts' },
  { id: 'pistachio', ar: 'كريمة الفستق', en: 'Pistachio Cream', cat: 'nuts' },
  { id: 'almond', ar: 'لوز محمص', en: 'Roasted Almond', cat: 'nuts' },
  { id: 'caramel', ar: 'كراميل مملح', en: 'Salted Caramel', cat: 'milk' },
  { id: 'ganache', ar: 'جاناش داكن ٧٠٪', en: '70% Dark Ganache', cat: 'dark' },
  { id: 'orange', ar: 'برتقال مسكّر', en: 'Candied Orange', cat: 'dark' },
  { id: 'coffee', ar: 'قهوة إسبريسو', en: 'Espresso', cat: 'dark' },
  { id: 'lotus', ar: 'لوتس', en: 'Lotus Biscoff', cat: 'milk' },
  { id: 'raspberry', ar: 'توت العليق', en: 'Raspberry', cat: 'white' },
  { id: 'coconut', ar: 'جوز الهند', en: 'Coconut', cat: 'white' },
  { id: 'medjool', ar: 'تمر مجدول', en: 'Medjool Date', cat: 'dates' },
  { id: 'date-almond', ar: 'تمر باللوز', en: 'Date & Almond', cat: 'dates' },
]

const A = (ar, en) => ({ ar, en })
export const PRODUCTS = [
  { id: 'signature-truffle', cat: ['dark'], price: 45, old: 55, rating: 4.9, reviews: 128, img: IMG.truffle, pure: true, featured: true,
    name: A('ترافل مودا الكلاسيك', 'Moda Signature Truffle'),
    desc: A('ترافل داكن ٧٠٪ مغطى بالكاكاو الخام، محشو بجاناش ناعم يذوب في الفم. مصنوع يدوياً قطعة قطعة.', 'A 70% dark truffle dusted with raw cocoa, filled with a silky ganache that melts on the tongue. Hand-rolled piece by piece.'),
    fillings: ['ganache', 'orange', 'coffee'], allergens: A('حليب، قد يحتوي على آثار مكسرات', 'Milk; may contain traces of nuts'), weight: '25g' },
  { id: 'praline-bonbon', cat: ['milk', 'nuts'], price: 35, rating: 4.8, reviews: 96, img: IMG.bonbon, featured: true,
    name: A('بونبون البرالين', 'Praline Bonbon'),
    desc: A('قشرة شوكولاتة بالحليب لامعة مع حشوة برالين مقرمشة.', 'Glossy milk chocolate shell with a crunchy praline heart.'),
    fillings: ['hazelnut', 'pistachio', 'almond', 'caramel', 'lotus'], allergens: A('حليب، بندق، لوز، فستق، جلوتين', 'Milk, hazelnut, almond, pistachio, gluten'), weight: '18g' },
  { id: 'pure-dark-bar', cat: ['dark'], price: 75, rating: 5.0, reviews: 54, img: IMG.bar, pure: true, featured: true, badge: A('جديد', 'New'),
    name: A('لوح مودا بيور الداكن', 'MODA PURE Dark Bar'),
    desc: A('من خط MODA PURE: ١٠٠٪ طبيعي، بدون زيوت مهدرجة، محلى بسكر القصب.', 'From the MODA PURE line: 100% natural, zero hydrogenated oils, sweetened with cane sugar.'),
    fillings: ['ganache', 'almond', 'orange'], allergens: A('قد يحتوي على آثار مكسرات', 'May contain traces of nuts'), weight: '80g' },
  { id: 'date-delight', cat: ['dates', 'dark'], price: 25, rating: 4.9, reviews: 211, img: IMG.dates, featured: true,
    name: A('تمر مودا المغطى', 'Moda Date Delight'),
    desc: A('تمر مجدول فاخر محشو باللوز ومغطى بالشوكولاتة — مثالي لرمضان.', 'Premium Medjool dates stuffed with almond and enrobed in chocolate — a Ramadan favourite.'),
    fillings: ['medjool', 'date-almond', 'pistachio'], allergens: A('لوز، فستق، حليب', 'Almond, pistachio, milk'), weight: '20g' },
  { id: 'white-pearl', cat: ['white'], price: 15, rating: 4.7, reviews: 73, img: IMG.white,
    name: A('لؤلؤة بيضاء', 'White Pearl'),
    desc: A('شوكولاتة بيضاء كريمية بحشوات فاكهية منعشة.', 'Creamy white chocolate with bright fruity fillings.'),
    fillings: ['raspberry', 'coconut', 'lotus'], allergens: A('حليب، جوز الهند', 'Milk, coconut'), weight: '15g' },
  { id: 'mini-bites', cat: ['milk', 'nuts'], price: 5, rating: 4.8, reviews: 340, img: IMG.pieces, badge: A('ميني', 'Mini'),
    name: A('ميني بايتس', 'Mini Bites'),
    desc: A('قطع صغيرة يومية بسعر بسيط — لذة كل يوم.', 'Little everyday treats at a little price.'),
    fillings: ['hazelnut', 'caramel', 'coconut', 'coffee'], allergens: A('حليب، بندق', 'Milk, hazelnut'), weight: '8g' },
  { id: 'box-6', cat: ['box'], price: 75, rating: 4.9, reviews: 88, img: IMG.box,
    name: A('علبة هدية ٦ قطع', 'Gift Box · 6 pcs'), desc: A('تشكيلة مختارة من ٦ قطع في علبة فاخرة بشريط ذهبي.', 'A curated selection of 6 pieces in a luxe box with gold ribbon.'),
    fillings: [], allergens: A('حليب، مكسرات', 'Milk, nuts'), weight: '150g' },
  { id: 'box-12', cat: ['box'], price: 150, rating: 4.9, reviews: 102, img: IMG.nuts, featured: true,
    name: A('علبة هدية ١٢ قطعة', 'Gift Box · 12 pcs'), desc: A('١٢ قطعة من أشهر نكهاتنا.', '12 of our most-loved flavours.'),
    fillings: [], allergens: A('حليب، مكسرات', 'Milk, nuts'), weight: '300g' },
  { id: 'box-24', cat: ['box'], price: 300, old: 340, rating: 5.0, reviews: 61, img: IMG.hero,
    name: A('علبة هدية ٢٤ قطعة', 'Gift Box · 24 pcs'), desc: A('العلبة الملكية: ٢٤ قطعة لمناسباتك الكبيرة.', 'The royal box: 24 pieces for your grandest occasions.'),
    fillings: [], allergens: A('حليب، مكسرات', 'Milk, nuts'), weight: '600g' },
]

export const BOX_SIZES = [
  { size: 6, price: 75 }, { size: 9, price: 110 }, { size: 12, price: 150 }, { size: 16, price: 200 }, { size: 24, price: 300 },
]

export const OFFERS = [
  { id: 'daily', tag: A('عرض اليوم', 'Deal of the day'), title: A('ميني بايتس ×٢٠ بـ ٨٠ جنيه', '20 Mini Bites for 80 EGP'), desc: A('بدلاً من ١٠٠ جنيه — حتى منتصف الليل.', 'Instead of 100 EGP — until midnight.'), img: IMG.pieces, code: 'DAILY20' },
  { id: 'ramadan', tag: A('رمضان كريم', 'Ramadan'), title: A('صندوق رمضان: تمر وشوكولاتة', 'Ramadan Box: Dates & Chocolate'), desc: A('٢٤ قطعة تمر مغطى + فانوس هدية.', '24 chocolate dates + a gift lantern.'), img: IMG.dates, code: 'RAMADAN15' },
  { id: 'eid', tag: A('عيد سعيد', 'Eid'), title: A('باقة العيد العائلية', 'Eid Family Bundle'), desc: A('علبتين ١٢ قطعة + توصيل مجاني.', 'Two 12-pc boxes + free delivery.'), img: IMG.box, code: 'EID10' },
]


export const REVIEWS = [
  { name: 'يوسف ح.', en: 'Youssef H.', text: A('ميني بايتس بقت إدماني اليومي، وسعرها مناسب جداً.', 'Mini Bites are my daily addiction — and so affordable.'), stars: 5 },
  { name: 'ليلى س.', en: 'Laila S.', text: A('صممت علبة باسم بنتي في عيد ميلادها وكانت مفاجأة رائعة.', 'I built a box with my daughter\'s name for her birthday — a beautiful surprise.'), stars: 5 },
  { name: 'سارة م.', en: 'Sara M.', text: A('أحلى شوكولاتة جربتها، والسعر ممتاز مقارنة بالبراندات التانية!', 'The best chocolate I have tried, and a great price compared to other brands!'), stars: 5 },
  { name: 'أحمد ك.', en: 'Ahmed K.', text: A('طلبت علبة هدية لمراتي والتغليف كان فخم جداً.', 'Ordered a gift box for my wife — the packaging was stunning.'), stars: 5 },
  { name: 'منى ع.', en: 'Mona A.', text: A('خط MODA PURE رائع، طعم طبيعي وصحي.', 'The MODA PURE line is amazing — natural and wholesome.'), stars: 5 },
]

export const INSTAGRAM = [
  { id: 'ig1', img: IMG.truffle, likes: 842, caption: A('ترافل الكلاسيك ✨', 'Signature truffles ✨') },
  { id: 'ig2', img: IMG.bonbon, likes: 615, caption: A('برالين بالبندق', 'Hazelnut praline') },
  { id: 'ig3', img: IMG.box, likes: 1204, caption: A('علبة هدية لأحلى مناسبة', 'Gift box for your special day') },
  { id: 'ig4', img: IMG.dates, likes: 977, caption: A('تمر رمضان 🌙', 'Ramadan dates 🌙') },
  { id: 'ig5', img: IMG.white, likes: 533, caption: A('لؤلؤة بيضاء بالتوت', 'White pearl raspberry') },
  { id: 'ig6', img: IMG.nuts, likes: 701, caption: A('MODA PURE 🌿', 'MODA PURE 🌿') },
].map((p) => ({ ...p, url: 'https://instagram.com/modasweets' }))

export const POSTS = [
  { id: 'hot-chocolate', img: IMG.kitchen, date: '2026-09-20', cat: A('وصفات', 'Recipes'),
    title: A('شوكولاتة ساخنة على طريقة مودا', 'Moda-Style Hot Chocolate'),
    body: A('ذوّب ٨٠ جم من لوح مودا بيور الداكن في كوب حليب دافئ، أضف رشة قرفة وملح بحري، واخفق حتى يصبح القوام كريمياً. قدّمها مع قطعة ترافل للمزيد من الفخامة.', 'Melt 80g of MODA PURE Dark Bar into a cup of warm milk, add a pinch of cinnamon and sea salt, and whisk until creamy. Serve with a truffle on the side for extra indulgence.') },
  { id: 'gift-guide', img: IMG.box, date: '2026-09-02', cat: A('أفكار هدايا', 'Gift Ideas'),
    title: A('دليل هدايا الشوكولاتة لكل مناسبة', 'A Chocolate Gift Guide for Every Occasion'),
    body: A('للخطوبة: علبة ٢٤ قطعة مع اسم العروسين. لعيد الميلاد: صمم علبتك بنكهات الشخص المفضلة. للشكر: علبة ٦ قطع مع كارت رسالة.', 'Engagements: a 24-piece box with the couple\'s names. Birthdays: build a box of their favourite flavours. Thank-yous: a 6-piece box with a printed card.') },
  { id: 'date-truffles', img: IMG.dates, date: '2026-08-15', cat: A('وصفات', 'Recipes'),
    title: A('ترافل التمر الصحي في ١٥ دقيقة', '15-Minute Healthy Date Truffles'),
    body: A('اطحن كوب تمر منزوع النوى مع نصف كوب لوز، شكّلها كرات، ثم غطّها بالشوكولاتة الداكنة المذابة ورشة فستق.', 'Blend a cup of pitted dates with half a cup of almonds, roll into balls, dip in melted dark chocolate and sprinkle with pistachio.') },
]

export const CONTACT = { whatsapp: '201000000000', phone: '+20 100 000 0000', email: 'hello@modasweets.com', instagram: 'https://instagram.com/modasweets', facebook: 'https://facebook.com/modasweets', tiktok: 'https://tiktok.com/@modasweets' }

// ── Live catalog (hydrated from /api/catalog in the browser, from the DB on the server) ──
// Arrays are mutated in place so every importer sees the update.
const replace = (arr, next) => { if (Array.isArray(next)) arr.splice(0, arr.length, ...next) }
export function setCatalog({ products, fillings, boxSizes } = {}) { replace(PRODUCTS, products); replace(FILLINGS, fillings); replace(BOX_SIZES, boxSizes) }
export const visibleProducts = () => PRODUCTS.filter((p) => p.visible !== false)
