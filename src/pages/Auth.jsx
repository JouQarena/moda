import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { api } from '../lib/api'
import { BRAND } from '../brand'

const ERR = {
  CredentialsSignin: ['رقم الموبايل/البريد أو كلمة المرور غير صحيحة', 'Incorrect mobile/email or password'], email_taken: ['هذا البريد مسجل بالفعل', 'This email is already registered'], phone_taken: ['هذا الرقم مسجل بالفعل — سجّل الدخول', 'This number is already registered — sign in'],
  too_many_attempts: ['محاولات كثيرة، حاول لاحقاً', 'Too many attempts, try later'], too_many_requests: ['طلبات كثيرة، انتظر قليلاً', 'Too many requests, please wait'],
  otp_invalid: ['الكود غير صحيح', 'Incorrect code'], otp_expired: ['انتهت صلاحية الكود، اطلب كوداً جديداً', 'Code expired, request a new one'],
  OAuthState: ['فشل تسجيل الدخول بجوجل، حاول مجدداً', 'Google sign-in failed, please retry'], OAuthCallback: ['فشل تسجيل الدخول بجوجل', 'Google sign-in failed'], EmailNotVerified: ['بريد جوجل غير موثق', 'Google email not verified'],
  validation: ['تحقق من البيانات المدخلة', 'Please check the highlighted fields'], network: ['تعذر الاتصال بالخادم', 'Could not reach the server'],
}
const FIELD = { name: ['الاسم مطلوب', 'Name is required'], email: ['بريد غير صحيح', 'Invalid email'], password: ['٨ أحرف على الأقل', 'At least 8 characters'], phone: ['رقم موبايل مصري غير صحيح', 'Invalid Egyptian mobile'] }

const Google = () => <svg viewBox="0 0 48 48" className="w-5 h-5"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>

export default function Login() {
  const { t, user, authReady, signIn } = useStore(); const nav = useNavigate(); const [sp] = useSearchParams()
  const next = sp.get('next') || '/account'
  const tab = 'email'; const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', phone: '', login: '', password: '' })
  const [err, setErr] = useState(sp.get('error') || ''); const [fields, setFields] = useState({}); const [busy, setBusy] = useState(false)
  // Google sign-in is only offered when it is actually configured (GOOGLE_CLIENT_ID set) —
  // otherwise the button would send the customer to a google_not_configured error.
  const [googleOn, setGoogleOn] = useState(false)
  useEffect(() => { api('/auth/providers').then((p) => setGoogleOn(!!p?.google?.enabled)).catch(() => setGoogleOn(false)) }, [])
  // Same login for everyone: staff/admin go to the dashboard, customers to their account (an explicit ?next= wins)
  useEffect(() => { if (authReady && user) nav(sp.get('next') || (['admin', 'staff'].includes(user.role) ? '/admin' : '/account'), { replace: true }) }, [user, authReady])
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setFields({ ...fields, [k]: null }); setErr('') }
  const run = async (fn) => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e.data?.error || 'network'); setFields(e.data?.fields || {}) } finally { setBusy(false) } }

  const submitEmail = (e) => { e.preventDefault(); run(() => mode === 'login' ? signIn('credentials', { login: f.login.trim(), password: f.password }) : signIn('register', { name: f.name, phone: f.phone.trim(), email: f.email.trim() || undefined, password: f.password })) }

  const E = ({ k }) => fields[k] ? <p className="text-xs text-red-700 mt-1">{fields[k] === 'taken' ? t(...(k === 'phone' ? ERR.phone_taken : ERR.email_taken)) : t(...(FIELD[k] || ERR.validation))}</p> : null
  const inp = (k, ph, props = {}) => <div><input className={`input ${fields[k] ? '!border-red-400' : ''}`} placeholder={ph} value={f[k]} onChange={set(k)} {...props} /><E k={k} /></div>

  return (
    <section className="container-x py-14 max-w-md">
      <div className="card p-7 md:p-9">
        <img src={BRAND.mark.src} width="56" height="62" alt={BRAND.alt} className="mx-auto" />
        <h1 className="font-serif text-3xl text-choco text-center mt-3">{mode === 'register' ? t('إنشاء حساب', 'Create account') : t('أهلاً بعودتك', 'Welcome back')}</h1>
        <p className="text-center text-sm text-ink/50 mt-1 mb-6">{t('تابع طلباتك، احفظ عناوينك ومفضلتك', 'Track orders, save addresses & wishlist')}</p>

        {googleOn && <>
          <button onClick={() => signIn('google', { callbackUrl: next })} className="btn w-full border border-choco/15 bg-white hover:bg-cream text-ink"><Google />{t('المتابعة باستخدام Google', 'Continue with Google')}</button>
          <div className="flex items-center gap-3 my-5 text-xs text-ink/40"><span className="flex-1 h-px bg-choco/10" />{t('أو', 'or')}<span className="flex-1 h-px bg-choco/10" /></div>
        </>}

        {err && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-2 mb-4">{t(...(ERR[err] || ERR.network))}</p>}

        {tab === 'email' && <form onSubmit={submitEmail} className="space-y-3">
          {mode === 'register' ? <>{inp('name', t('الاسم', 'Name'), { autoComplete: 'name', required: true })}{inp('phone', t('رقم الموبايل 01xxxxxxxxx', 'Mobile number 01xxxxxxxxx'), { type: 'tel', inputMode: 'numeric', maxLength: 11, dir: 'ltr', autoComplete: 'tel', required: true })}{inp('email', t('البريد الإلكتروني (اختياري)', 'Email (optional)'), { type: 'email', autoComplete: 'email', dir: 'ltr' })}</>
            : inp('login', t('رقم الموبايل أو البريد الإلكتروني', 'Mobile number or email'), { autoComplete: 'username', dir: 'ltr', required: true })}
          {inp('password', t('كلمة المرور', 'Password'), { type: 'password', autoComplete: mode === 'login' ? 'current-password' : 'new-password', minLength: 8, required: true })}
          {mode === 'login' && <Link to="/forgot" className="block text-xs text-ink/50 hover:text-gold text-end -mt-1">{t('نسيت كلمة المرور؟', 'Forgot password?')}</Link>}
          <button disabled={busy} className="btn-primary w-full">{busy ? '…' : mode === 'login' ? t('دخول', 'Sign in') : t('إنشاء الحساب', 'Create account')}</button>
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); setFields({}) }} className="w-full text-sm text-gold">{mode === 'login' ? t('ليس لديك حساب؟ أنشئ حساباً', 'No account? Register') : t('لديك حساب؟ سجل الدخول', 'Have an account? Sign in')}</button>
        </form>}

        <Link to={next === '/checkout' ? '/checkout' : '/shop'} className="block text-center text-xs text-ink/50 mt-5">{t('أو تابع كضيف ←', 'or continue as guest →')}</Link>
      </div>
    </section>
  )
}

// ───────── Forgot / reset password — email is used ONLY here, and only if the account has one ─────────
const Shell = ({ title, sub, children }) => <section className="container-x py-14 max-w-md"><div className="card p-7 md:p-9"><img src={BRAND.mark.src} width="56" height="62" alt={BRAND.alt} className="mx-auto" /><h1 className="font-serif text-3xl text-choco text-center mt-3">{title}</h1>{sub && <p className="text-center text-sm text-ink/50 mt-1 mb-6">{sub}</p>}{children}</div></section>
export function Forgot() {
  const { t } = useStore(); const [email, setEmail] = useState(''); const [state, setState] = useState('idle')
  const submit = async (e) => { e.preventDefault(); setState('busy'); try { await api('/auth/forgot', { method: 'POST', body: { email: email.trim() } }); setState('sent') } catch (x) { setState(x.data?.error === 'too_many_requests' ? 'limited' : x.data?.error === 'validation' ? 'invalid' : 'error') } }
  return <Shell title={t('نسيت كلمة المرور', 'Forgot password')} sub={t('اكتب البريد المسجل في حسابك وسنرسل لك رابطاً لتعيين كلمة مرور جديدة', 'Enter the email saved on your account and we’ll send you a reset link')}>
    {state === 'sent' ? <div className="text-center space-y-3"><div className="text-4xl">📩</div><p className="text-sm text-ink/70">{t('إذا كان هذا البريد مسجلاً لدينا، ستصلك رسالة خلال دقائق. تفقد مجلد الرسائل غير المرغوبة أيضاً.', 'If this email is on an account, a message is on its way. Check your spam folder too.')}</p><Link to="/login" className="btn-primary inline-flex">{t('العودة لتسجيل الدخول', 'Back to sign in')}</Link></div> :
    <form onSubmit={submit} className="space-y-3">
      <input className="input" type="email" dir="ltr" required autoComplete="email" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      {state === 'invalid' && <p className="text-xs text-red-700">{t('بريد غير صحيح', 'Invalid email')}</p>}
      {state === 'limited' && <p className="text-xs text-red-700">{t('محاولات كثيرة، حاول بعد ساعة', 'Too many attempts, try again in an hour')}</p>}
      {state === 'error' && <p className="text-xs text-red-700">{t('تعذر الاتصال بالخادم', 'Could not reach the server')}</p>}
      <button disabled={state === 'busy'} className="btn-primary w-full">{state === 'busy' ? '…' : t('أرسل الرابط', 'Send link')}</button>
      <p className="text-[11px] text-center text-ink/50">{t('لم تضف بريداً لحسابك؟ راسلنا على واتساب وسنساعدك.', 'No email on your account? Message us on WhatsApp and we’ll help.')}</p>
      <Link to="/login" className="block text-center text-sm text-gold">{t('العودة لتسجيل الدخول', 'Back to sign in')}</Link>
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
      <input className="input" type="password" autoComplete="new-password" minLength={8} required placeholder={t('كلمة المرور الجديدة', 'New password')} value={pw} onChange={(e) => setPw(e.target.value)} />
      <input className="input" type="password" autoComplete="new-password" minLength={8} required placeholder={t('أعد كتابتها', 'Repeat it')} value={pw2} onChange={(e) => setPw2(e.target.value)} />
      {err && <p className="text-xs text-red-700">{t(...M[err])} {err === 'expired' && <Link to="/forgot" className="underline">{t('اطلب رابطاً', 'Request link')}</Link>}</p>}
      <button disabled={busy} className="btn-primary w-full">{busy ? '…' : t('حفظ وتسجيل الدخول', 'Save & sign in')}</button>
    </form>
  </Shell>
}
