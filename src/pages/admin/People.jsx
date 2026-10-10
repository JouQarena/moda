import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../store'
import { Stars } from '../../components/ui'
import { useLoad, aapi, useAdmin, Card, PageTitle, Spinner, Status, money, dt, Btn, Input, Select, Field, Toggle, Loc, Drawer, Confirm, Table, Td, Empty, useForm, errText, ImageField, Textarea } from './kit'

// ───────── Reviews ─────────
function Reviews() {
  const { t, lang } = useStore(); const [st, setSt] = useState('pending'); const { data, reload } = useLoad('/reviews?status=' + st)
  return <>
    <PageTitle title={t('التقييمات', 'Reviews')} sub={t('التقييمات الجديدة لا تظهر حتى تتم الموافقة عليها', 'New reviews stay hidden until approved')} />
    <div className="flex gap-2 mb-3">{[['pending', 'بانتظار المراجعة', 'Pending'], ['approved', 'منشورة', 'Approved'], ['', 'الكل', 'All']].map(([k, a, e]) => <button key={k} onClick={() => setSt(k)} className={`px-3.5 py-1.5 rounded-full text-xs border ${st === k ? 'bg-choco text-cream border-choco' : 'bg-white border-choco/10'}`}>{t(a, e)}</button>)}</div>
    {!data ? <Spinner /> : !data.items.length ? <Card><Empty>{t('لا توجد تقييمات', 'No reviews')}</Empty></Card> : <div className="grid md:grid-cols-2 gap-3">{data.items.map((r) => <Card key={r.id} className="p-4"><div className="flex justify-between items-start gap-2"><div><b className="text-choco">{r.name}</b> <Stars n={r.stars} /><p className="text-[11px] text-ink/40">{r.productId} · {dt(r.createdAt, lang)}</p></div><span className={`text-[11px] px-2 py-0.5 rounded-full ${r.status === 'approved' ? 'bg-green-50 text-green-800' : 'bg-yellow-50 text-yellow-800'}`}>{r.status === 'approved' ? t('منشور', 'Approved') : t('معلق', 'Pending')}</span></div>
      <p className="text-sm mt-2 whitespace-pre-wrap">{r.comment}</p>
      <div className="flex gap-2 mt-3">{r.status !== 'approved' && <Btn kind="gold" onClick={async () => { await aapi(`/reviews/${r.id}/approve`, { method: 'POST' }); reload() }}>✓ {t('موافقة', 'Approve')}</Btn>}<Confirm onYes={async () => { await aapi('/reviews/' + r.id, { method: 'DELETE' }); reload() }} /></div></Card>)}</div>}
  </>
}

// ───────── Customers ─────────
function Customers() {
  const { t, lang } = useStore(); const [q, setQ] = useState(''); const { data } = useLoad('/customers?q=' + encodeURIComponent(q)); const [open, setOpen] = useState(null); const detail = useLoad(open ? '/customers/' + encodeURIComponent(open) : '/meta', [open])
  return <>
    <PageTitle title={t('العملاء', 'Customers')} sub={data && t(`${data.items.length} عميل (مسجلين وزوار)`, `${data.items.length} customers (registered & guests)`)} />
    <Card className="p-3 mb-3"><Input placeholder={t('بحث بالاسم أو الهاتف أو البريد', 'Search name, phone or email')} value={q} onChange={(e) => setQ(e.target.value)} /></Card>
    <Card>{!data ? <Spinner /> : !data.items.length ? <Empty>—</Empty> : <Table head={[t('العميل', 'Customer'), t('الهاتف', 'Phone'), t('الطلبات', 'Orders'), t('إجمالي الإنفاق', 'Spent'), t('آخر طلب', 'Last order'), '']}>
      {data.items.map((c) => <tr key={c.key} onClick={() => setOpen(c.key)} className="hover:bg-cream/60 cursor-pointer"><Td><p className="font-medium text-choco">{c.name || '—'}</p><p className="text-[11px] text-ink/40" dir="ltr">{c.email}</p></Td><Td dir="ltr" className="text-xs">{c.phone || '—'}</Td><Td>{c.orders}</Td><Td>{money(c.spent, lang)}</Td><Td className="text-xs">{c.last ? dt(c.last, lang, { dateStyle: 'medium' }) : '—'}</Td><Td><span className={`text-[10px] px-2 py-0.5 rounded-full ${c.registered ? 'bg-gold/15 text-choco' : 'bg-ink/5 text-ink/50'}`}>{c.registered ? t('مسجل', 'Account') : t('زائر', 'Guest')}</span></Td></tr>)}
    </Table>}</Card>
    <Drawer open={!!open} onClose={() => setOpen(null)} wide title={detail.data?.customer?.name || t('العميل', 'Customer')}>
      {!detail.data?.customer ? <Spinner /> : <div className="space-y-4">
        <Card className="p-4 text-sm grid sm:grid-cols-2 gap-2"><p><span className="text-ink/50">{t('الهاتف', 'Phone')}:</span> <span dir="ltr">{detail.data.customer.phone || '—'}</span></p><p><span className="text-ink/50">{t('البريد', 'Email')}:</span> <span dir="ltr">{detail.data.customer.email || '—'}</span></p>{detail.data.customer.createdAt && <p><span className="text-ink/50">{t('منذ', 'Since')}:</span> {dt(detail.data.customer.createdAt, lang, { dateStyle: 'medium' })}</p>}{detail.data.customer.providers && <p><span className="text-ink/50">{t('الدخول', 'Sign-in')}:</span> {detail.data.customer.providers.join(', ')}</p>}</Card>
        {detail.data.customer.addresses?.length > 0 && <Card className="p-4 text-sm"><h3 className="font-serif text-choco mb-2">{t('العناوين', 'Addresses')}</h3>{detail.data.customer.addresses.map((a) => <p key={a.id} className="text-xs py-1">{a.label} — {a.street}</p>)}</Card>}
        <Card><h3 className="font-serif text-choco p-4 pb-0">{t('سجل الطلبات', 'Order history')}</h3>{detail.data.orders.length ? <ul className="divide-y divide-choco/5">{detail.data.orders.map((o) => <li key={o.id}><Link to={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-cream/60 text-sm"><b className="font-mono text-xs" dir="ltr">#{o.id}</b><span className="text-xs text-ink/50">{dt(o.createdAt, lang, { dateStyle: 'medium' })}</span><Status s={o.status} /><span className="ms-auto">{money(o.total, lang)}</span><span className="w-full text-[11px] text-ink/50">{o.items}</span></Link></li>)}</ul> : <Empty>—</Empty>}</Card>
      </div>}
    </Drawer>
  </>
}

// ───────── Blog ─────────
function PostForm({ item, onClose, onSaved }) {
  const { t } = useStore(); const F = useForm(item ? { ...item } : { slug: '', title: { ar: '', en: '' }, excerpt: { ar: '', en: '' }, category: 'recipes', cover: '', publishedAt: new Date().toISOString().slice(0, 10), author: 'Moda Kitchen', published: false, relatedProducts: [], bodyText: { ar: '', en: '' }, recipe: null }); const { f, set, errors } = F
  const save = () => F.run(async (v) => { const { id, body, createdAt, updatedAt, _id, ...b } = v; const r = item ? await aapi('/posts/' + item.id, { method: 'PUT', body: b }) : await aapi('/posts', { method: 'POST', body: b }); onSaved(r.item) }).catch(() => {})
  return <Drawer open onClose={onClose} wide title={item ? t('تعديل مقال', 'Edit post') : t('مقال جديد', 'New post')} footer={<>{F.err && <span className="text-sm text-red-700 me-auto self-center">{errText(F.err, t)}</span>}<Btn kind="ghost" onClick={onClose}>{t('إلغاء', 'Cancel')}</Btn><Btn disabled={F.busy} onClick={save}>{t('حفظ', 'Save')}</Btn></>}>
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3"><Field label="Slug" error={errors.slug}><Input dir="ltr" className="font-mono" value={f.slug} onChange={(e) => set('slug')(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /></Field><Field label={t('التصنيف', 'Category')}><Select value={f.category} onChange={set('category')}><option value="recipes">{t('وصفات', 'Recipes')}</option><option value="gifts">{t('أفكار هدايا', 'Gift ideas')}</option><option value="stories">{t('قصص', 'Stories')}</option></Select></Field><Field label={t('تاريخ النشر', 'Publish date')} error={errors.publishedAt}><Input type="date" value={String(f.publishedAt || '').slice(0, 10)} onChange={set('publishedAt')} /></Field></div>
      <Loc label={t('العنوان', 'Title')} value={f.title} onChange={set('title')} error={errors.title} max={140} />
      <Loc label={t('مقتطف', 'Excerpt')} value={f.excerpt} onChange={set('excerpt')} area max={300} />
      <Field label={t('صورة الغلاف', 'Cover')} error={errors.cover}><ImageField max={1} value={f.cover ? [f.cover] : []} onChange={(v) => set('cover')(v[0] || '')} /></Field>
      <p className="text-[11px] text-ink/50 bg-cream rounded-lg p-2" dir="ltr">Formatting: <code>## Heading</code> · <code>### Sub</code> · <code>- bullet</code> · <code>1. step</code> · <code>&gt; quote</code></p>
      <div className="grid sm:grid-cols-2 gap-3"><Field label={t('المحتوى · عربي', 'Body · Arabic')}><Textarea dir="rtl" rows={12} value={f.bodyText?.ar || ''} onChange={(e) => set('bodyText')({ ...f.bodyText, ar: e.target.value })} /></Field><Field label="Body · English"><Textarea dir="ltr" rows={12} value={f.bodyText?.en || ''} onChange={(e) => set('bodyText')({ ...f.bodyText, en: e.target.value })} /></Field></div>
      <div className="grid grid-cols-2 gap-3"><Field label={t('الكاتب', 'Author')}><Input value={f.author || ''} onChange={set('author')} /></Field><div className="flex items-end pb-2"><Toggle checked={!!f.published} onChange={set('published')} label={t('منشور', 'Published')} /></div></div>
    </div></Drawer>
}
function Blog() {
  const { t, lang } = useStore(); const { data, reload } = useLoad('/posts'); const meta = useLoad('/meta').data; const [edit, setEdit] = useState(null)
  if (!data) return <Spinner />
  return <>
    <PageTitle title={t('المدونة', 'Blog')} actions={<>{meta?.sanity && meta.studioUrl && <a href={meta.studioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center px-4 py-2 rounded-xl text-sm border border-choco/15 bg-white text-choco">Sanity Studio ↗</a>}<Btn onClick={() => setEdit('new')}>＋ {t('مقال', 'Post')}</Btn></>} />
    {data.sanity && <p className="mb-4 text-sm bg-gold/10 text-choco rounded-xl px-4 py-3">⚠️ {t('Sanity مفعل: المتجر يعرض مقالات Sanity. المقالات هنا محلية (احتياطية).', 'Sanity is configured: the storefront shows Sanity posts. Posts here are the local fallback.')}</p>}
    <Card><Table head={[t('المقال', 'Post'), t('التصنيف', 'Category'), t('التاريخ', 'Date'), t('الحالة', 'State'), '']}>{data.items.map((p) => <tr key={p.id} className="hover:bg-cream/60"><Td><div className="flex items-center gap-3">{p.cover && <img src={p.cover} alt="" className="w-12 h-10 rounded-lg object-cover" />}<button onClick={() => setEdit(p)} className="text-start text-choco hover:text-gold font-medium">{t(p.title)}</button></div></Td><Td className="text-xs">{p.category}</Td><Td className="text-xs">{String(p.publishedAt).slice(0, 10)}</Td><Td><span className={`text-[11px] px-2 py-0.5 rounded-full ${p.published ? 'bg-green-50 text-green-800' : 'bg-ink/5 text-ink/50'}`}>{p.published ? t('منشور', 'Published') : t('مسودة', 'Draft')}</span></Td><Td className="text-end whitespace-nowrap"><a href={`#/blog/${p.slug}`} target="_blank" rel="noreferrer" className="text-xs text-gold me-2">↗</a><Btn kind="ghost" onClick={() => setEdit(p)}>{t('تعديل', 'Edit')}</Btn> <Confirm onYes={async () => { await aapi('/posts/' + p.id, { method: 'DELETE' }); reload() }}><Btn kind="danger">✕</Btn></Confirm></Td></tr>)}</Table></Card>
    {edit && <PostForm item={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
  </>
}

// ───────── Admin users ─────────
function AdminForm({ item, onClose, onSaved }) {
  const { t } = useStore(); const F = useForm(item ? { ...item, password: '' } : { email: '', name: '', role: 'staff', password: '' }); const { f, set, errors } = F
  const save = () => F.run(async (v) => { const body = { name: v.name, role: v.role, ...(v.password ? { password: v.password } : {}), ...(item ? {} : { email: v.email }) }; const r = item ? await aapi('/admins/' + item.id, { method: 'PUT', body }) : await aapi('/admins', { method: 'POST', body }); onSaved(r.item) }).catch(() => {})
  return <Drawer open onClose={onClose} title={item ? t('تعديل مستخدم', 'Edit user') : t('مستخدم جديد', 'New user')} footer={<>{F.err && <span className="text-sm text-red-700 me-auto self-center">{errText(F.err, t)}</span>}<Btn kind="ghost" onClick={onClose}>{t('إلغاء', 'Cancel')}</Btn><Btn disabled={F.busy} onClick={save}>{t('حفظ', 'Save')}</Btn></>}>
    <div className="space-y-4">
      <Field label={t('البريد', 'Email')} error={errors.email}><Input dir="ltr" type="email" disabled={!!item} value={f.email} onChange={set('email')} /></Field>
      <Field label={t('الاسم', 'Name')} error={errors.name}><Input value={f.name} onChange={set('name')} /></Field>
      {!item?.owner && <Field label={t('الدور', 'Role')} hint={t('الموظف: الطلبات فقط', 'Staff: orders only')}><Select value={f.role} onChange={set('role')}><option value="staff">{t('موظف', 'Staff')}</option><option value="admin">{t('مدير', 'Admin')}</option>{item && <option value="customer">{t('عميل (إلغاء الصلاحية)', 'Customer (remove access)')}</option>}</Select></Field>}
      {!item && <p className="text-[11px] text-ink/50 bg-cream rounded-lg p-2">{t('إذا كان للبريد حساب عميل بالفعل، ستتم ترقيته ويستخدم نفس صفحة تسجيل الدخول. كلمة المرور مطلوبة فقط للحسابات الجديدة.', 'If this email already has a customer account it is upgraded and keeps using the normal login page. Password is only required for new accounts.')}</p>}
      <Field label={item ? t('كلمة مرور جديدة (اختياري)', 'New password (optional)') : t('كلمة المرور', 'Password')} error={errors.password && t('١٠ أحرف على الأقل، حروف وأرقام', '10+ chars, letters and digits')} hint={item ? null : t('اختياري إذا كان الحساب موجوداً', 'Optional if the account already exists')}><Input dir="ltr" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
    </div></Drawer>
}
function Admins() {
  const { t, lang } = useStore(); const { me } = useAdmin(); const { data, reload } = useLoad('/admins'); const [edit, setEdit] = useState(null); const [err, setErr] = useState(null)
  if (!data) return <Spinner />
  return <>
    <PageTitle title={t('مستخدمو لوحة الإدارة', 'Admin users')} actions={<Btn onClick={() => setEdit('new')}>＋ {t('مستخدم', 'User')}</Btn>} />
    {err && <p className="mb-3 text-sm text-red-700 bg-red-50 rounded-xl px-4 py-2">{err}</p>}
    <Card><Table head={[t('المستخدم', 'User'), t('الدور', 'Role'), t('آخر دخول', 'Last login'), '']}>{data.items.map((a) => <tr key={a.id}><Td><p className="font-medium text-choco">{a.name} {a.owner && <span className="text-[10px] bg-gold text-choco rounded-full px-2 py-0.5 ms-1">👑 {t('المدير الرئيسي', 'Main admin')}</span>} {a.id === me.id && <span className="text-[10px] text-gold">({t('أنت', 'you')})</span>}</p><p className="text-[11px] text-ink/40" dir="ltr">{a.email}</p></Td><Td><span className={`text-[11px] px-2 py-0.5 rounded-full ${a.role === 'admin' ? 'bg-choco text-gold' : 'bg-cream text-choco'}`}>{a.role === 'admin' ? t('مدير', 'Admin') : t('موظف', 'Staff')}</span></Td><Td className="text-xs">{dt(a.lastLoginAt, lang)}</Td>
      <Td className="text-end whitespace-nowrap">{(!a.owner || a.id === me.id) && <Btn kind="ghost" onClick={() => setEdit(a)}>{t('تعديل', 'Edit')}</Btn>} {a.id !== me.id && !a.owner && <Confirm text={t('إلغاء صلاحية لوحة الإدارة؟ سيبقى حساب العميل.', 'Remove dashboard access? The customer account stays.')} onYes={async () => { setErr(null); try { await aapi('/admins/' + a.id, { method: 'DELETE' }); reload() } catch (e) { setErr(errText(e, t)) } }}><Btn kind="danger">✕</Btn></Confirm>}</Td></tr>)}</Table></Card>
    {edit && <AdminForm item={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
  </>
}

// ───────── Audit ─────────
const ACT = { 'order.status': '🔄', 'product.price_change': '💲', 'giftbox.price_change': '💲', 'shipping.price_change': '💲', 'auth.login': '🔑', 'auth.login_failed': '⛔', 'orders.export': '⬇' }
const short = (v) => { const j = JSON.stringify(v); return j && j.length > 140 ? j.slice(0, 140) + '…' : j }
const diffView = (d) => d && Object.keys(d).length ? Object.entries(d).slice(0, 12).map(([k, { from, to }]) => <div key={k} className="font-mono text-[11px] break-all" dir="ltr"><b>{k}</b>: <span className="text-red-700">{short(from)}</span> → <span className="text-green-700">{short(to)}</span></div>) : null
function Audit() {
  const { t, lang } = useStore(); const [a, setA] = useState(''); const { data } = useLoad('/audit?action=' + a); const [open, setOpen] = useState(null)
  return <>
    <PageTitle title={t('سجل التدقيق', 'Audit log')} sub={t('كل التعديلات وتغييرات الحالة والأسعار وعمليات الدخول', 'Every edit, status change, price change and sign-in')} />
    <div className="flex flex-wrap gap-2 mb-3">{[['', 'الكل', 'All'], ['order', 'الطلبات', 'Orders'], ['product', 'المنتجات', 'Products'], ['giftbox', 'العلب', 'Gift box'], ['shipping', 'الشحن', 'Shipping'], ['coupons', 'الكوبونات', 'Coupons'], ['admin', 'المستخدمون', 'Users'], ['site', 'الإعدادات', 'Settings'], ['auth', 'الدخول', 'Sign-ins']].map(([k, x, e]) => <button key={k} onClick={() => setA(k)} className={`px-3.5 py-1.5 rounded-full text-xs border ${a === k ? 'bg-choco text-cream border-choco' : 'bg-white border-choco/10'}`}>{t(x, e)}</button>)}</div>
    <Card>{!data ? <Spinner /> : !data.items.length ? <Empty>—</Empty> : <ul className="divide-y divide-choco/5">{data.items.map((x) => <li key={x.id} className="p-4 text-sm"><button className="w-full text-start flex flex-wrap items-center gap-x-3 gap-y-1" onClick={() => setOpen(open === x.id ? null : x.id)}><span>{ACT[x.action] || '•'}</span><b className="font-mono text-xs text-choco">{x.action}</b>{x.target && <span className="font-mono text-xs text-ink/60" dir="ltr">{x.target}</span>}{x.diff?.status?.to && <Status s={x.diff.status.to} />}{x.diff?.price && <span className="text-xs">{x.diff.price.from} → <b>{x.diff.price.to}</b> EGP</span>}<span className="ms-auto text-[11px] text-ink/40">{x.email} · {dt(x.at, lang)} · {x.ip}</span></button>
      {open === x.id && <div className="mt-2 bg-cream rounded-xl p-3 space-y-1">{diffView(x.diff) || <p className="text-xs text-ink/40">—</p>}</div>}</li>)}</ul>}</Card>
  </>
}

export default function People({ tab }) { return { reviews: <Reviews />, customers: <Customers />, blog: <Blog />, admins: <Admins />, audit: <Audit /> }[tab] }
