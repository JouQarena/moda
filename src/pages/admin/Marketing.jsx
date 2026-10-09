import { useState } from 'react'
import { useStore } from '../../store'
import { useLoad, aapi, Card, PageTitle, Spinner, money, dt, Btn, Input, Select, Field, Toggle, Loc, Drawer, Confirm, Table, Td, Empty, useForm, errText, ImageField } from './kit'

const day = (iso) => (iso ? String(iso).slice(0, 10) : '')
const local = (iso) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 16) : '')
const Foot = ({ F, onClose, onSave, t }) => <>{F.err && <span className="text-sm text-red-700 me-auto self-center">{errText(F.err, t)}</span>}<Btn kind="ghost" onClick={onClose}>{t('إلغاء', 'Cancel')}</Btn><Btn disabled={F.busy} onClick={onSave}>{t('حفظ', 'Save')}</Btn></>
const strip = (o) => { const { id, createdAt, updatedAt, used, _id, ...r } = o; return r }

// ───────── Coupons ─────────
function CouponForm({ item, onClose, onSaved }) {
  const { t } = useStore(); const F = useForm(item || { code: '', type: 'percent', value: 10, min: 0, expires: '', usageLimit: null, firstOrder: false, active: true, label: { ar: '', en: '' } }); const { f, set, errors } = F
  const save = () => F.run(async (v) => { const body = { ...strip(v), code: v.code.toUpperCase(), expires: day(v.expires) }; const r = item ? await aapi('/coupons/' + item.id, { method: 'PUT', body }) : await aapi('/coupons', { method: 'POST', body }); onSaved(r.item) }).catch(() => {})
  return <Drawer open onClose={onClose} title={item ? t('تعديل كوبون', 'Edit coupon') : t('كوبون جديد', 'New coupon')} footer={<Foot F={F} onClose={onClose} onSave={save} t={t} />}>
    <div className="space-y-4">
      <Field label={t('الكود', 'Code')} error={errors.code} hint="A–Z 0–9 _ -"><Input dir="ltr" className="font-mono uppercase" disabled={!!item} value={f.code} onChange={(e) => set('code')(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label={t('النوع', 'Type')} error={errors.type}><Select value={f.type} onChange={set('type')}><option value="percent">{t('نسبة ٪', 'Percent %')}</option><option value="fixed">{t('مبلغ ثابت', 'Fixed EGP')}</option><option value="freeship">{t('شحن مجاني', 'Free shipping')}</option></Select></Field>
        {f.type !== 'freeship' && <Field label={f.type === 'percent' ? '%' : 'EGP'} error={errors.value}><Input type="number" min="0" max={f.type === 'percent' ? 100 : undefined} value={f.value ?? ''} onChange={set('value')} /></Field>}</div>
      <div className="grid grid-cols-2 gap-3"><Field label={t('حد أدنى للطلب', 'Minimum subtotal')} error={errors.min}><Input type="number" min="0" value={f.min ?? ''} onChange={set('min')} /></Field><Field label={t('ينتهي في', 'Expires')} error={errors.expires}><Input type="date" value={day(f.expires)} onChange={set('expires')} /></Field></div>
      <div className="grid grid-cols-2 gap-3"><Field label={t('حد الاستخدام', 'Usage limit')} error={errors.usageLimit} hint={t('فارغ = غير محدود', 'Empty = unlimited')}><Input type="number" min="1" value={f.usageLimit ?? ''} onChange={set('usageLimit')} /></Field>{item && <Field label={t('مرات الاستخدام', 'Times used')}><Input disabled value={item.used || 0} /></Field>}</div>
      <Loc label={t('الوصف', 'Label')} value={f.label} onChange={set('label')} error={errors.label} max={60} />
      <div className="flex gap-5"><Toggle checked={f.active} onChange={set('active')} label={t('مفعل', 'Active')} /><Toggle checked={f.firstOrder} onChange={set('firstOrder')} label={t('أول طلب فقط', 'First order only')} /></div>
    </div></Drawer>
}
function Coupons() {
  const { t, lang } = useStore(); const { data, reload } = useLoad('/coupons'); const [edit, setEdit] = useState(null)
  if (!data) return <Spinner />
  const state = (c) => !c.active ? ['معطل', 'Disabled', 'bg-ink/5 text-ink/50'] : c.expires && new Date(c.expires + 'T23:59:59') < new Date() ? ['منتهي', 'Expired', 'bg-red-50 text-red-700'] : c.usageLimit && (c.used || 0) >= c.usageLimit ? ['مستنفد', 'Exhausted', 'bg-yellow-50 text-yellow-800'] : ['فعال', 'Live', 'bg-green-50 text-green-800']
  const toggle = async (c) => { await aapi('/coupons/' + c.id, { method: 'PUT', body: { active: !c.active } }); reload() }
  return <>
    <PageTitle title={t('الكوبونات', 'Coupons')} actions={<Btn onClick={() => setEdit('new')}>＋ {t('كوبون', 'Coupon')}</Btn>} />
    <Card>{!data.items.length ? <Empty>—</Empty> : <Table head={[t('الكود', 'Code'), t('الخصم', 'Discount'), t('الحد الأدنى', 'Min'), t('الاستخدام', 'Usage'), t('ينتهي', 'Expires'), t('الحالة', 'State'), '']}>
      {data.items.map((c) => { const [a, e, cls] = state(c); return <tr key={c.id} className="hover:bg-cream/60"><Td><button onClick={() => setEdit(c)} className="font-mono font-bold text-choco hover:text-gold" dir="ltr">{c.code}</button>{c.firstOrder && <span className="ms-1 text-[10px] text-gold">1st</span>}<p className="text-[11px] text-ink/40">{t(c.label)}</p></Td>
        <Td>{c.type === 'percent' ? `${c.value}%` : c.type === 'fixed' ? money(c.value, lang) : t('شحن مجاني', 'Free ship')}</Td><Td>{c.min ? money(c.min, lang) : '—'}</Td><Td>{c.used || 0}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</Td><Td className="text-xs">{c.expires || '—'}</Td>
        <Td><span className={`text-[11px] px-2 py-1 rounded-full ${cls}`}>{t(a, e)}</span></Td>
        <Td className="text-end whitespace-nowrap"><Btn kind="ghost" onClick={() => toggle(c)}>{c.active ? t('تعطيل', 'Disable') : t('تفعيل', 'Enable')}</Btn> <Confirm onYes={async () => { await aapi('/coupons/' + c.id, { method: 'DELETE' }); reload() }}><Btn kind="danger">✕</Btn></Confirm></Td></tr> })}
    </Table>}</Card>
    {edit && <CouponForm item={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
  </>
}

// ───────── Shipping ─────────
function Shipping() {
  const { t, lang } = useStore(); const { data, setData } = useLoad('/shipping'); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false)
  if (!data) return <Spinner />
  const set = (k, v) => setData({ ...data, [k]: v }); const upd = (i, p) => set('areas', data.areas.map((a, j) => (j === i ? { ...a, ...p } : a)))
  const num = (v) => (v === '' ? null : Number(v))
  const save = async () => { setBusy(true); setMsg(null); try { await aapi('/shipping', { method: 'PUT', body: data }); setMsg(['ok', t('تم الحفظ ✓', 'Saved ✓')]) } catch (e) { setMsg(['err', Object.entries(e.data?.fields || {}).map(([k, v]) => `${k}: ${v}`).join(' · ') || errText(e, t)]) } finally { setBusy(false) } }
  return <>
    <PageTitle title={t('الشحن والتوصيل', 'Shipping & delivery')} sub={t('القاهرة فقط', 'Cairo only')} actions={<Btn disabled={busy} onClick={save}>{t('حفظ', 'Save')}</Btn>} />
    {msg && <p className={`mb-4 text-sm rounded-xl px-4 py-2 ${msg[0] === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{msg[1]}</p>}
    <Card className="p-5 mb-4 grid sm:grid-cols-3 gap-4">
      <Field label={t('رسوم التوصيل الافتراضية', 'Default delivery fee')} hint="EGP"><Input type="number" min="0" value={data.flatFee ?? ''} onChange={(e) => set('flatFee', num(e.target.value))} /></Field>
      <Field label={t('توصيل مجاني فوق', 'Free delivery over')} hint="EGP"><Input type="number" min="0" value={data.freeShip ?? ''} onChange={(e) => set('freeShip', num(e.target.value))} /></Field>
      <Field label={t('تنبيه المخزون المنخفض عند', 'Low-stock alert at')}><Input type="number" min="0" value={data.lowStock ?? ''} onChange={(e) => set('lowStock', num(e.target.value))} /></Field>
      <div className="sm:col-span-3"><Loc label={t('ملاحظة صندوق الثلج', 'Ice-box note')} value={data.iceNote} onChange={(v) => set('iceNote', v)} max={200} /></div>
    </Card>
    <Card><div className="flex justify-between items-center p-5 pb-2"><h2 className="font-serif text-lg text-choco">{t('المناطق', 'Areas')}</h2><Btn kind="ghost" onClick={() => set('areas', [...data.areas, { id: 'area-' + Date.now().toString(36), ar: '', en: '', fee: null, eta: 1, active: true }])}>＋ {t('منطقة', 'Area')}</Btn></div>
      <Table head={['عربي', 'English', t('رسوم خاصة', 'Fee override'), t('أيام', 'ETA days'), t('مفعلة', 'Active'), '']}>{data.areas.map((a, i) => <tr key={i} className={a.active === false ? 'opacity-60' : ''}>
        <Td><Input dir="rtl" value={a.ar} onChange={(e) => upd(i, { ar: e.target.value })} /></Td><Td><Input dir="ltr" value={a.en} onChange={(e) => upd(i, { en: e.target.value })} /></Td>
        <Td><Input type="number" min="0" className="w-28" placeholder={String(data.flatFee)} value={a.fee ?? ''} onChange={(e) => upd(i, { fee: num(e.target.value) })} /></Td>
        <Td><Input type="number" min="1" max="7" className="w-20" value={a.eta ?? 1} onChange={(e) => upd(i, { eta: num(e.target.value) })} /></Td>
        <Td><Toggle checked={a.active !== false} onChange={(v) => upd(i, { active: v })} /></Td><Td><button onClick={() => set('areas', data.areas.filter((_, j) => j !== i))} className="text-red-700 text-xs">✕</button></Td></tr>)}</Table>
      <p className="text-[11px] text-ink/40 p-4">{t('اترك الرسوم فارغة لاستخدام الرسوم الافتراضية.', 'Leave the fee empty to use the default fee.')}</p></Card>
  </>
}

// ───────── Offers & bundles ─────────
const DTYPE = { percent: ['نسبة مئوية', 'Percentage'], fixed: ['مبلغ ثابت', 'Fixed amount'], bundle: ['سعر باقة', 'Bundle price'] }
export const offerLabel = (o, t, lang) => o.discountType === 'percent' ? `-${o.value}%` : o.discountType === 'fixed' ? `-${money(o.value, lang)}` : money(o.value, lang)
function OfferForm({ item, products, categories, onClose, onSaved }) {
  const { t, lang } = useStore()
  const F = useForm(item ? { ...item, products: item.products || [], categories: item.categories || [] } : { title: { ar: '', en: '' }, description: { ar: '', en: '' }, image: '', discountType: 'percent', value: 10, products: [], categories: [], startsAt: new Date().toISOString(), endsAt: null, active: false }); const { f, set, setF, errors } = F
  const save = () => F.run(async (v) => { const { title, description, image, discountType, value, products: pr, categories: ca, startsAt, endsAt, active } = v; const body = { title, description, image, discountType, value, products: pr, categories: discountType === 'bundle' ? [] : ca, startsAt, endsAt, active }; const r = item ? await aapi('/offers/' + item.id, { method: 'PUT', body }) : await aapi('/offers', { method: 'POST', body }); onSaved(r.item) }).catch(() => {})
  const togg = (k, id) => setF((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((y) => y !== id) : [...x[k], id] }))
  const E = { percent_1_100: ['بين ١ و ١٠٠', 'Between 1 and 100'], bundle_needs_2_products: ['اختر منتجين على الأقل', 'Pick at least 2 products'], before_start: ['يجب أن يكون بعد البداية', 'Must be after the start'], unknown_product: ['منتج غير موجود', 'Unknown product'], bundle_products_only: ['الباقة للمنتجات فقط', 'Bundles use products only'], required: ['مطلوب', 'Required'] }
  const er = (k) => errors[k] && (E[errors[k]] ? t(...E[errors[k]]) : errors[k])
  const worth = f.products.reduce((s, id) => s + (products.find((p) => p.id === id)?.price || 0), 0)
  return <Drawer open onClose={onClose} wide title={item ? t('تعديل عرض', 'Edit offer') : t('عرض جديد', 'New offer')} footer={<Foot F={F} onClose={onClose} onSave={save} t={t} />}>
    <div className="space-y-4">
      <Toggle checked={!!f.active} onChange={set('active')} label={f.active ? t('مفعل — يظهر للعملاء خلال الفترة المحددة', 'Active — shown to customers within its dates') : t('غير مفعل', 'Inactive')} />
      <Loc label={t('العنوان', 'Title')} value={f.title} onChange={set('title')} error={errors.title} max={100} />
      <Loc label={t('الوصف', 'Description')} value={f.description} onChange={set('description')} error={errors.description} area max={400} />
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label={t('نوع الخصم', 'Discount type')} error={er('discountType')}><Select value={f.discountType} onChange={set('discountType')}>{Object.entries(DTYPE).map(([k, v]) => <option key={k} value={k}>{t(...v)}</option>)}</Select></Field>
        <Field label={f.discountType === 'percent' ? t('النسبة ٪', 'Percent %') : f.discountType === 'fixed' ? t('الخصم لكل قطعة (ج.م)', 'EGP off each unit') : t('سعر الباقة (ج.م)', 'Bundle price (EGP)')} error={er('value')}
          hint={f.discountType === 'bundle' ? t(`قطعة واحدة من كل منتج مختار · القيمة الفعلية ${worth} ج.م`, `One of each selected product · worth ${worth} EGP`) : null}><Input type="number" min="0" value={f.value ?? ''} onChange={set('value')} /></Field>
      </div>
      <Field label={f.discountType === 'bundle' ? t('منتجات الباقة', 'Bundle products') : t('ينطبق على المنتجات', 'Applies to products')} error={er('products')} hint={f.discountType !== 'bundle' && !f.products.length && !f.categories.length ? t('بدون اختيار = كل المنتجات', 'None selected = all products') : null}>
        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">{products.map((p) => <button type="button" key={p.id} onClick={() => togg('products', p.id)} className={`px-3 py-1.5 rounded-full text-xs border ${f.products.includes(p.id) ? 'bg-choco text-cream border-choco' : 'bg-white border-choco/15'}`}>{t(p.name)} · {p.price}</button>)}</div></Field>
      {f.discountType !== 'bundle' && <Field label={t('أو الأقسام', 'Or categories')} error={er('categories')}><div className="flex flex-wrap gap-2">{categories.map((c) => <button type="button" key={c.id} onClick={() => togg('categories', c.id)} className={`px-3 py-1.5 rounded-full text-xs border ${f.categories.includes(c.id) ? 'bg-gold text-choco border-gold' : 'bg-white border-choco/15'}`}>{t(c)}</button>)}</div></Field>}
      <div className="grid grid-cols-2 gap-3"><Field label={t('تاريخ البداية', 'Start date')} error={er('startsAt')}><Input type="datetime-local" value={local(f.startsAt)} onChange={(e) => set('startsAt')(e.target.value ? new Date(e.target.value).toISOString() : null)} /></Field><Field label={t('تاريخ الانتهاء', 'End date')} error={er('endsAt')} hint={t('فارغ = بدون انتهاء', 'Empty = no end')}><Input type="datetime-local" value={local(f.endsAt)} onChange={(e) => set('endsAt')(e.target.value ? new Date(e.target.value).toISOString() : null)} /></Field></div>
      <Field label={t('الصورة', 'Image')} error={errors.image}><ImageField max={1} value={f.image ? [f.image] : []} onChange={(v) => set('image')(v[0] || '')} /></Field>
      <p className="text-[11px] text-ink/50 bg-cream rounded-lg p-2">{t('يُطبَّق الخصم تلقائياً على السلة والدفع من الخادم. الباقات تُطبَّق أولاً، ثم أفضل خصم واحد لكل قطعة.', 'The discount is applied automatically by the server at cart & checkout. Bundles apply first, then the single best discount per item.')}</p>
    </div></Drawer>
}
function BundleForm({ item, products, onClose, onSaved }) {
  const { t, lang } = useStore(); const F = useForm(item || { slug: '', season: 'ramadan', title: { ar: '', en: '' }, description: { ar: '', en: '' }, image: '', price: null, compareAt: null, freeDelivery: false, stock: null, startsAt: null, endsAt: null, active: true, items: [] }); const { f, set, setF, errors } = F
  const save = () => F.run(async (v) => { const body = strip(v); delete body.slugCurrent; const r = item ? await aapi('/bundles/' + item.id, { method: 'PUT', body }) : await aapi('/bundles', { method: 'POST', body }); onSaved(r.item) }).catch(() => {})
  const worth = (f.items || []).reduce((a, i) => a + (products.find((p) => p.id === i.productId)?.price || 0) * i.qty, 0)
  return <Drawer open onClose={onClose} wide title={item ? t('تعديل باقة', 'Edit bundle') : t('باقة جديدة', 'New bundle')} footer={<Foot F={F} onClose={onClose} onSave={save} t={t} />}>
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3"><Field label="Slug" error={errors.slug}><Input dir="ltr" className="font-mono" value={f.slug} onChange={(e) => set('slug')(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /></Field><Field label={t('الموسم', 'Season')}><Select value={f.season} onChange={set('season')}><option value="ramadan">{t('رمضان', 'Ramadan')}</option><option value="eid">{t('العيد', 'Eid')}</option><option value="all-year">{t('طوال العام', 'All year')}</option></Select></Field></div>
      <Loc label={t('العنوان', 'Title')} value={f.title} onChange={set('title')} error={errors.title} max={100} />
      <Loc label={t('الوصف', 'Description')} value={f.description} onChange={set('description')} area max={300} />
      <Field label={t('المحتويات', 'Contents')} error={errors.items}><div className="space-y-2">{(f.items || []).map((it, i) => <div key={i} className="flex gap-2"><Select value={it.productId} onChange={(e) => setF((x) => ({ ...x, items: x.items.map((y, j) => (j === i ? { ...y, productId: e.target.value } : y)) }))}>{products.map((p) => <option key={p.id} value={p.id}>{t(p.name)} · {p.price}</option>)}</Select><Input type="number" min="1" className="w-24" value={it.qty} onChange={(e) => setF((x) => ({ ...x, items: x.items.map((y, j) => (j === i ? { ...y, qty: Number(e.target.value) } : y)) }))} /><button type="button" onClick={() => setF((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))} className="text-red-700 px-2">✕</button></div>)}
        <Btn type="button" kind="ghost" onClick={() => setF((x) => ({ ...x, items: [...(x.items || []), { productId: products[0]?.id, qty: 1 }] }))}>＋ {t('منتج', 'Product')}</Btn><p className="text-[11px] text-ink/40">{t('القيمة الفعلية', 'Items worth')}: {money(worth, lang)}</p></div></Field>
      <div className="grid grid-cols-3 gap-3"><Field label={t('سعر الباقة', 'Bundle price')} error={errors.price}><Input type="number" min="1" value={f.price ?? ''} onChange={set('price')} /></Field><Field label={t('قبل الخصم', 'Compare-at')}><Input type="number" min="0" value={f.compareAt ?? ''} onChange={set('compareAt')} /></Field><Field label={t('المخزون', 'Stock')}><Input type="number" min="0" value={f.stock ?? ''} onChange={set('stock')} /></Field></div>
      <div className="grid grid-cols-2 gap-3"><Field label={t('يبدأ', 'Starts')} error={errors.startsAt}><Input type="datetime-local" value={local(f.startsAt)} onChange={(e) => set('startsAt')(e.target.value || null)} /></Field><Field label={t('ينتهي', 'Ends')} error={errors.endsAt}><Input type="datetime-local" value={local(f.endsAt)} onChange={(e) => set('endsAt')(e.target.value || null)} /></Field></div>
      <Field label={t('الصورة', 'Image')} error={errors.image}><ImageField max={1} value={f.image ? [f.image] : []} onChange={(v) => set('image')(v[0] || '')} /></Field>
      <div className="flex gap-5"><Toggle checked={!!f.active} onChange={set('active')} label={t('مفعلة', 'Active')} /><Toggle checked={!!f.freeDelivery} onChange={set('freeDelivery')} label={t('توصيل مجاني', 'Free delivery')} /></div>
    </div></Drawer>
}
function Offers() {
  const { t, lang } = useStore(); const offers = useLoad('/offers'); const bundles = useLoad('/bundles'); const products = useLoad('/products'); const meta = useLoad('/meta').data
  const [eo, setEo] = useState(null); const [eb, setEb] = useState(null)
  if (!offers.data || !bundles.data || !products.data) return <Spinner />
  const live = (x) => (x.discountType ? x.active === true : x.active !== false) && (!x.startsAt || new Date(x.startsAt) <= new Date()) && (!x.endsAt || new Date(x.endsAt) > new Date())
  const Live = ({ x }) => <span className={`text-[11px] px-2 py-0.5 rounded-full ${live(x) ? 'bg-green-50 text-green-800' : 'bg-ink/5 text-ink/50'}`}>{live(x) ? t('معروض', 'Live') : t('غير معروض', 'Not live')}</span>
  return <>
    <PageTitle title={t('العروض والباقات', 'Offers & bundles')} sub={meta?.sanity ? t('⚠️ Sanity مفعل — المتجر يقرأ العروض من Sanity Studio', '⚠️ Sanity is configured — the storefront reads offers from Sanity Studio') : t('تظهر في صفحة العروض', 'Shown on the Offers page')} />
    <div className="flex justify-between items-center mb-3"><h2 className="font-serif text-lg text-choco">{t('العروض', 'Offers')}</h2><Btn onClick={() => setEo('new')}>＋ {t('عرض', 'Offer')}</Btn></div>
    {!offers.data.items.length ? <Card className="mb-8"><Empty>{t('لا توجد عروض بعد — أنشئ أول عرض.', 'No offers yet — create your first one.')}</Empty></Card> :
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">{offers.data.items.map((o) => <Card key={o.id} className="overflow-hidden flex flex-col">{o.image && <img src={o.image} alt="" className="h-28 w-full object-cover" />}<div className="p-4 flex-1 flex flex-col"><div className="flex justify-between gap-2 items-center"><span className="text-xs font-bold bg-gold text-choco rounded-full px-2 py-0.5">{o.discountType ? offerLabel(o, t, lang) : '—'}</span><Live x={o} /></div><p className="font-serif text-choco mt-2">{t(o.title)}</p>
      <p className="text-[11px] text-ink/50 mt-1">{o.discountType ? t(...DTYPE[o.discountType]) : t('عرض قديم — عدّله', 'Legacy offer — edit it')} · {o.products?.length ? t(`${o.products.length} منتج`, `${o.products.length} products`) : o.categories?.length ? o.categories.join(', ') : t('كل المنتجات', 'All products')}</p>
      <p className="text-[11px] text-ink/50">{o.startsAt ? dt(o.startsAt, lang, { dateStyle: 'medium' }) : '…'} → {o.endsAt ? dt(o.endsAt, lang, { dateStyle: 'medium' }) : '∞'}</p>
      <div className="flex gap-2 mt-auto pt-3 items-center"><Toggle checked={o.active === true} onChange={async (v) => { await aapi('/offers/' + o.id, { method: 'PUT', body: { active: v } }).catch((e) => alert(errText(e, t))); offers.reload() }} label={o.active ? t('مفعل', 'Active') : t('معطل', 'Inactive')} /><span className="flex-1" /><Btn kind="ghost" onClick={() => setEo(o)}>{t('تعديل', 'Edit')}</Btn><Confirm onYes={async () => { await aapi('/offers/' + o.id, { method: 'DELETE' }); offers.reload() }}><Btn kind="danger">✕</Btn></Confirm></div></div></Card>)}</div>}
    <div className="flex justify-between items-center mb-3"><h2 className="font-serif text-lg text-choco">{t('الباقات', 'Bundles')}</h2><Btn onClick={() => setEb('new')}>＋ {t('باقة', 'Bundle')}</Btn></div>
    <Card><Table head={[t('الباقة', 'Bundle'), t('الموسم', 'Season'), t('السعر', 'Price'), t('المخزون', 'Stock'), t('الحالة', 'State'), '']}>{bundles.data.items.map((b) => <tr key={b.id} className="hover:bg-cream/60"><Td><div className="flex items-center gap-3">{b.image && <img src={b.image} alt="" className="w-10 h-10 rounded-lg object-cover" />}<button onClick={() => setEb(b)} className="text-start text-choco hover:text-gold font-medium">{t(b.title)}</button></div></Td><Td className="text-xs">{b.season}</Td><Td>{money(b.price, lang)}{b.compareAt ? <span className="block text-[11px] line-through text-ink/40">{money(b.compareAt, lang)}</span> : null}</Td><Td>{b.stock ?? '∞'}</Td><Td><Live x={b} /></Td><Td className="text-end whitespace-nowrap"><Btn kind="ghost" onClick={() => setEb(b)}>{t('تعديل', 'Edit')}</Btn> <Confirm onYes={async () => { await aapi('/bundles/' + b.id, { method: 'DELETE' }); bundles.reload() }}><Btn kind="danger">✕</Btn></Confirm></Td></tr>)}</Table></Card>
    {eo && <OfferForm item={eo === 'new' ? null : eo} products={products.data.items} categories={products.data.categories} onClose={() => setEo(null)} onSaved={() => { setEo(null); offers.reload() }} />}
    {eb && <BundleForm item={eb === 'new' ? null : eb} products={products.data.items} onClose={() => setEb(null)} onSaved={() => { setEb(null); bundles.reload() }} />}
  </>
}

export default function Marketing({ tab }) { return tab === 'coupons' ? <Coupons /> : tab === 'shipping' ? <Shipping /> : <Offers /> }
