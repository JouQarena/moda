// Fallback content (same shape as the GROQ projections in src/lib/content.js).
// Used when VITE_SANITY_PROJECT_ID is not set or Sanity is unreachable. Import into Sanity with `node cms/seed-export.js`.
import { IMG } from '../data.js'
const A = (ar, en) => ({ ar, en })
const p = (ar, en) => A([{ _type: 'block', style: 'normal', children: [{ text: ar }] }], [{ _type: 'block', style: 'normal', children: [{ text: en }] }])
// Build bilingual portable-text from [[style, ar, en], ...]
const blocks = (rows) => {
  const mk = (i) => rows.flatMap(([style, ...t]) => style === 'ul' || style === 'ol' ? t[i].map((x) => ({ _type: 'block', style: 'normal', listItem: style === 'ul' ? 'bullet' : 'number', children: [{ text: x }] })) : [{ _type: 'block', style, children: [{ text: t[i] }] }])
  return { ar: mk(0), en: mk(1) }
}
const Y = new Date().getFullYear()

// Offers & bundles are managed in /admin (stored in the DB) — nothing seasonal is hardcoded.
export const offers = []

export const bundles = []

export const posts = [
  { slug: 'moda-hot-chocolate', category: 'recipes', publishedAt: `${Y}-09-20`, author: 'Moda Kitchen', cover: IMG.kitchen, relatedProducts: ['pure-dark-bar', 'signature-truffle'],
    title: A('شوكولاتة ساخنة على طريقة مودا', 'Moda-Style Hot Chocolate'), excerpt: A('كوب كريمي غني بلوح MODA PURE الداكن في ١٠ دقائق.', 'A rich, velvety cup made with the MODA PURE dark bar in 10 minutes.'),
    recipe: { prepMinutes: 10, serves: 2, ingredients: A('٨٠ جم لوح MODA PURE الداكن\n٢ كوب حليب كامل الدسم\nرشة قرفة\nرشة ملح بحري\nكريمة مخفوقة للتزيين', '80g MODA PURE dark bar\n2 cups whole milk\nPinch of cinnamon\nPinch of sea salt\nWhipped cream to serve') },
    body: blocks([['normal', 'لا شيء يضاهي كوب شوكولاتة ساخنة حقيقية في ليلة شتوية. السر؟ شوكولاتة نقية بدون زيوت مهدرجة.', 'Nothing beats a cup of real hot chocolate on a winter night. The secret? Pure chocolate with no hydrogenated oils.'],
      ['h2', 'طريقة التحضير', 'Method'], ['ol', ['سخّن الحليب على نار هادئة دون أن يغلي.', 'قطّع اللوح وأضفه تدريجياً مع التقليب.', 'أضف القرفة والملح واخفق حتى يصبح القوام كريمياً.', 'قدّمها مع كريمة مخفوقة وقطعة ترافل.'], ['Warm the milk gently without boiling.', 'Chop the bar and whisk it in gradually.', 'Add cinnamon and salt, whisk until silky.', 'Serve with whipped cream and a truffle on the side.']],
      ['blockquote', 'نصيحة مودا: رشة صغيرة من الملح تبرز نكهة الكاكاو بشكل مدهش.', 'Moda tip: a tiny pinch of salt makes the cocoa flavour pop.']]) },
  { slug: 'chocolate-gift-guide', category: 'gifts', publishedAt: `${Y}-09-02`, author: 'Moda Sweets', cover: IMG.box, relatedProducts: ['box-12', 'box-24'],
    title: A('دليل هدايا الشوكولاتة لكل مناسبة', 'A Chocolate Gift Guide for Every Occasion'), excerpt: A('من الخطوبة لعيد الميلاد — اختر العلبة المناسبة.', 'From engagements to birthdays — pick the perfect box.'),
    body: blocks([['normal', 'الشوكولاتة هي اللغة العالمية للحب والامتنان. إليك اختياراتنا لكل مناسبة:', 'Chocolate is the universal language of love and gratitude. Here are our picks for every occasion:'],
      ['h2', 'للخطوبة وكتب الكتاب', 'Engagements & weddings'], ['normal', 'علبة ٢٤ قطعة مع اسم العروسين بالذهبي على الغطاء، وشريط كريمي.', 'A 24-piece box with the couple\'s names in gold on the lid and a cream ribbon.'],
      ['h2', 'لعيد الميلاد', 'Birthdays'], ['normal', 'صمم علبتك بنكهات الشخص المفضلة واكتب رسالة على الكارت المطبوع.', 'Build a box of their favourite flavours with a message on the printed card.'],
      ['h2', 'للشكر والتقدير', 'Thank-yous'], ['ul', ['علبة ٦ قطع — ٧٥ ج.م فقط', 'كارت رسالة مجاني', 'توصيل في نفس اليوم لبعض المناطق'], ['6-piece box — only 75 EGP', 'Free message card', 'Same-day delivery in some areas']]]) },
  { slug: 'date-truffles', category: 'recipes', publishedAt: `${Y}-08-15`, author: 'Moda Kitchen', cover: IMG.dates, relatedProducts: ['date-delight'],
    title: A('ترافل التمر الصحي في ١٥ دقيقة', '15-Minute Healthy Date Truffles'), excerpt: A('حلوى رمضانية بدون سكر مضاف.', 'A Ramadan treat with no added sugar.'),
    recipe: { prepMinutes: 15, serves: 12, ingredients: A('كوب تمر منزوع النوى\nنصف كوب لوز\n١٠٠ جم شوكولاتة داكنة\nفستق مجروش', '1 cup pitted dates\n½ cup almonds\n100g dark chocolate\nCrushed pistachio') },
    body: blocks([['normal', 'وصفة سريعة وصحية تناسب السحور والإفطار.', 'A quick, wholesome recipe perfect for suhoor or iftar.'], ['ol', ['اطحن التمر واللوز حتى يتماسك الخليط.', 'شكّل كرات صغيرة وبرّدها ١٠ دقائق.', 'غطّها بالشوكولاتة المذابة ورشّ الفستق.'], ['Blend dates and almonds until sticky.', 'Roll into small balls and chill 10 minutes.', 'Dip in melted chocolate and sprinkle pistachio.']]]) },
  { slug: 'inside-our-kitchen', category: 'stories', publishedAt: `${Y}-07-28`, author: 'Moda Sweets', cover: IMG.bonbon, relatedProducts: ['praline-bonbon'],
    title: A('يوم في مطبخ مودا', 'A Day in the Moda Kitchen'), excerpt: A('كيف تُصنع ٢٠٠٠ قطعة يدوياً كل يوم.', 'How 2,000 pieces are made by hand every day.'),
    body: blocks([['normal', 'يبدأ يومنا في السادسة صباحاً بتطبيع الشوكولاتة على الرخام — خطوة تمنحها اللمعة والقرمشة المميزة.', 'Our day starts at 6am tempering chocolate on marble — the step that gives it that signature shine and snap.'], ['h2', 'لماذا يدوي؟', 'Why handmade?'], ['normal', 'لأن الآلة لا تشعر. كل قطعة تمر بين أيدي فريقنا ٤ مرات على الأقل قبل أن تصل إليك.', 'Because machines don\'t care. Every piece passes through our team\'s hands at least four times before it reaches you.']]) },
]

export const about = {
  heading: A('من مطبخ صغير… إلى قلوبكم', 'From a small kitchen… to your heart'),
  quote: A('بدأنا من مطبخ صغير وحلم كبير: أن تصبح الشوكولاتة الفاخرة لحظة سعادة في متناول كل بيت مصري.', 'We started with a small kitchen and a big dream: to make luxury chocolate an everyday joy for every Egyptian home.'),
  hero: IMG.kitchen, storyImage: IMG.truffle,
  story: blocks([['normal', 'في عام ٢٠٢٠، وسط هدوء البيوت، بدأت مودا في مطبخ منزلي صغير بالقاهرة. وصفات العائلة، شوكولاتة بلجيكية، والكثير من الصبر.', 'In 2020, amid quiet homes, Moda began in a small home kitchen in Cairo. Family recipes, Belgian chocolate, and a lot of patience.'],
    ['normal', 'كانت الفكرة بسيطة: لماذا تكون الشوكولاتة الفاخرة حكراً على المناسبات الكبيرة؟ قررنا أن نقدم جودة البراندات العالمية بسعر عادل — دون أي تنازل.', 'The idea was simple: why should luxury chocolate be reserved for grand occasions? We set out to offer global-brand quality at a fair price — without compromise.'],
    ['normal', 'اليوم، ما زالت كل قطعة تُصنع يدوياً بنفس الشغف. وفي ٢٠٢٦ أطلقنا MODA PURE: شوكولاتة طبيعية ١٠٠٪ بدون زيوت مهدرجة.', 'Today every piece is still made by hand with the same passion. And in 2026 we launched MODA PURE: 100% natural chocolate with no hydrogenated oils.']]),
  milestones: [{ year: '2020', text: A('البداية في مطبخ المنزل بوصفات العائلة', 'Born in a home kitchen with family recipes') }, { year: '2022', text: A('أول ١٠٠٠ عميل عبر إنستجرام وواتساب', 'First 1,000 customers via Instagram & WhatsApp') }, { year: '2023', text: A('أول ورشة يدوية و+٥٠٠٠ عميل سعيد', 'First artisan workshop & 5,000+ happy clients') }, { year: '2026', text: A('إطلاق خط MODA PURE الطبيعي ١٠٠٪', 'Launch of the 100% natural MODA PURE line') }],
  values: [{ icon: '✋', title: A('يدوي ١٠٠٪', '100% Handmade'), text: A('لا خطوط إنتاج — فقط أيدٍ ماهرة وقلوب محبة.', 'No production lines — only skilled hands and loving hearts.') }, { icon: '💰', title: A('فخامة بسعر عادل', 'Fair-priced luxury'), text: A('جودة البراندات العالمية بسعر أقل من المنافسين.', 'Global-brand quality at a lower price than competitors.') }, { icon: '🌿', title: A('مكونات نقية', 'Pure ingredients'), text: A('كوفرتور بلجيكي ومكسرات طازجة وتمور مصرية.', 'Belgian couverture, fresh nuts and Egyptian dates.') }, { icon: '❄️', title: A('تصلك كما خرجت', 'Arrives perfect'), text: A('تغليف عازل وصناديق ثلج لكل طلب.', 'Insulated packaging and ice boxes on every order.') }],
}

// Address & contact info live in ONE DB record edited in /admin → Settings (see server/catalog.js siteSettings).

const pol = (slug, title, rows) => ({ slug, title, updatedAt: `${Y}-10-01`, body: blocks(rows) })
export const policies = [
  pol('returns', A('سياسة الاسترجاع والاستبدال', 'Return & Refund Policy'), [
    ['normal', 'رضاك هو أولويتنا. نظراً لأن الشوكولاتة منتج غذائي قابل للتلف، نطبق السياسة التالية وفقاً لقانون حماية المستهلك المصري رقم ١٨١ لسنة ٢٠١٨.', 'Your satisfaction is our priority. Because chocolate is a perishable food product, the following policy applies in line with Egyptian Consumer Protection Law No. 181 of 2018.'],
    ['h2', 'المنتجات التالفة أو الخاطئة', 'Damaged or incorrect items'], ['normal', 'إذا وصل طلبك تالفاً أو ذائباً أو مختلفاً عما طلبت، تواصل معنا خلال ٢٤ ساعة من الاستلام مع صورة للمنتج والتغليف، وسنقوم باستبداله مجاناً أو رد المبلغ كاملاً.', 'If your order arrives damaged, melted or different from what you ordered, contact us within 24 hours of delivery with a photo of the product and packaging and we will replace it free of charge or issue a full refund.'],
    ['h2', 'الإلغاء', 'Cancellations'], ['ul', ['يمكن الإلغاء مجاناً خلال ساعتين من الطلب وقبل بدء التحضير.', 'العلب المخصصة (بالاسم أو الكارت المطبوع) لا يمكن إلغاؤها بعد بدء التحضير.', 'لا يمكن إرجاع المنتجات السليمة بعد الاستلام لأسباب تتعلق بسلامة الغذاء.'], ['Orders can be cancelled free of charge within 2 hours and before preparation begins.', 'Personalised boxes (name or printed card) cannot be cancelled once preparation starts.', 'Intact products cannot be returned after delivery for food-safety reasons.']],
    ['h2', 'رد المبالغ', 'Refunds'], ['normal', 'يتم رد المبالغ المدفوعة إلكترونياً خلال ٧–١٤ يوم عمل لنفس وسيلة الدفع. طلبات الدفع عند الاستلام تُرد عبر محفظة إلكترونية أو إنستاباي.', 'Electronic payments are refunded within 7–14 business days to the original method. Cash-on-delivery orders are refunded via mobile wallet or InstaPay.'],
    ['h2', 'التواصل', 'Contact'], ['normal', 'واتساب: {whatsapp} · البريد: {email}', 'WhatsApp: {whatsapp} · Email: {email}']]),
  pol('terms', A('شروط الاستخدام', 'Terms of Use'), [
    ['normal', 'باستخدامك لموقع مودا شوكليت (modasweets.com) أو الطلب منه، فإنك توافق على الشروط التالية.', 'By using or ordering from the Moda Sweets website (modasweets.com) you agree to the following terms.'],
    ['h2', 'الطلبات والأسعار', 'Orders & pricing'], ['ul', ['جميع الأسعار بالجنيه المصري وتشمل ضريبة القيمة المضافة.', 'نحتفظ بالحق في تعديل الأسعار والعروض دون إشعار مسبق؛ السعر المؤكد هو سعر لحظة الطلب.', 'يُعتبر الطلب مؤكداً بعد استلام رسالة التأكيد.'], ['All prices are in Egyptian Pounds and include VAT.', 'We may change prices and offers without notice; the confirmed price is the one at the time of ordering.', 'An order is confirmed once you receive the confirmation message.']],
    ['h2', 'التوصيل', 'Delivery'], ['ul', ['التوصيل متاح حالياً داخل محافظة القاهرة فقط.', 'التوصيل مجاني للطلبات التي تبلغ ١٠٠٠ ج.م أو أكثر بعد الخصم.', 'تُشحن جميع الطلبات في صناديق عازلة مع ثلج للحفاظ على جودة الشوكولاتة.'], ['Delivery is currently available within Cairo only.', 'Delivery is free on orders of 1000 EGP or more after discounts.', 'All orders ship in insulated boxes with ice packs to protect the chocolate.']],
    ['h2', 'الكوبونات', 'Coupons'], ['normal', 'لا يمكن الجمع بين أكثر من كوبون في الطلب الواحد. لكل كوبون شروطه (حد أدنى، تاريخ انتهاء، أول طلب).', 'Only one coupon per order. Each coupon has its own conditions (minimum, expiry, first order).'],
    ['h2', 'المنتجات اليدوية', 'Handmade products'], ['normal', 'الصور توضيحية؛ قد يختلف الشكل قليلاً لأن كل قطعة تُصنع يدوياً. يرجى مراجعة معلومات مسببات الحساسية لكل منتج.', 'Images are illustrative; appearance may vary slightly as every piece is handmade. Please review allergen information for each product.'],
    ['h2', 'الملكية الفكرية', 'Intellectual property'], ['normal', 'جميع المحتويات والشعار والصور مملوكة لمودا شوكليت ولا يجوز استخدامها دون إذن كتابي.', 'All content, the logo and images are owned by Moda Sweets and may not be used without written permission.']]),
  pol('privacy', A('سياسة الخصوصية', 'Privacy Policy'), [
    ['normal', 'نحترم خصوصيتك ونلتزم بحماية بياناتك وفقاً لقانون حماية البيانات الشخصية المصري رقم ١٥١ لسنة ٢٠٢٠.', 'We respect your privacy and protect your data in line with Egyptian Personal Data Protection Law No. 151 of 2020.'],
    ['h2', 'البيانات التي نجمعها', 'Data we collect'], ['ul', ['الاسم ورقم الموبايل والبريد الإلكتروني', 'عنوان التوصيل', 'سجل الطلبات والمفضلة', 'بيانات الاستخدام عبر ملفات تعريف الارتباط وGoogle Analytics'], ['Name, mobile number and email', 'Delivery address', 'Order history and wishlist', 'Usage data via cookies and Google Analytics']],
    ['h2', 'كيف نستخدمها', 'How we use it'], ['normal', 'لمعالجة طلباتك وتوصيلها، إرسال تحديثات الطلب عبر البريد وSMS، وتحسين تجربتك. لا نبيع بياناتك لأي طرف ثالث.', 'To process and deliver your orders, send order updates by email and SMS, and improve your experience. We never sell your data.'],
    ['h2', 'الدفع', 'Payments'], ['normal', 'تتم المدفوعات عبر Paymob وفق معايير PCI-DSS. لا نخزن بيانات بطاقتك على خوادمنا.', 'Payments are processed by Paymob under PCI-DSS standards. We never store your card details.'],
    ['h2', 'حقوقك', 'Your rights'], ['normal', 'يمكنك طلب الاطلاع على بياناتك أو تعديلها أو حذفها في أي وقت عبر {email}، ويمكنك إيقاف الرسائل التسويقية من صفحة حسابك.', 'You may request access to, correction or deletion of your data at any time via {email}, and opt out of marketing from your account page.']]),
]
