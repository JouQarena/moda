import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, egp } from '../store'
import { IMG, CATEGORIES } from '../data'
import { layoutFor, activeSizes, builderFillings, RIBBONS, NAME_MAX, MESSAGE_MAX, validateGiftBox, countsOf, summary, boxKey, fillingById } from '../lib/giftbox'
import { PageHero } from '../components/ui'

const SHADE = { dark: ['#5D4037', '#2a1a17'], milk: ['#A0703F', '#6B4423'], white: ['#FFF6E5', '#E8D3AE'], nuts: ['#9C6B45', '#5E3B22'], dates: ['#7A4A35', '#3E2318'] }
const TOPPING = { hazelnut: '●', pistachio: '❖', almond: '◆', caramel: '〰', ganache: '', orange: '✦', coffee: '◗', lotus: '▦', raspberry: '♥', coconut: '✳', medjool: '◉', 'date-almond': '◈' }
const DRAFT = 'moda_giftbox_draft'

export function Bonbon({ f, size = '100%', className = '' }) {
  const [a, b] = SHADE[f.cat]; const light = f.cat === 'white'
  return <span className={`relative block rounded-full shadow-[inset_-3px_-4px_6px_rgba(0,0,0,.35),0_2px_4px_rgba(0,0,0,.3)] ${className}`} style={{ width: size, aspectRatio: '1', background: `radial-gradient(circle at 32% 28%, ${a}, ${b} 75%)` }}>
    <span className="absolute inset-0 grid place-items-center text-[min(1.1em,40%)] leading-none" style={{ color: light ? '#C9A86A' : '#D7A86E' }}>{TOPPING[f.id]}</span>
    <span className="absolute top-[14%] start-[20%] w-1/4 h-[14%] rounded-full bg-white/25 blur-[1px]" />
  </span>
}

export default function GiftBuilder() {
  const { t, lang, addToCart, cart, updateCartItem, notify } = useStore()
  const [sp] = useSearchParams(); const nav = useNavigate()
  const editKey = sp.get('edit'); const editing = editKey && cart.find((i) => i.key === editKey)
  const init = editing?.custom || JSON.parse(localStorage.getItem(DRAFT) || 'null') || { size: 12, slots: [], name: '', message: '', ribbon: 'gold' }

  const [size, setSize] = useState(init.size)
  const [slots, setSlots] = useState(() => Array.from({ length: init.size }, (_, i) => init.slots[i] || null))
  const [name, setName] = useState(init.name); const [message, setMessage] = useState(init.message); const [ribbon, setRibbon] = useState(init.ribbon)
  const [active, setActive] = useState(null); const [cat, setCat] = useState('all'); const [lid, setLid] = useState(false); const [step, setStep] = useState(editing ? 2 : 1)
  const [pending, setPending] = useState(null) // size awaiting confirm (shrinking would drop pieces)

  useEffect(() => { if (!editing) localStorage.setItem(DRAFT, JSON.stringify({ size, slots, name, message, ribbon })) }, [size, slots, name, message, ribbon])

  const BOX_SIZES = activeSizes(); const FILLINGS = builderFillings(); const box = BOX_SIZES.find((b) => b.size === size) || BOX_SIZES[0]; const [cols] = layoutFor(size)
  const filled = slots.filter(Boolean).length; const full = filled === size
  const counts = useMemo(() => countsOf(slots), [slots])
  const ribbonHex = RIBBONS.find((r) => r.id === ribbon).hex

  const resize = (n, force) => {
    const picks = slots.filter(Boolean)
    if (picks.length > n && !force) return setPending(n)
    setSize(n); setSlots(Array.from({ length: n }, (_, i) => picks[i] || null)); setActive(null); setPending(null)
  }
  const place = (fid, at = active) => {
    const idx = at != null ? at : slots.indexOf(null)
    if (idx < 0) return notify(t('العلبة ممتلئة — اضغط على قطعة لاستبدالها', 'Box is full — tap a piece to replace it'))
    const n = [...slots]; n[idx] = fid; setSlots(n)
    const next = n.indexOf(null); setActive(at != null && next >= 0 ? next : null)
    if (!n.includes(null)) setLid(false)
  }
  const removeOne = (fid) => { const i = slots.lastIndexOf(fid); if (i >= 0) { const n = [...slots]; n[i] = null; setSlots(n) } }
  const clearSlot = (i) => { const n = [...slots]; n[i] = null; setSlots(n); setActive(i) }
  const autofill = () => { const pool = FILLINGS.filter((f) => cat === 'all' || f.cat === cat); if (!pool.length) return; let k = 0; setSlots(slots.map((s) => s || pool[(k++ + Math.floor(Math.random() * pool.length)) % pool.length].id)); setActive(null) }
  const balanced = () => { if (!FILLINGS.length) return; setSlots(Array.from({ length: size }, (_, i) => FILLINGS[i % FILLINGS.length].id)); setActive(null) }

  const submit = () => {
    const v = validateGiftBox({ size, slots, name, message, ribbon })
    if (!v.ok) return notify(t('أكمل ملء العلبة أولاً', 'Please fill every slot first'))
    const b = v.box
    const item = {
      key: boxKey(b), id: 'custom-box', price: b.price, img: IMG.box, custom: b,
      name: { ar: `علبة هدية مخصصة · ${b.size} قطعة${b.name ? ` · «${b.name}»` : ''}`, en: `Custom Gift Box · ${b.size} pcs${b.name ? ` · “${b.name}”` : ''}` },
      meta: { ar: summary(b.slots, 'ar') + (b.message ? ` | 💌 ${b.message}` : ''), en: summary(b.slots, 'en') + (b.message ? ` | 💌 ${b.message}` : '') },
    }
    if (editing) { updateCartItem(editKey, item); notify(t('تم تحديث العلبة ✓', 'Box updated ✓')); nav('/cart'); return }
    addToCart(item, 1); localStorage.removeItem(DRAFT)
    setSlots(Array(size).fill(null)); setName(''); setMessage(''); setStep(1); setLid(false)
  }

  const Steps = () => (
    <ol className="flex justify-center gap-2 md:gap-8 mb-10 text-xs md:text-sm">
      {[['حجم العلبة', 'Box size'], ['املأ القطع', 'Fill slots'], ['الاسم والكارت', 'Name & card']].map(([a, e], i) => {
        const can = i === 0 || (i === 1) || full
        return <li key={i}><button disabled={!can} onClick={() => setStep(i + 1)} className={`flex items-center gap-2 transition disabled:opacity-40 ${step === i + 1 ? 'text-choco font-semibold' : 'text-ink/50'}`}>
          <span className={`w-8 h-8 rounded-full grid place-items-center transition ${step > i + 1 || (i === 1 && full) ? 'bg-gold text-choco' : step === i + 1 ? 'bg-choco text-gold' : 'bg-choco/10'}`}>{step > i + 1 ? '✓' : i + 1}</span>{t(a, e)}</button></li>
      })}
    </ol>
  )

  return (
    <>
      <PageHero title={t('صمم هديتك', 'Gift Builder')} sub={t('اختر الحجم، املأ كل خانة بنكهتك، وأضف اسماً ورسالة', 'Pick a size, fill every slot, add a name and a message')} img={IMG.box} />
      <section className="container-x py-12">
        {editing && <p className="text-center text-sm bg-gold/15 text-choco rounded-full py-2 px-4 mb-6 max-w-md mx-auto">✏️ {t('أنت تعدّل علبة موجودة في السلة', 'You are editing a box in your cart')}</p>}
        <Steps />
        <div className="grid lg:grid-cols-5 gap-8 lg:gap-12">
          {/* ───────── LIVE PREVIEW ───────── */}
          <div className="lg:col-span-2 lg:sticky lg:top-36 h-fit order-1 lg:order-2">
            <div className="relative [perspective:1400px]">
              <div className="rounded-[28px] p-4 md:p-6 shadow-2xl relative" style={{ background: 'linear-gradient(150deg,#5D4037,#3E2723 60%,#2a1a17)' }}>
                {/* ribbon */}
                <span className="absolute inset-y-0 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-3 opacity-90 pointer-events-none z-0" style={{ background: ribbonHex }} />
                <div className="relative z-10 grid gap-1.5 md:gap-2 bg-[#1f1310] p-2.5 md:p-3 rounded-2xl shadow-inner" style={{ gridTemplateColumns: `repeat(${cols},1fr)` }} role="grid" aria-label={t('خانات العلبة', 'Box slots')}>
                  {slots.map((fid, i) => { const f = fid && fillingById(fid); const isA = active === i; return (
                    <button key={i} role="gridcell" onClick={() => (f && isA ? clearSlot(i) : setActive(isA ? null : i))}
                      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); place(e.dataTransfer.getData('text'), i) }}
                      aria-label={f ? `${t(f)} — ${t('اضغط مرتين للإزالة', 'tap twice to remove')}` : t('خانة فارغة', 'Empty slot')}
                      className={`relative aspect-square rounded-xl grid place-items-center transition-all duration-200 ${isA ? 'ring-2 ring-gold bg-gold/15 scale-[.97]' : 'bg-[#2a1a17] hover:bg-[#33211c]'}`}>
                      {f ? <Bonbon f={f} size="82%" className="animate-fadeUp" /> : <span className={`w-[70%] aspect-square rounded-full border border-dashed ${isA ? 'border-gold' : 'border-gold/25'}`} />}
                      {f && isA && <span className="absolute -top-1 -end-1 w-5 h-5 rounded-full bg-cream text-choco text-xs grid place-items-center shadow">×</span>}
                    </button>) })}
                </div>
                {/* lid */}
                <div className={`absolute inset-0 rounded-[28px] origin-top transition-all duration-700 [transform-style:preserve-3d] flex flex-col items-center justify-center text-center z-20 ${lid ? '[transform:rotateX(0deg)] opacity-100' : '[transform:rotateX(-100deg)] opacity-0 pointer-events-none'}`} style={{ background: 'linear-gradient(150deg,#4E342E,#3E2723)' }}>
                  <span className="absolute inset-y-0 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-5" style={{ background: ribbonHex }} />
                  <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-5" style={{ background: ribbonHex }} />
                  <div className="relative bg-[#3E2723] border border-gold/50 rounded-2xl px-6 py-5 shadow-xl">
                    <img src="/brand/logo-mark.png" alt="" width="44" height="48" className="mx-auto" />
                    <p className="font-serif text-gold text-sm tracking-[.3em] mt-1">MODA SWEETS</p>
                    {name ? <p className="font-serif italic text-caramel text-2xl mt-2 max-w-[12rem] break-words">{name}</p> : <p className="text-cream/40 text-xs mt-2">{t('اسمك هنا', 'Your name here')}</p>}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between mt-4 text-sm">
              <div><span className="font-semibold text-choco">{filled}/{size}</span> <span className="text-ink/50">{t('قطعة', 'pieces')}</span></div>
              <button onClick={() => setLid(!lid)} className="text-gold underline text-xs">{lid ? t('افتح العلبة', 'Open box') : t('أغلق العلبة لرؤية الاسم', 'Close lid to preview name')}</button>
              <span className="font-serif text-xl text-gold">{egp(box.price, lang)}</span>
            </div>
            <div className="h-1.5 bg-choco/10 rounded-full mt-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-caramel to-gold transition-all duration-500" style={{ width: `${filled / size * 100}%` }} /></div>
            {message && <div className="mt-5 bg-white rounded-xl p-5 shadow-md border-t-4 text-center animate-fadeUp" style={{ borderColor: ribbonHex === '#FFF8F0' ? '#C9A86A' : ribbonHex }}><p className="text-[10px] tracking-[.3em] text-gold mb-2">MODA SWEETS</p><p className="font-serif italic text-choco leading-relaxed break-words" dir="auto">“{message}”</p></div>}
          </div>

          {/* ───────── CONTROLS ───────── */}
          <div className="lg:col-span-3 order-2 lg:order-1">
            {step === 1 && <div className="animate-fadeUp">
              <h2 className="font-serif text-3xl text-choco mb-2">{t('اختر حجم العلبة', 'Choose your box size')}</h2>
              <p className="text-sm text-ink/60 mb-6">{t('من ٦ إلى ٢٤ قطعة — السعر يشمل العلبة الفاخرة والشريط والكارت المطبوع.', 'From 6 to 24 pieces — price includes the luxury box, ribbon and printed card.')}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">{BOX_SIZES.map((b) => (
                <button key={b.size} onClick={() => resize(b.size)} aria-pressed={size === b.size} className={`relative p-6 rounded-3xl border-2 text-center transition ${size === b.size ? 'border-gold bg-white shadow-lg -translate-y-1' : 'border-choco/10 hover:border-caramel bg-white/50'}`}>
                  {b.size === 12 && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-choco text-gold text-[10px] px-3 py-0.5 rounded-full whitespace-nowrap">{t('الأكثر طلباً', 'Most popular')}</span>}
                  <div className="grid gap-0.5 w-12 mx-auto mb-3" style={{ gridTemplateColumns: `repeat(${layoutFor(b.size)[0]},1fr)` }}>{Array.from({ length: b.size }).map((_, i) => <span key={i} className="aspect-square rounded-full bg-choco/70" />)}</div>
                  <p className="font-serif text-3xl text-choco">{b.size} <span className="text-sm">{t('قطعة', 'pcs')}</span></p>
                  <p className="text-gold font-semibold mt-1">{egp(b.price, lang)}</p>
                  <p className="text-[10px] text-ink/40">{egp(Math.round(b.price / b.size * 10) / 10, lang)} / {t('قطعة', 'pc')}</p>
                </button>))}</div>
              {pending && <div role="alertdialog" className="mt-6 bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-800 flex flex-wrap items-center gap-3 justify-between animate-fadeUp">{t(`العلبة الأصغر ستحذف ${filled - pending} قطعة. متابعة؟`, `A smaller box will remove ${filled - pending} piece(s). Continue?`)}<span className="flex gap-2"><button onClick={() => resize(pending, true)} className="btn-primary !py-1.5 !px-4 text-xs">{t('نعم', 'Yes')}</button><button onClick={() => setPending(null)} className="btn-outline !py-1.5 !px-4 text-xs">{t('إلغاء', 'Cancel')}</button></span></div>}
              <button onClick={() => setStep(2)} className="btn-primary mt-8">{t('التالي: املأ العلبة', 'Next: fill the box')} <span className="rtl:rotate-180">→</span></button>
            </div>}

            {step === 2 && <div className="animate-fadeUp">
              <div className="flex flex-wrap justify-between items-end gap-3 mb-4">
                <div><h2 className="font-serif text-3xl text-choco">{t('املأ علبتك', 'Fill your box')}</h2><p className="text-sm text-ink/60 mt-1">{active != null ? t(`اختر نكهة للخانة رقم ${active + 1}`, `Choose a flavour for slot ${active + 1}`) : t('اضغط نكهة لإضافتها، أو اختر خانة أولاً. اسحب وأفلت على الكمبيوتر.', 'Tap a flavour to add it, or pick a slot first. Drag & drop on desktop.')}</p></div>
                <div className="flex gap-3 text-xs"><button onClick={autofill} disabled={full} className="text-gold underline disabled:opacity-40">✨ {t('املأ الباقي عشوائياً', 'Fill rest randomly')}</button><button onClick={balanced} className="text-gold underline">{t('تشكيلة متوازنة', 'Balanced mix')}</button><button onClick={() => { setSlots(Array(size).fill(null)); setActive(0) }} className="text-ink/50 underline">{t('إفراغ', 'Clear')}</button></div>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-2">{CATEGORIES.filter((c) => c.id !== 'box').map((c) => <button key={c.id} onClick={() => setCat(c.id)} className={`shrink-0 px-4 py-1.5 rounded-full text-xs border transition ${cat === c.id ? 'bg-choco text-cream border-choco' : 'border-choco/20 hover:border-gold'}`}>{t(c)}</button>)}</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{FILLINGS.filter((f) => cat === 'all' || f.cat === cat).map((f) => { const n = counts[f.id] || 0; return (
                <div key={f.id} draggable onDragStart={(e) => e.dataTransfer.setData('text', f.id)} className={`group relative bg-white rounded-2xl p-3 flex items-center gap-3 transition border-2 ${n ? 'border-gold/60' : 'border-transparent'} hover:shadow-lg cursor-grab active:cursor-grabbing`}>
                  <button onClick={() => place(f.id)} className="flex items-center gap-3 flex-1 min-w-0 text-start" aria-label={`${t('أضف', 'Add')} ${t(f)}`}>
                    <Bonbon f={f} size="2.75rem" className="shrink-0 group-hover:scale-110 transition" />
                    <span className="min-w-0"><span className="block text-sm text-choco leading-tight">{t(f)}</span><span className="text-[10px] text-ink/40">{t(CATEGORIES.find((c) => c.id === f.cat))}</span></span>
                  </button>
                  {n > 0 && <div className="flex flex-col items-center text-xs"><button onClick={() => place(f.id)} disabled={full && active == null} className="w-6 h-6 rounded-full hover:bg-choco/5 disabled:opacity-30">+</button><b className="text-choco">{n}</b><button onClick={() => removeOne(f.id)} className="w-6 h-6 rounded-full hover:bg-choco/5">−</button></div>}
                </div>) })}</div>
              <p className="text-[11px] text-ink/50 mt-4">⚠️ {t('قد تحتوي جميع القطع على حليب ومكسرات وجلوتين.', 'All pieces may contain milk, nuts and gluten.')}</p>
              <div className="flex gap-3 mt-6"><button onClick={() => setStep(1)} className="btn-outline">{t('السابق', 'Back')}</button><button disabled={!full} onClick={() => { setStep(3); setLid(true) }} className="btn-primary disabled:opacity-40 flex-1 sm:flex-none">{full ? t('التالي: الاسم والكارت', 'Next: name & card') : t(`باقي ${size - filled} قطعة`, `${size - filled} slot(s) left`)}</button></div>
            </div>}

            {step === 3 && <div className="animate-fadeUp space-y-6">
              <h2 className="font-serif text-3xl text-choco">{t('أضف لمستك الشخصية', 'Add a personal touch')}</h2>
              <label className="block"><span className="text-sm text-choco">{t('الاسم على العلبة (اختياري)', 'Name on the box (optional)')}</span>
                <input maxLength={NAME_MAX} className="input mt-1 font-serif text-lg" dir="auto" value={name} onFocus={() => setLid(true)} onChange={(e) => setName(e.target.value)} placeholder={t('مثال: سارة', 'e.g. Sara')} />
                <span className="flex justify-between text-[11px] text-ink/40 mt-1"><span>{t('يُطبع بالذهبي على الغطاء', 'Gold-foiled on the lid')}</span><span>{name.length}/{NAME_MAX}</span></span></label>
              <label className="block"><span className="text-sm text-choco">{t('رسالة الكارت المطبوع (اختياري)', 'Printed card message (optional)')}</span>
                <textarea maxLength={MESSAGE_MAX} rows="4" className="input mt-1" dir="auto" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('كل سنة وانتي طيبة ♥', 'Happy birthday ♥')} />
                <span className="flex justify-between text-[11px] text-ink/40 mt-1"><span className="flex gap-2 flex-wrap">{[t('كل سنة وانت طيب 🎂', 'Happy Birthday 🎂'), t('مبروك 💍', 'Congratulations 💍'), t('شكراً من القلب 🤍', 'Thank you 🤍'), t('رمضان كريم 🌙', 'Ramadan Kareem 🌙')].map((s) => <button type="button" key={s} onClick={() => setMessage(s)} className="underline hover:text-gold">{s}</button>)}</span><span>{message.length}/{MESSAGE_MAX}</span></span></label>
              <div><span className="text-sm text-choco">{t('لون الشريط', 'Ribbon colour')}: <b className="font-normal text-gold">{t(RIBBONS.find((r) => r.id === ribbon))}</b></span>
                <div className="flex gap-3 mt-2">{RIBBONS.map((r) => <button key={r.id} onClick={() => setRibbon(r.id)} aria-label={t(r)} aria-pressed={ribbon === r.id} className={`w-10 h-10 rounded-full border-2 transition ${ribbon === r.id ? 'border-gold scale-110 ring-2 ring-gold/30' : 'border-choco/20'}`} style={{ background: r.hex }} />)}</div></div>
              <div className="card p-5 text-sm space-y-1.5">
                <p className="font-serif text-lg text-choco mb-2">{t('ملخص العلبة', 'Box summary')}</p>
                <p><span className="text-ink/50">{t('الحجم', 'Size')}:</span> {size} {t('قطعة', 'pcs')}</p>
                <p><span className="text-ink/50">{t('المحتوى', 'Contents')}:</span> {summary(slots, lang)}</p>
                <div className="flex justify-between font-semibold text-choco border-t border-choco/10 pt-2 mt-2"><span>{t('السعر', 'Price')}</span><span>{egp(box.price, lang)}</span></div>
              </div>
              <div className="flex gap-3"><button onClick={() => { setStep(2); setLid(false) }} className="btn-outline">{t('السابق', 'Back')}</button><button onClick={submit} className="btn-primary flex-1">{editing ? t('حفظ التعديلات', 'Save changes') : t('أضف العلبة للسلة', 'Add box to cart')} · {egp(box.price, lang)}</button></div>
            </div>}
          </div>
        </div>
      </section>
    </>
  )
}
