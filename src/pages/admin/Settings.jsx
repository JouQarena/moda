import { useState } from 'react'
import { useStore } from '../../store'
import { useLoad, aapi, Card, PageTitle, Spinner, Btn, Input, Field, Loc, errText } from './kit'

const ERR = { invalid: ['قيمة غير صحيحة', 'Invalid value'], too_long: ['طويل جداً', 'Too long'] }
export default function Settings() {
  const { t, lang } = useStore(); const { data, setData } = useLoad('/site'); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false)
  if (!data) return <Spinner />
  const s = data.site; const set = (k, v) => setData({ site: { ...s, [k]: v } }); const setSoc = (k, v) => set('social', { ...s.social, [k]: v })
  const e = (k) => { const c = errors[k]; if (!c) return null; const code = String(c).replace(/^(ar|en)_/, '').split(':')[0]; return t(...(ERR[code] || [code, code])) }
  const save = async () => { setBusy(true); setMsg(null); setErrors({}); try { const r = await aapi('/site', { method: 'PUT', body: s }); setData(r); setMsg(['ok', t('تم الحفظ ✓ — يظهر على الموقع بعد إعادة تحميل الصفحة', 'Saved ✓ — live on the site after a page reload')]) } catch (x) { setErrors(x.data?.fields || {}); setMsg(['err', errText(x, t)]) } finally { setBusy(false) } }
  const noAddr = !(s.address?.ar || s.address?.en)
  return <>
    <PageTitle title={t('إعدادات الموقع', 'Site settings')} sub={t('العنوان وبيانات التواصل — تُستخدم في صفحة التواصل والفوتر والخريطة وزر واتساب', 'Address & contact info — used by Contact, footer, map, WhatsApp button and SEO data')} actions={<Btn disabled={busy} onClick={save}>{t('حفظ', 'Save')}</Btn>} />
    {msg && <p className={`mb-4 text-sm rounded-xl px-4 py-2 ${msg[0] === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{msg[1]}</p>}
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="p-5 space-y-4"><h2 className="font-serif text-lg text-choco">📍 {t('العنوان والخريطة', 'Address & map')}</h2>
        {noAddr && <p className="text-xs bg-gold/10 text-choco rounded-lg px-3 py-2">{t('العنوان فارغ — كتلة العنوان والخريطة مخفية على الموقع حتى تملأه.', 'Address is empty — the address block and map are hidden on the site until you fill it in.')}</p>}
        <Loc label={t('العنوان', 'Address')} value={s.address} onChange={(v) => set('address', v)} error={e('address')} area max={200} />
        <Field label={t('رابط خرائط جوجل أو الإحداثيات', 'Google Maps link or coordinates')} error={e('map')} hint={t('مثال: 30.0444, 31.2357 أو رابط https://maps.google.com/… أو رابط تضمين (embed)', 'e.g. 30.0444, 31.2357 — or a https://maps.google.com/… link — or an embed link')}><Input dir="ltr" value={s.map || ''} onChange={(x) => set('map', x.target.value)} /></Field>
      </Card>
      <Card className="p-5 space-y-4"><h2 className="font-serif text-lg text-choco">📞 {t('التواصل', 'Contact')}</h2>
        <Field label={t('رقم الهاتف', 'Phone number')} error={e('phone')} hint="+20 100 000 0000"><Input dir="ltr" value={s.phone || ''} onChange={(x) => set('phone', x.target.value)} /></Field>
        <Field label={t('رقم واتساب (دولي بدون +)', 'WhatsApp number (international, no +)')} error={e('whatsapp')} hint="2010XXXXXXXX"><Input dir="ltr" inputMode="numeric" value={s.whatsapp || ''} onChange={(x) => set('whatsapp', x.target.value.replace(/\D/g, ''))} /></Field>
        <Field label={t('البريد الإلكتروني', 'Email')} error={e('email')}><Input dir="ltr" type="email" value={s.email || ''} onChange={(x) => set('email', x.target.value)} /></Field>
        <Loc label={t('مواعيد العمل', 'Working hours')} value={s.hours} onChange={(v) => set('hours', v)} error={e('hours')} max={120} />
        <Field label={t('عنوان إنستاباي (للتحويل البنكي)', 'InstaPay address (bank transfer)')} error={e('instapay')} hint={t('مثال: yourname@instapay أو رقم الموبايل المرتبط بإنستاباي. اتركه فارغاً لإخفاء خيار التحويل من صفحة الدفع.', 'e.g. yourname@instapay or the mobile number linked to InstaPay. Leave empty to hide the transfer option at checkout.')}><Input dir="ltr" value={s.instapay || ''} onChange={(x) => set('instapay', x.target.value)} /></Field>
        <Field label={t('عدد العملاء (رقم البداية)', 'Customers baseline')} error={e('customersBase')} hint={t('الرقم اللي يبدأ منه عدّاد العملاء على صفحة قصتنا. بيزيد لوحده مع كل عميل جديد بطلب فعلاً، ومش بيتكرر لنفس الموبايل.', 'The counter on the story page starts here and grows with every customer who really orders. The same phone is counted once.')}><Input dir="ltr" inputMode="numeric" value={s.customersBase ?? 50} onChange={(x) => set('customersBase', Number(x.target.value.replace(/\D/g, '')) || 0)} /></Field>
      </Card>
      <Card className="p-5 space-y-4 lg:col-span-2"><h2 className="font-serif text-lg text-choco">🔗 {t('روابط التواصل الاجتماعي', 'Social links')}</h2>
        {errors.social && <p className="text-xs text-red-700">{t('روابط يجب أن تبدأ بـ https://', 'Links must start with https://')}</p>}
        <div className="grid sm:grid-cols-3 gap-3">{[['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].map(([k, l]) => <Field key={k} label={l}><Input dir="ltr" placeholder="https://" value={s.social?.[k] || ''} onChange={(x) => setSoc(k, x.target.value)} /></Field>)}</div>
        <p className="text-[11px] text-ink/40">{t('اترك أي حقل فارغاً لإخفائه من الموقع. كل تعديل يُسجَّل في سجل التدقيق.', 'Leave any field empty to hide it on the site. Every change is recorded in the audit log.')}</p>
      </Card>
    </div>
  </>
}
