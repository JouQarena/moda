import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { api } from '../lib/api'
import { BRAND } from '../brand'

const ERR = {
  CredentialsSignin: ['البريد أو كلمة المرور غير صحيحة', 'Incorrect email or password'], email_taken: ['هذا البريد مسجل بالفعل', 'This email is already registered'],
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
  const [tab, setTab] = useState('phone'); const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', code: '' })
  const [err, setErr] = useState(sp.get('error') || ''); const [fields, setFields] = useState({}); const [busy, setBusy] = useState(false)
  const [otpSent, setOtpSent] = useState(false); const [devCode, setDevCode] = useState(''); const [cool, setCool] = useState(0)
  // Same login for everyone: staff/admin go to the dashboard, customers to their account (an explicit ?next= wins)
  useEffect(() => { if (authReady && user) nav(sp.get('next') || (['admin', 'staff'].includes(user.role) ? '/admin' : '/account'), { replace: true }) }, [user, authReady])
  useEffect(() => { if (cool > 0) { const id = setTimeout(() => setCool(cool - 1), 1000); return () => clearTimeout(id) } }, [cool])
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setFields({ ...fields, [k]: null }); setErr('') }
  const run = async (fn) => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e.data?.error || 'network'); setFields(e.data?.fields || {}) } finally { setBusy(false) } }

  const submitEmail = (e) => { e.preventDefault(); run(() => mode === 'login' ? signIn('credentials', { email: f.email, password: f.password }) : signIn('register', { name: f.name, email: f.email, phone: f.phone || undefined, password: f.password })) }
  const requestOtp = (e) => { e?.preventDefault(); run(async () => { const r = await api('/auth/otp/request', { method: 'POST', body: { phone: f.phone } }); setOtpSent(true); setCool(60); setDevCode(r.devCode || '') }) }
  const verifyOtp = (e) => { e.preventDefault(); run(() => signIn('otp', { phone: f.phone, code: f.code, name: f.name })) }

  const E = ({ k }) => fields[k] ? <p className="text-xs text-red-700 mt-1">{fields[k] === 'taken' ? t(...ERR.email_taken) : t(...(FIELD[k] || ERR.validation))}</p> : null
  const inp = (k, ph, props = {}) => <div><input className={`input ${fields[k] ? '!border-red-400' : ''}`} placeholder={ph} value={f[k]} onChange={set(k)} {...props} /><E k={k} /></div>

  return (
    <section className="container-x py-14 max-w-md">
      <div className="card p-7 md:p-9">
        <img src={BRAND.mark.src} width="56" height="62" alt={BRAND.alt} className="mx-auto" />
        <h1 className="font-serif text-3xl text-choco text-center mt-3">{mode === 'register' && tab === 'email' ? t('إنشاء حساب', 'Create account') : t('أهلاً بعودتك', 'Welcome back')}</h1>
        <p className="text-center text-sm text-ink/50 mt-1 mb-6">{t('تابع طلباتك، احفظ عناوينك ومفضلتك', 'Track orders, save addresses & wishlist')}</p>

        <button onClick={() => signIn('google', { callbackUrl: next })} className="btn w-full border border-choco/15 bg-white hover:bg-cream text-ink"><Google />{t('المتابعة باستخدام Google', 'Continue with Google')}</button>
        <div className="flex items-center gap-3 my-5 text-xs text-ink/40"><span className="flex-1 h-px bg-choco/10" />{t('أو', 'or')}<span className="flex-1 h-px bg-choco/10" /></div>

        <div className="grid grid-cols-2 bg-cream rounded-full p-1 mb-5 text-sm">{[['phone', 'رقم الموبايل', 'Phone'], ['email', 'البريد الإلكتروني', 'Email']].map(([k, a, e]) => <button key={k} onClick={() => { setTab(k); setErr('') }} className={`rounded-full py-2 transition ${tab === k ? 'bg-choco text-cream' : 'text-choco'}`}>{t(a, e)}</button>)}</div>

        {err && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-2 mb-4">{t(...(ERR[err] || ERR.network))}</p>}

        {tab === 'phone' && (!otpSent ? (
          <form onSubmit={requestOtp} className="space-y-3">
            {inp('phone', '01xxxxxxxxx', { type: 'tel', inputMode: 'numeric', maxLength: 11, dir: 'ltr', autoComplete: 'tel', required: true })}
            <button disabled={busy} className="btn-primary w-full">{busy ? '…' : t('أرسل كود التحقق', 'Send verification code')}</button>
            <p className="text-[11px] text-center text-ink/40">{t('سنرسل كوداً من ٦ أرقام عبر SMS', 'We\'ll text you a 6-digit code')}</p>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-3 animate-fadeUp">
            <p className="text-sm text-ink/60 text-center">{t('أدخل الكود المرسل إلى', 'Enter the code sent to')} <b dir="ltr">{f.phone}</b> · <button type="button" onClick={() => { setOtpSent(false); setF({ ...f, code: '' }) }} className="text-gold underline">{t('تغيير', 'change')}</button></p>
            {devCode && <p className="text-xs text-center bg-yellow-50 text-yellow-800 rounded-lg py-1.5">DEV: {t('الكود', 'code')} <b className="font-mono">{devCode}</b> {t('(لا يوجد مزود SMS)', '(no SMS provider set)')}</p>}
            <input className="input text-center text-2xl tracking-[.5em] font-mono" dir="ltr" maxLength={6} inputMode="numeric" autoComplete="one-time-code" autoFocus value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.replace(/\D/g, '') })} required />
            <input className="input" placeholder={t('اسمك (للحسابات الجديدة)', 'Your name (new accounts)')} value={f.name} onChange={set('name')} />
            <button disabled={busy || f.code.length !== 6} className="btn-primary w-full disabled:opacity-50">{busy ? '…' : t('تحقق ودخول', 'Verify & sign in')}</button>
            <button type="button" disabled={cool > 0 || busy} onClick={requestOtp} className="w-full text-xs text-gold disabled:text-ink/30">{cool > 0 ? t(`إعادة الإرسال بعد ${cool} ث`, `Resend in ${cool}s`) : t('إعادة إرسال الكود', 'Resend code')}</button>
          </form>
        ))}

        {tab === 'email' && <form onSubmit={submitEmail} className="space-y-3">
          {mode === 'register' && <>{inp('name', t('الاسم', 'Name'), { autoComplete: 'name', required: true })}{inp('phone', t('الموبايل (اختياري)', 'Mobile (optional)'), { type: 'tel', maxLength: 11, dir: 'ltr' })}</>}
          {inp('email', t('البريد الإلكتروني', 'Email'), { type: 'email', autoComplete: 'email', dir: 'ltr', required: true })}
          {inp('password', t('كلمة المرور', 'Password'), { type: 'password', autoComplete: mode === 'login' ? 'current-password' : 'new-password', minLength: 8, required: true })}
          <button disabled={busy} className="btn-primary w-full">{busy ? '…' : mode === 'login' ? t('دخول', 'Sign in') : t('إنشاء الحساب', 'Create account')}</button>
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); setFields({}) }} className="w-full text-sm text-gold">{mode === 'login' ? t('ليس لديك حساب؟ أنشئ حساباً', 'No account? Register') : t('لديك حساب؟ سجل الدخول', 'Have an account? Sign in')}</button>
        </form>}

        <Link to={next === '/checkout' ? '/checkout' : '/shop'} className="block text-center text-xs text-ink/50 mt-5">{t('أو تابع كضيف ←', 'or continue as guest →')}</Link>
      </div>
    </section>
  )
}
