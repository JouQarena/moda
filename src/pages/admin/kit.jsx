// Admin UI kit — reuses storefront design tokens (choco/caramel/cream/gold/ink).
import { createContext, cloneElement, useContext, useEffect, useState, useCallback } from 'react'
import { useStore } from '../../store'

export const AdminCtx = createContext(null)
export const useAdmin = () => useContext(AdminCtx)

let CSRF = ''
export const setCsrf = (c) => { CSRF = c || '' }
export async function aapi(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api/admin' + path, { method, credentials: 'same-origin', headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' ? { 'x-csrf-token': CSRF } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || 'request_failed'), { status: r.status, data })
  return data
}

export function useLoad(path, deps = []) {
  const [data, setData] = useState(null); const [error, setError] = useState(null)
  const reload = useCallback(() => { setError(null); return aapi(path).then(setData).catch(setError) }, [path])
  useEffect(() => { reload() }, [reload, ...deps])
  return { data, error, reload, setData }
}

export const STATUS = {
  pending_payment: ['بانتظار الدفع', 'Awaiting payment', 'bg-yellow-50 text-yellow-800 ring-yellow-200'],
  new: ['جديد', 'New', 'bg-gold/15 text-choco ring-gold/40'],
  confirmed: ['مؤكد', 'Confirmed', 'bg-blue-50 text-blue-800 ring-blue-200'],
  preparing: ['قيد التحضير', 'Preparing', 'bg-caramel/20 text-choco ring-caramel/40'],
  out_for_delivery: ['في الطريق', 'Out for delivery', 'bg-purple-50 text-purple-800 ring-purple-200'],
  delivered: ['تم التوصيل', 'Delivered', 'bg-green-50 text-green-800 ring-green-200'],
  cancelled: ['ملغي', 'Cancelled', 'bg-red-50 text-red-700 ring-red-200'],
}
export const NEXT = { new: 'confirmed', confirmed: 'preparing', preparing: 'out_for_delivery', out_for_delivery: 'delivered' }
export const Status = ({ s }) => { const { t } = useStore(); const [a, e, c] = STATUS[s] || [s, s, 'bg-ink/5']; return <span className={`inline-flex items-center whitespace-nowrap text-[11px] font-medium px-2.5 py-1 rounded-full ring-1 ${c}`}>{t(a, e)}</span> }

export const money = (n, lang) => (Number(n) || 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US') + (lang === 'ar' ? ' ج.م' : ' EGP')
export const dt = (d, lang, opts = { dateStyle: 'medium', timeStyle: 'short' }) => d ? new Date(d).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', ...opts }) : '—'

export const Card = ({ className = "", children, ...p }) => <div className={`${/(^|\s)bg-/.test(className) ? "" : "bg-white"} rounded-2xl border border-choco/5 shadow-sm ${className}`} {...p}>{children}</div>
export const PageTitle = ({ title, sub, actions }) => <div className="flex flex-wrap items-end justify-between gap-3 mb-6"><div><h1 className="font-serif text-2xl md:text-3xl text-choco">{title}</h1>{sub && <p className="text-sm text-ink/50 mt-1">{sub}</p>}</div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>
export const Btn = ({ kind = 'primary', className = '', ...p }) => <button className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition disabled:opacity-40 disabled:pointer-events-none ${{ primary: 'bg-choco text-cream hover:bg-[#2a1a17]', gold: 'bg-gold text-choco hover:bg-caramel', ghost: 'border border-choco/15 text-choco hover:border-gold bg-white', danger: 'border border-red-200 text-red-700 hover:bg-red-50 bg-white' }[kind]} ${className}`} {...p} />
export const Field = ({ label, error, hint, children, className = '' }) => <label className={`block ${className}`}><span className="block text-xs font-semibold text-choco/80 mb-1">{label}</span>{children}{hint && !error && <span className="block text-[11px] text-ink/40 mt-1">{hint}</span>}{error && <span className="block text-[11px] text-red-700 mt-1">{String(error)}</span>}</label>
export const inputCls = 'w-full border border-choco/15 bg-white rounded-xl px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 transition'
export const Input = (p) => <input {...p} className={`${inputCls} ${p.className || ''}`} />
export const Select = ({ children, ...p }) => <select {...p} className={`${inputCls} ${p.className || ''}`}>{children}</select>
export const Textarea = (p) => <textarea rows={3} {...p} className={`${inputCls} ${p.className || ''}`} />
export const Toggle = ({ checked, onChange, label }) => <label className="inline-flex items-center gap-2 cursor-pointer select-none text-sm"><button type="button" role="switch" aria-checked={!!checked} onClick={() => onChange(!checked)} className={`w-10 h-6 rounded-full relative transition ${checked ? 'bg-choco' : 'bg-choco/15'}`}><span className={`absolute top-1 w-4 h-4 rounded-full bg-cream transition ${checked ? 'start-5 bg-gold' : 'start-1'}`} /></button>{label}</label>
export const Empty = ({ children }) => <div className="text-center text-sm text-ink/40 py-14">{children}</div>
export const Spinner = () => <div className="py-16 grid place-items-center"><span className="w-8 h-8 rounded-full border-4 border-gold/30 border-t-gold animate-spin" /></div>
export const Table = ({ head, children }) => <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-start text-[11px] text-ink/40 border-b border-choco/5">{head.map((h, i) => <th key={i} className="text-start font-semibold px-4 py-3 whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="divide-y divide-choco/5">{children}</tbody></table></div>
export const Td = ({ className = '', ...p }) => <td className={`px-4 py-3 align-middle ${className}`} {...p} />

export function Drawer({ open, onClose, title, children, footer, wide }) {
  useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [open, onClose])
  if (!open) return null
  return <div className="fixed inset-0 z-50 flex justify-end print:hidden" role="dialog" aria-modal="true"><div className="absolute inset-0 bg-choco/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
    <div className={`relative h-full w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} bg-cream shadow-2xl flex flex-col animate-fadeUp`}>
      <div className="flex items-center justify-between px-6 py-4 border-b border-choco/10 bg-white"><h2 className="font-serif text-xl text-choco">{title}</h2><button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-choco/5 text-xl" aria-label="close">×</button></div>
      <div className="flex-1 overflow-y-auto p-6">{children}</div>
      {footer && <div className="px-6 py-4 border-t border-choco/10 bg-white flex gap-2 justify-end">{footer}</div>}
    </div></div>
}

export const errText = (e, t) => {
  if (!e) return null; const c = e.data?.error || e.message
  const M = { validation: ['تحقق من الحقول المظللة', 'Please check the highlighted fields'], forbidden: ['ليس لديك صلاحية', 'You don’t have permission'], csrf: ['انتهت الجلسة، أعد تحميل الصفحة', 'Session expired — reload the page'], last_admin: ['لا يمكن إزالة آخر مدير', 'Cannot remove the last admin'], owner_protected: ['المدير الرئيسي محمي — لا يمكن تعديله أو حذفه', 'The main admin is protected — cannot be edited or removed'], cannot_delete_self: ['لا يمكنك حذف حسابك', 'You cannot delete yourself'], cannot_demote_self: ['لا يمكنك تقليل صلاحياتك', 'You cannot demote yourself'], final_status_admin_only: ['تغيير حالة نهائية يتطلب مديراً', 'Only an admin can change a final status'], same_status: ['الحالة كما هي', 'Status unchanged'], already_team: ['هذا البريد في الفريق بالفعل', 'This email is already on the team'], weak_password: ['كلمة مرور ضعيفة (١٠ أحرف وأرقام)', 'Weak password (10+ chars, letters & digits)'] }
  return M[c] ? t(...M[c]) : c
}
/** Small form-state helper with server field errors */
export function useForm(initial) {
  const [f, setF] = useState(initial); const [errors, setErrors] = useState({}); const [busy, setBusy] = useState(false); const [err, setErr] = useState(null)
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? (v.target.type === 'number' ? (v.target.value === '' ? null : Number(v.target.value)) : v.target.value) : v }))
  const run = async (fn) => { setBusy(true); setErr(null); setErrors({}); try { return await fn(f) } catch (e) { setErr(e); setErrors(e.data?.fields || {}); throw e } finally { setBusy(false) } }
  return { f, setF, set, errors, busy, err, run }
}
export const Loc = ({ label, value = {}, onChange, error, area, max }) => { const C = area ? Textarea : Input; const e = typeof error === 'object' ? error : { ar: error, en: error }
  return <div className="grid sm:grid-cols-2 gap-3"><Field label={`${label} · عربي`} error={e?.ar}><C dir="rtl" maxLength={max} value={value?.ar || ''} onChange={(x) => onChange({ ...value, ar: x.target.value })} /></Field><Field label={`${label} · English`} error={e?.en}><C dir="ltr" maxLength={max} value={value?.en || ''} onChange={(x) => onChange({ ...value, en: x.target.value })} /></Field></div> }

export async function fileToDataUrl(file, maxW = 1600) {
  const url = URL.createObjectURL(file); const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url })
  const scale = Math.min(1, maxW / img.width); const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return c.toDataURL('image/webp', 0.85)
}
export function ImageField({ value = [], onChange, max = 8 }) {
  const { t } = useStore(); const [busy, setBusy] = useState(false); const [url, setUrl] = useState(''); const [err, setErr] = useState(null)
  const upload = async (files) => { setBusy(true); setErr(null); try { for (const f of [...files].slice(0, max - value.length)) { const r = await aapi('/uploads', { method: 'POST', body: { dataUrl: await fileToDataUrl(f) } }); value = [...value, r.url]; onChange(value) } } catch (e) { setErr(e.data?.fields?.dataUrl || e.message) } finally { setBusy(false) } }
  const move = (i, d) => { const n = [...value]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n) }
  return <div>
    <div className="flex flex-wrap gap-3">{value.map((src, i) => <div key={src + i} className="relative w-24 h-24 rounded-xl overflow-hidden bg-white border border-choco/10 group"><img src={src} alt="" className="w-full h-full object-cover" />{i === 0 && <span className="absolute top-1 start-1 text-[9px] bg-choco text-gold px-1.5 rounded">{t('رئيسية', 'Main')}</span>}
      <div className="absolute inset-x-0 bottom-0 flex justify-between bg-choco/70 text-cream text-xs opacity-0 group-hover:opacity-100 transition"><button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="px-2 py-1 disabled:opacity-30">‹</button><button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="px-2 py-1">✕</button><button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="px-2 py-1 disabled:opacity-30">›</button></div></div>)}
      {value.length < max && <label className={`w-24 h-24 rounded-xl border-2 border-dashed border-choco/20 grid place-items-center text-center text-[11px] text-ink/50 cursor-pointer hover:border-gold ${busy ? 'opacity-60' : ''}`}><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => upload(e.target.files)} />{busy ? '…' : <span>＋<br />{t('رفع صورة', 'Upload')}</span>}</label>}</div>
    <div className="flex gap-2 mt-2"><Input dir="ltr" aria-label={t('رابط الصورة', 'Image URL')} placeholder="https://… image URL" value={url} onChange={(e) => setUrl(e.target.value)} /><Btn type="button" kind="ghost" disabled={!/^(https:\/\/|\/uploads\/)/.test(url)} onClick={() => { onChange([...value, url]); setUrl('') }}>{t('إضافة', 'Add')}</Btn></div>
    {err && <p className="text-[11px] text-red-700 mt-1">{err}</p>}
  </div>
}
export function Confirm({ text, onYes, children, kind = 'danger' }) {
  const { t } = useStore()
  const ask = (e) => { e?.stopPropagation?.(); if (window.confirm(text || t('هل أنت متأكد؟', 'Are you sure?'))) onYes() }
  // The handler goes on the real control, not on a wrapper: a clickable span around a button is not keyboard reachable.
  if (!children) return <Btn kind={kind} type="button" onClick={ask}>{t('حذف', 'Delete')}</Btn>
  return cloneElement(children, { onClick: ask })
}
