import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { api } from '../lib/api'
import { BRAND } from '../brand'

const ERR = {
  CredentialsSignin: ['رقم الموبايل/البريد أو كلمة المرور غير صحيحة', 'Incorrect mobile/email or password'], email_taken: ['هذا البريد مسجل بالفعل', 'This email is already registered'], phone_taken: ['هذا الرقم مسجل بالفعل — سجّل الدخول', 'This number is already registered — sign in'],
  too_many_attempts: ['محاولات كثيرة، حاول لاحقاً', 'Too many attempts, try later'], too_many_requests: ['طلبات كثيرة، انتظر قليلاً', 'Too many requests, please wait'],
  validation: ['تحقق من البيانات المدخلة', 'Please check the highlighted fields'], network: ['تعذر الاتصال بالخادم', 'Could not reach the server'],
}
const FIELD = { name: ['الاسم مطلوب', 'Name is required'], email: ['بريد غير صحيح', 'Invalid email'], password: ['٨ أحرف على الأقل', 'At least 8 characters'], phone: ['رقم موبايل مصري غير صحيح', 'Invalid Egyptian mobile'] }

/**
 * The sign-in / register form. It is a plain component, not a page: it is shown inside the
 * AuthModal over the shop (see src/components/AuthModal.jsx), so the store stays visible and the
 * visitor is never dropped on a bare login page.
 */
export function AuthCard({ next = null, onDone, onCancel }) {
  const { t, signIn, refreshSession, notify } = useStore()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', phone: '', login: '', password: '' })
  const [err, setErr] = useState(''); const [fields, setFields] = useState({}); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setFields({ ...fields, [k]: null }); setErr('') }
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const r = mode === 'login'
        ? await signIn('credentials', { login: f.login.trim(), password: f.password })
        : await signIn('register', { name: f.name, phone: f.phone.trim(), email: f.email.trim() || undefined, password: f.password })
      const u = r?.user || (await refreshSession())
      if (onDone) onDone(u)
      else notify(t('تم تسجيل الدخول ✓', 'Signed in ✓'))
    } catch (e2) { setErr(e2.data?.error || 'network'); setFields(e2.data?.fields || {}) } finally { setBusy(false) }
  }
  const E = ({ k }) => fields[k] ? <p className="text-xs text-red-700 mt-1">{fields[k] === 'taken' ? t(...(k === 'phone' ? ERR.phone_taken : ERR.email_taken)) : t(...(FIELD[k] || ERR.validation))}</p> : null
  const inp = (k, ph, props = {}) => <div><input className={`input ${fields[k] ? '!border-red-400' : ''}`} placeholder={ph} value={f[k]} onChange={set(k)} {...props} /><E k={k} /></div>

  return (<div>
    <img src={BRAND.mark.src} width="52" height="58" alt={BRAND.alt} className="mx-auto" />
    <h2 className="font-serif text-2xl text-choco text-center mt-2">{mode === 'register' ? t('إنشاء حساب', 'Create account') : t('تسجيل الدخول', 'Sign in')}</h2>
    <p className="text-center text-sm text-ink/50 mt-1 mb-5">{t('تابع طلباتك، احفظ عناوينك ومفضلتك', 'Track orders, save addresses & wishlist')}</p>
    {next === '/admin' && <p className="text-xs bg-gold/10 text-choco rounded-xl px-3 py-2 mb-4">{t('سجّل الدخول بحساب الإدارة لفتح اللوحة.', 'Sign in with a staff or admin account to open the dashboard.')}</p>}

    {err && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-2 mb-4">{t(...(ERR[err] || ERR.network))}</p>}

    <form onSubmit={submit} className="space-y-3">
      {mode === 'register' ? <>{inp('name', t('الاسم', 'Name'), { autoComplete: 'name', required: true })}{inp('phone', t('رقم الموبايل 01xxxxxxxxx', 'Mobile number 01xxxxxxxxx'), { type: 'tel', inputMode: 'numeric', maxLength: 11, dir: 'ltr', autoComplete: 'tel', required: true })}{inp('email', t('البريد الإلكتروني (اختياري)', 'Email (optional)'), { type: 'email', autoComplete: 'email', dir: 'ltr' })}</>
        : inp('login', t('رقم الموبايل أو البريد الإلكتروني', 'Mobile number or email'), { autoComplete: 'username', dir: 'ltr', required: true })}
      {inp('password', t('كلمة المرور', 'Password'), { type: 'password', autoComplete: mode === 'login' ? 'current-password' : 'new-password', minLength: 8, required: true })}
      {mode === 'login' && <Link to="/forgot" className="block text-xs text-ink/50 hover:text-gold text-end -mt-1">{t('نسيت كلمة المرور؟', 'Forgot password?')}</Link>}
      <button disabled={busy} className="btn-primary w-full">{busy ? '…' : mode === 'login' ? t('دخول', 'Sign in') : t('إنشاء الحساب', 'Create account')}</button>
      <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); setFields({}) }} className="w-full text-sm text-gold">{mode === 'login' ? t('ليس لديك حساب؟ أنشئ حساباً', 'No account? Register') : t('لديك حساب؟ سجل الدخول', 'Have an account? Sign in')}</button>
    </form>

    {onCancel && <button type="button" onClick={onCancel} className="block w-full text-center text-xs text-ink/50 mt-4 hover:text-gold">{t('متابعة التسوق', 'Continue shopping')}</button>}
  </div>)
}

/**
 * /#/login is only ever reached by a redirect (/?next=…) or an old bookmark. Either way the
 * visitor lands on the shop with the sign-in dialog open — the store stays the first screen.
 */
export default function Login() {
  const { user, authReady, openAuth } = useStore(); const [sp] = useSearchParams(); const nav = useNavigate()
  const next = sp.get('next')
  useEffect(() => {
    if (!authReady) return
    if (user) return nav(next || (['admin', 'staff'].includes(user.role) ? '/admin' : '/account'), { replace: true })
    // Signed out: open the dialog on top of the page they were heading to (never /admin — that
    // would bounce straight back here), so the shop stays on screen behind the sign-in form.
    openAuth(next)
    nav(next && !next.startsWith('/admin') ? next : '/', { replace: true })
  }, [authReady, user])
  return <div className="container-x py-32 text-center text-ink/40">…</div>
}

// ───────── Forgot / reset password — email is used ONLY here, and only if the account has one ─────────
const Shell = ({ title, sub, children }) => <section className="container-x py-14 max-w-md"><div className="card p-7 md:p-9"><img src={BRAND.mark.src} width="56" height="62" alt={BRAND.alt} className="mx-auto" /><h1 className="font-serif text-3xl text-choco text-center mt-3">{title}</h1>{sub && <p className="text-center text-sm text-ink/50 mt-1 mb-6">{sub}</p>}{children}</div></section>
export function Forgot() {
  const { t, openAuth } = useStore(); const [email, setEmail] = useState(''); const [state, setState] = useState('idle')
  const submit = async (e) => { e.preventDefault(); setState('busy'); try { await api('/auth/forgot', { method: 'POST', body: { email: email.trim() } }); setState('sent') } catch (x) { setState(x.data?.error === 'too_many_requests' ? 'limited' : x.data?.error === 'validation' ? 'invalid' : 'error') } }
  return <Shell title={t('نسيت كلمة المرور', 'Forgot password')} sub={t('اكتب البريد المسجل في حسابك وسنرسل لك رابطاً لتعيين كلمة مرور جديدة', 'Enter the email saved on your account and we’ll send you a reset link')}>
        {state === 'sent' ? <div className="text-center space-y-3"><div className="text-4xl">📩</div><p className="text-sm text-ink/70">{t('إذا كان هذا البريد مسجلاً لدينا، ستصلك رسالة خلال دقائق. تفقد مجلد الرسائل غير المرغوبة أيضاً.', 'If this email is on an account, a message is on its way. Check your spam folder too.')}</p><button onClick={() => openAuth()} className="btn-primary inline-flex">{t('العودة لتسجيل الدخول', 'Back to sign in')}</button></div> :
    <form onSubmit={submit} className="space-y-3">
      <input className="input" type="email" dir="ltr" required autoComplete="email" aria-label={t('البريد الإلكتروني', 'Email address')} placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      {state === 'invalid' && <p className="text-xs text-red-700">{t('بريد غير صحيح', 'Invalid email')}</p>}
      {state === 'limited' && <p className="text-xs text-red-700">{t('محاولات كثيرة، حاول بعد ساعة', 'Too many attempts, try again in an hour')}</p>}
      {state === 'error' && <p className="text-xs text-red-700">{t('تعذر الاتصال بالخادم', 'Could not reach the server')}</p>}
      <button disabled={state === 'busy'} className="btn-primary w-full">{state === 'busy' ? '…' : t('أرسل الرابط', 'Send link')}</button>
      <p className="text-[11px] text-center text-ink/50">{t('لم تضف بريداً لحسابك؟ راسلنا على واتساب وسنساعدك.', 'No email on your account? Message us on WhatsApp and we’ll help.')}</p>
      <button onClick={() => openAuth()} className="block w-full text-center text-sm text-gold">{t('العودة لتسجيل الدخول', 'Back to sign in')}</button>
    </form>}
  </Shell>
}
export function Reset() {
  const { t, refreshSession, user } = useStore(); const [sp] = useSearchParams(); const nav = useNavigate()
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); if (pw.length < 8) return setErr('weak'); if (pw !== pw2) return setErr('mismatch')
    setBusy(true); setErr('')
    try { const r = await api('/auth/reset', { method: 'POST', body: { token: sp.get('token') || '', password: pw } }); await refreshSession?.(); nav(['admin', 'staff'].includes(r.user?.role) ? '/admin' : '/account', { replace: true }) }
    catch (x) { setErr(x.data?.error === 'reset_expired' ? 'expired' : x.data?.error === 'validation' ? 'weak' : 'network') } finally { setBusy(false) }
  }
  const M = { weak: ['٨ أحرف على الأقل', 'At least 8 characters'], mismatch: ['كلمتا المرور غير متطابقتين', 'Passwords don’t match'], expired: ['الرابط منتهي أو مستخدم — اطلب رابطاً جديداً', 'This link expired or was used — request a new one'], network: ['تعذر الاتصال بالخادم', 'Could not reach the server'] }
  return <Shell title={t('كلمة مرور جديدة', 'New password')} sub={t('اختر كلمة مرور جديدة لحسابك', 'Choose a new password for your account')}>
    <form onSubmit={submit} className="space-y-3">
      <input className="input" type="password" autoComplete="new-password" minLength={8} required aria-label={t('كلمة المرور الجديدة', 'New password')} placeholder={t('كلمة المرور الجديدة', 'New password')} value={pw} onChange={(e) => setPw(e.target.value)} />
      <input className="input" type="password" autoComplete="new-password" minLength={8} required aria-label={t('أعد كتابتها', 'Repeat it')} placeholder={t('أعد كتابتها', 'Repeat it')} value={pw2} onChange={(e) => setPw2(e.target.value)} />
      {err && <p className="text-xs text-red-700">{t(...M[err])} {err === 'expired' && <Link to="/forgot" className="underline">{t('اطلب رابطاً', 'Request link')}</Link>}</p>}
      <button disabled={busy} className="btn-primary w-full">{busy ? '…' : t('حفظ وتسجيل الدخول', 'Save & sign in')}</button>
    </form>
  </Shell>
}
