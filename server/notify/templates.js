// Bilingual (AR primary) email + SMS templates. SMS kept ≤ 160 Latin / 70 Arabic chars per segment where possible.
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const egp = (n) => `${Number(n).toLocaleString('en-US')} EGP`
const STATUS = {
  new: ['استلمنا طلبك', 'Order received', '📝'], confirmed: ['تم تأكيد طلبك', 'Order confirmed', '✓'], preparing: ['طلبك قيد التحضير يدوياً', 'Your order is being handcrafted', '🍫'],
  out_for_delivery: ['طلبك في الطريق إليك', 'Your order is on its way', '🚚'], delivered: ['تم توصيل طلبك', 'Your order was delivered', '🎁'],
  cancelled: ['تم إلغاء طلبك', 'Your order was cancelled', '✕'],
}
export const STATUS_LABELS = STATUS
const APP = () => process.env.APP_URL || 'http://localhost:5173'
const C = { choco: '#3E2723', caramel: '#D7A86E', cream: '#FFF8F0', gold: '#C9A86A', ink: '#2B2B2B' }

function layout(title, inner) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;background:${C.cream};font-family:Tahoma,Arial,sans-serif;color:${C.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden">
<tr><td align="center" style="background:${C.choco};padding:28px"><img src="${APP()}/brand/logo-mark.png" width="64" height="70" alt="Moda Sweets - مودا شوكليت" style="display:block"><div style="color:${C.gold};letter-spacing:4px;font-size:12px;margin-top:8px">MODA SWEETS</div></td></tr>
<tr><td style="padding:32px 28px">${inner}</td></tr>
<tr><td align="center" style="background:${C.cream};padding:18px;font-size:11px;color:#8a7a70">مودا شوكليت · القاهرة · <a href="${APP()}" style="color:${C.gold}">modasweets.com</a><br>Handmade with love in Cairo</td></tr>
</table></td></tr></table></body></html>`
}
const btn = (href, label) => `<a href="${href}" style="display:inline-block;background:${C.choco};color:${C.cream};padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px">${label}</a>`
const itemsTable = (o) => `<table width="100%" style="border-collapse:collapse;font-size:13px;margin:18px 0">${o.totals.lines.map((l) => `<tr><td style="padding:8px 0;border-bottom:1px solid #f0e6da">${l.qty}× ${esc(l.nameEn || l.id)}${l.custom?.name ? ` – ${esc(l.custom.name)}` : ''}</td><td align="left" style="border-bottom:1px solid #f0e6da">${egp(l.unit * l.qty)}</td></tr>`).join('')}
<tr><td style="padding-top:10px">المجموع الفرعي</td><td align="left">${egp(o.totals.subtotal)}</td></tr>
${o.totals.offerDiscount ? `<tr><td style="color:green">خصم العروض</td><td align="left" style="color:green">−${egp(o.totals.offerDiscount)}</td></tr>` : ''}
${o.totals.discount ? `<tr><td style="color:green">خصم (${o.totals.coupon})</td><td align="left" style="color:green">−${egp(o.totals.discount)}</td></tr>` : ''}
<tr><td>التوصيل</td><td align="left">${o.totals.shipping ? egp(o.totals.shipping) : 'مجاني'}</td></tr>
<tr><td style="font-weight:bold;font-size:15px;color:${C.choco};padding-top:8px">الإجمالي</td><td align="left" style="font-weight:bold;font-size:15px;color:${C.choco}">${egp(o.totals.total)}</td></tr></table>`

export const templates = {
  contact_message: ({ message: m }) => ({
    subject: `📩 رسالة جديدة من ${m.name} — ${m.topic}`,
    html: layout('New message', `<h2 style="color:${C.choco}">رسالة جديدة من نموذج التواصل</h2><p><b>${esc(m.name)}</b> · ${esc(m.email)} · ${esc(m.phone)}</p><p style="background:${C.cream};padding:14px;border-radius:10px;white-space:pre-wrap">${esc(m.message)}</p>`),
    sms: null, staff: true,
  }),
  otp: ({ code }) => ({ sms: `Moda Sweets: كود التحقق ${code} صالح لمدة ٥ دقائق. لا تشاركه مع أحد.` }),
  password_reset: ({ user, url }) => ({
    subject: 'إعادة تعيين كلمة المرور · Reset your password — Moda Sweets',
    html: layout('Reset password', `<h1 style="font-family:Georgia,serif;color:${C.choco};margin:0 0 12px">إعادة تعيين كلمة المرور</h1><p style="line-height:1.8">مرحباً ${esc(user.name || '')}، اضغط الزر لاختيار كلمة مرور جديدة. الرابط صالح لمدة ٣٠ دقيقة.<br/>Hi ${esc(user.name || '')}, tap the button to choose a new password. The link is valid for 30 minutes.</p><p style="text-align:center;margin:26px 0">${btn(url, 'كلمة مرور جديدة · New password')}</p><p style="font-size:12px;color:#888;line-height:1.7">لم تطلب ذلك؟ تجاهل هذه الرسالة وستبقى كلمة مرورك كما هي.<br/>Didn’t ask for this? Ignore this email — your password stays the same.</p>`),
    sms: null,
  }),
  welcome: ({ user }) => ({
    subject: 'أهلاً بك في مودا شوكليت 🍫 Welcome to Moda Sweets',
    html: layout('Welcome', `<h1 style="font-family:Georgia,serif;color:${C.choco};margin:0 0 12px">أهلاً ${esc(user.name || '')} 🤍</h1><p style="line-height:1.8">سعداء بانضمامك! استخدم كود <b style="color:${C.gold}">MODA10</b> للحصول على خصم ١٠٪ على أول طلب.</p><p dir="ltr" style="color:#888;font-size:13px">Welcome! Use code MODA10 for 10% off your first order.</p><p style="text-align:center;margin-top:24px">${btn(APP() + '/#/shop', 'تسوق الآن · Shop now')}</p>`),
    sms: null,
  }),
  order_confirmed: ({ order: o }) => ({
    subject: `استلمنا طلبك #${o.id} – Moda Sweets`,
    html: layout('Order received', `<h1 style="font-family:Georgia,serif;color:${C.choco};margin:0">شكراً ${esc(o.customer.name)}!</h1><p style="line-height:1.8">استلمنا طلبك <b>#${o.id}</b> وسنقوم بتأكيده قريباً، ومن المتوقع أن يصلك خلال ${o.totals.area?.eta === 2 ? '٤٨' : '٢٤'} ساعة إلى ${esc(o.address.street)}، ${o.totals.area?.ar || ''}.</p>
      <p style="font-size:13px;color:#666">الدفع: ${o.payment.method === 'cod' ? 'عند الاستلام' : 'مدفوع إلكترونياً ✓'}</p>${itemsTable(o)}
      <p style="background:${C.cream};padding:12px;border-radius:10px;font-size:12px">❄️ يُشحن طلبك في صندوق ثلج عازل للحفاظ على الشوكولاتة.</p><p style="text-align:center;margin-top:24px">${btn(`${APP()}/#/order/${o.id}`, 'تتبع الطلب · Track order')}</p>`),
    sms: `Moda Sweets: استلمنا طلبك #${o.id} بقيمة ${o.totals.total} ج.م. تتبع: ${APP()}/#/track?id=${o.id}`,
  }),
  payment_failed: ({ order: o }) => ({
    subject: `لم يكتمل الدفع للطلب #${o.id}`,
    html: layout('Payment failed', `<h2 style="color:${C.choco}">لم تكتمل عملية الدفع</h2><p>طلبك #${o.id} محفوظ. يمكنك إعادة المحاولة أو اختيار الدفع عند الاستلام.</p><p style="text-align:center">${btn(`${APP()}/#/order/${o.id}`, 'إكمال الطلب · Complete order')}</p>`),
    sms: `Moda Sweets: لم يكتمل الدفع لطلبك #${o.id}. أكمل طلبك: ${APP()}/#/order/${o.id}`,
  }),
  order_status: ({ order: o, status }) => {
    const [ar, en, icon] = STATUS[status] || [status, status, '•']
    return {
      subject: `${icon} ${ar} #${o.id} · ${en}`,
      html: layout(en, `<p style="font-size:42px;text-align:center;margin:0">${icon}</p><h1 style="font-family:Georgia,serif;color:${C.choco};text-align:center">${ar}</h1><p dir="ltr" style="text-align:center;color:#888">${en} — #${o.id}</p>
        ${status === 'out_for_delivery' ? '<p style="text-align:center">المندوب في الطريق، يرجى إبقاء هاتفك متاحاً.</p>' : ''}${status === 'delivered' ? `<p style="text-align:center">نتمنى أن تستمتع بها! شاركنا رأيك ⭐</p>` : ''}
        <p style="text-align:center;margin-top:24px">${btn(`${APP()}/#/order/${o.id}`, 'عرض الطلب · View order')}</p>`),
      sms: `Moda Sweets: ${ar} #${o.id}.${status === 'out_for_delivery' ? ' يرجى إبقاء هاتفك متاحاً.' : ''}${status === 'delivered' ? ' بالهنا والشفا 🍫' : ''}`,
    }
  },
}
