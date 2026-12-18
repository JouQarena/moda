import { useState, useMemo } from 'react'
import { useStore } from '../../store'
import { layoutFor } from '../../lib/giftbox'
import { useLoad, aapi, Card, PageTitle, Spinner, money, Btn, Input, Select, Field, Toggle, Loc, Drawer, ImageField, Confirm, Table, Td, Empty, useForm, errText } from './kit'

const TYPES = [['piece', 'قطعة', 'Piece'], ['bar', 'لوح', 'Bar'], ['mini', 'ميني', 'Mini'], ['box', 'علبة', 'Box'], ['other', 'أخرى', 'Other']]
const blank = { name: { ar: '', en: '' }, desc: { ar: '', en: '' }, price: null, old: null, type: 'piece', cat: [], fillings: [], allergens: { ar: '', en: '' }, weight: '', boxEligible: true, stock: 50, images: [], featured: false, visible: true, pure: false, badge: { ar: '', en: '' }, order: 0 }

function ProductForm({ item, meta, onClose, onSaved }) {
  const { t, lang } = useStore(); const F = useForm(item ? { ...blank, ...item, images: item.images?.length ? item.images : item.img ? [item.img] : [] } : blank); const { f, set, setF, errors } = F
  const save = () => F.run(async (v) => { const body = { ...v }; delete body.rating; delete body.reviews; delete body.img; delete body.createdAt; delete body.updatedAt
    const r = item ? await aapi('/products/' + item.id, { method: 'PUT', body }) : await aapi('/products', { method: 'POST', body }); onSaved(r.item) }).catch(() => {})
  const togg = (k, id) => setF((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((y) => y !== id) : [...x[k], id] }))
  const priceChanged = item && f.price !== item.price
  return <Drawer open onClose={onClose} wide title={item ? t('تعديل منتج', 'Edit product') : t('منتج جديد', 'New product')} footer={<>{F.err && <span className="text-sm text-red-700 me-auto self-center">{errText(F.err, t)}</span>}<Btn kind="ghost" onClick={onClose}>{t('إلغاء', 'Cancel')}</Btn><Btn disabled={F.busy} onClick={save}>{t('حفظ', 'Save')}</Btn></>}>
    <div className="space-y-5">
      <div className="flex flex-wrap gap-5"><Toggle checked={f.visible} onChange={set('visible')} label={t('ظاهر في المتجر', 'Visible in store')} /><Toggle checked={f.featured} onChange={set('featured')} label={t('مميز في الرئيسية', 'Featured on home')} /><Toggle checked={f.pure} onChange={set('pure')} label="MODA PURE" /><Toggle checked={f.boxEligible} onChange={set('boxEligible')} label={t('متاح في علب الهدايا', 'Gift-box eligible')} /></div>
      <Loc label={t('الاسم', 'Name')} value={f.name} onChange={set('name')} error={errors.name} max={80} />
      <Loc label={t('الوصف', 'Description')} value={f.desc} onChange={set('desc')} error={errors.desc} area max={600} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label={t('السعر (ج.م)', 'Price (EGP)')} error={errors.price}><Input type="number" min="1" value={f.price ?? ''} onChange={set('price')} /></Field>
        <Field label={t('السعر قبل الخصم', 'Compare-at')} error={errors.old}><Input type="number" min="0" value={f.old ?? ''} onChange={set('old')} /></Field>
        <Field label={t('المخزون', 'Stock')} error={errors.stock} hint={t('فارغ = غير محدود', 'Empty = unlimited')}><Input type="number" min="0" value={f.stock ?? ''} onChange={set('stock')} /></Field>
        <Field label={t('الوزن', 'Weight')} error={errors.weight}><Input value={f.weight || ''} onChange={set('weight')} placeholder="15g" /></Field>
      </div>
      {priceChanged && <p className="text-xs bg-gold/10 text-choco rounded-lg px-3 py-2">⚖️ {t(`تغيير السعر من ${item.price} إلى ${f.price ?? '—'} سيُسجل في سجل التدقيق.`, `Price change ${item.price} → ${f.price ?? '—'} will be recorded in the audit log.`)}</p>}
      <div className="grid sm:grid-cols-3 gap-3"><Field label={t('النوع', 'Type')} error={errors.type}><Select value={f.type} onChange={set('type')}>{TYPES.map(([k, a, e]) => <option key={k} value={k}>{t(a, e)}</option>)}</Select></Field><Field label={t('ترتيب العرض', 'Sort order')}><Input type="number" min="0" value={f.order ?? 0} onChange={set('order')} /></Field><Field label={t('شارة', 'Badge')}><Input value={f.badge?.[lang] || ''} onChange={(e) => set('badge')({ ...f.badge, [lang]: e.target.value })} placeholder={t('جديد', 'New')} /></Field></div>
      <Field label={t('الأقسام', 'Categories')} error={errors.cat}><div className="flex flex-wrap gap-2">{meta.categories.map((c) => <button type="button" key={c.id} onClick={() => togg('cat', c.id)} className={`px-3 py-1.5 rounded-full text-xs border ${f.cat.includes(c.id) ? 'bg-choco text-cream border-choco' : 'bg-white border-choco/15'}`}>{t(c)}</button>)}</div></Field>
      <Field label={t('الحشوات المتاحة', 'Fillings')} error={errors.fillings}><div className="flex flex-wrap gap-2">{meta.fillings.map((x) => <button type="button" key={x.id} onClick={() => togg('fillings', x.id)} className={`px-3 py-1.5 rounded-full text-xs border ${f.fillings.includes(x.id) ? 'bg-gold text-choco border-gold' : 'bg-white border-choco/15'} ${x.active === false ? 'opacity-50' : ''}`}>{t(x)}</button>)}</div></Field>
      <Loc label={t('مسببات الحساسية', 'Allergens')} value={f.allergens} onChange={set('allergens')} error={errors.allergens} max={200} />
      <Field label={t('الصور', 'Images')} error={errors.images} hint={t('الأولى هي الرئيسية · JPG/PNG/WebP حتى ٤ ميجا', 'First is main · JPG/PNG/WebP up to 4MB')}><ImageField value={f.images} onChange={set('images')} /></Field>
    </div>
  </Drawer>
}

function Products() {
  const { t, lang } = useStore(); const { data, reload, setData } = useLoad('/products'); const [edit, setEdit] = useState(null); const [q, setQ] = useState(''); const [cat, setCat] = useState('')
  const list = useMemo(() => (data?.items || []).filter((p) => (!cat || p.cat.includes(cat)) && (!q || (p.name.ar + p.name.en + p.id).toLowerCase().includes(q.toLowerCase()))), [data, q, cat])
  if (!data) return <Spinner />
  const quick = async (p, patch) => { const r = await aapi('/products/' + p.id, { method: 'PUT', body: patch }); setData({ ...data, items: data.items.map((x) => (x.id === p.id ? r.item : x)) }) }
  return <>
    <PageTitle title={t('المنتجات', 'Products')} sub={t(`${data.items.length} منتج`, `${data.items.length} products`)} actions={<Btn onClick={() => setEdit('new')}>＋ {t('منتج جديد', 'New product')}</Btn>} />
    <Card className="p-3 mb-3 flex flex-wrap gap-2"><Input className="flex-1 min-w-[200px]" aria-label={t('بحث', 'Search')} placeholder={t('بحث…', 'Search…')} value={q} onChange={(e) => setQ(e.target.value)} /><Select className="w-auto" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">{t('كل الأقسام', 'All categories')}</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{t(c)}</option>)}</Select></Card>
    <Card>{!list.length ? <Empty>{t('لا منتجات', 'No products')}</Empty> : <Table head={['', t('المنتج', 'Product'), t('السعر', 'Price'), t('المخزون', 'Stock'), t('ظاهر', 'Visible'), t('مميز', 'Featured'), '']}>
      {list.map((p) => <tr key={p.id} className={`hover:bg-cream/60 ${p.visible === false ? 'opacity-60' : ''}`}>
        <Td><img src={p.images?.[0] || p.img} alt="" className="w-12 h-12 rounded-xl object-cover bg-cream" /></Td>
        <Td><button onClick={() => setEdit(p)} className="text-start"><p className="font-medium text-choco hover:text-gold">{t(p.name)}</p><p className="text-[11px] text-ink/40">{p.cat.join(' · ')} · {p.type}{p.boxEligible && ' · 🎁'}</p></button></Td>
        <Td className="whitespace-nowrap">{money(p.price, lang)}{p.old ? <span className="block text-[11px] line-through text-ink/40">{money(p.old, lang)}</span> : null}</Td>
        <Td><span className={`font-medium ${p.stock === 0 ? 'text-red-700' : p.stock != null && p.stock <= 10 ? 'text-caramel' : ''}`}>{p.stock ?? '∞'}</span></Td>
        <Td><Toggle checked={p.visible !== false} onChange={(v) => quick(p, { visible: v })} /></Td>
        <Td><Toggle checked={!!p.featured} onChange={(v) => quick(p, { featured: v })} /></Td>
        <Td className="text-end whitespace-nowrap"><Btn kind="ghost" onClick={() => setEdit(p)}>{t('تعديل', 'Edit')}</Btn> <Confirm text={t('حذف المنتج نهائياً؟ (يفضل إخفاؤه)', 'Delete permanently? (hiding is usually better)')} onYes={async () => { await aapi('/products/' + p.id, { method: 'DELETE' }); reload() }}><Btn kind="danger">✕</Btn></Confirm></Td>
      </tr>)}
    </Table>}</Card>
    {edit && <ProductForm item={edit === 'new' ? null : edit} meta={data} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
  </>
}

function GiftBox() {
  const { t, lang } = useStore(); const { data, setData } = useLoad('/giftbox'); const [msg, setMsg] = useState(null); const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false)
  if (!data) return <Spinner />
  const upd = (k, i, patch) => setData({ ...data, [k]: data[k].map((x, j) => (j === i ? { ...x, ...patch } : x)) })
  const save = async () => { setBusy(true); setMsg(null); setErrs({}); try { await aapi('/giftbox', { method: 'PUT', body: { boxSizes: data.boxSizes, fillings: data.fillings } }); setMsg(['ok', t('تم الحفظ ✓ — الأسعار الجديدة مفعلة في المتجر', 'Saved ✓ — new prices are live')]) } catch (e) { setErrs(e.data?.fields || {}); setMsg(['err', Object.values(e.data?.fields || {}).map(String).join(' · ') || errText(e, t)]) } finally { setBusy(false) } }
  const err = (k, i, f) => { const e = errs[k]; return typeof e === 'object' && e?.[i]?.[f] }
  return <>
    <PageTitle title={t('علب الهدايا', 'Gift box builder')} sub={t('الأحجام والأسعار والقطع المتاحة في صانع العلب', 'Sizes, prices and pieces offered in the builder')} actions={<Btn disabled={busy} onClick={save}>{t('حفظ التغييرات', 'Save changes')}</Btn>} />
    {msg && <p className={`mb-4 text-sm rounded-xl px-4 py-2 ${msg[0] === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{msg[1]}</p>}
    <Card className="p-5 mb-4"><div className="flex justify-between items-center mb-4"><h2 className="font-serif text-lg text-choco">{t('أحجام العلب', 'Box sizes')}</h2><Btn kind="ghost" onClick={() => setData({ ...data, boxSizes: [...data.boxSizes, { size: 30, price: 350, active: false }] })}>＋ {t('حجم', 'Size')}</Btn></div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{data.boxSizes.map((b, i) => { const [c, r] = layoutFor(b.size || 1); return <div key={i} className={`rounded-2xl border p-4 ${b.active ? 'border-gold/50 bg-cream/40' : 'border-choco/10 opacity-70'}`}>
        <div className="flex gap-4 items-start"><div className="grid gap-0.5 w-14 shrink-0" style={{ gridTemplateColumns: `repeat(${c},1fr)` }}>{Array.from({ length: Math.min(b.size || 0, 60) }).map((_, k) => <span key={k} className="aspect-square rounded-full bg-choco/70" />)}</div>
          <div className="flex-1 grid grid-cols-2 gap-2"><Field label={t('القطع', 'Pieces')} error={err('boxSizes', i, 'size')}><Input type="number" min="2" max="60" value={b.size ?? ''} onChange={(e) => upd('boxSizes', i, { size: e.target.value === '' ? null : Number(e.target.value) })} /></Field><Field label={t('السعر', 'Price')} error={err('boxSizes', i, 'price')}><Input type="number" min="1" value={b.price ?? ''} onChange={(e) => upd('boxSizes', i, { price: e.target.value === '' ? null : Number(e.target.value) })} /></Field></div></div>
        <div className="flex justify-between items-center mt-3"><Toggle checked={b.active} onChange={(v) => upd('boxSizes', i, { active: v })} label={t('مفعل', 'Active')} /><span className="text-[11px] text-ink/40">{c}×{r} · {money(Math.round((b.price || 0) / (b.size || 1)), lang)}/{t('قطعة', 'pc')}</span><button onClick={() => setData({ ...data, boxSizes: data.boxSizes.filter((_, j) => j !== i) })} className="text-red-700 text-xs">✕</button></div>
      </div> })}</div></Card>
    <Card><div className="flex justify-between items-center p-5 pb-2"><div><h2 className="font-serif text-lg text-choco">{t('القطع / الحشوات', 'Pieces / fillings')}</h2><p className="text-[11px] text-ink/40">{t('تظهر في الصانع إذا كانت مفعلة ومرتبطة بمنتج ظاهر متاح للعلب', 'Shown in the builder when active and linked to a visible gift-box-eligible product')}</p></div><Btn kind="ghost" onClick={() => setData({ ...data, fillings: [...data.fillings, { id: 'new-' + Date.now().toString(36), ar: '', en: '', cat: 'dark', active: true }] })}>＋ {t('حشوة', 'Filling')}</Btn></div>
      <Table head={['ID', 'عربي', 'English', t('القسم', 'Group'), t('مفعل', 'Active'), '']}>{data.fillings.map((x, i) => <tr key={i}>
        <Td><Input dir="ltr" className="font-mono text-xs w-36" value={x.id} onChange={(e) => upd('fillings', i, { id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} /></Td>
        <Td><Input dir="rtl" value={x.ar} onChange={(e) => upd('fillings', i, { ar: e.target.value })} className={err('fillings', i, 'ar') ? '!border-red-400' : ''} /></Td><Td><Input dir="ltr" value={x.en} onChange={(e) => upd('fillings', i, { en: e.target.value })} /></Td>
        <Td><Select value={x.cat} onChange={(e) => upd('fillings', i, { cat: e.target.value })}>{data.categories.map((c) => <option key={c.id} value={c.id}>{t(c)}</option>)}</Select></Td>
        <Td><Toggle checked={x.active !== false} onChange={(v) => upd('fillings', i, { active: v })} /></Td><Td><button onClick={() => setData({ ...data, fillings: data.fillings.filter((_, j) => j !== i) })} className="text-red-700 text-xs">✕</button></Td></tr>)}</Table></Card>
  </>
}

export default function Catalog({ tab }) { return tab === 'giftbox' ? <GiftBox /> : <Products /> }
