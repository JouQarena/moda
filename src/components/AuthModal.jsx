import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { AuthCard } from '../pages/Auth'

/**
 * Sign-in as a layer over the shop.
 *
 * The store is always the first thing a visitor sees — there is no standalone login page any more.
 * /#/login (bookmarked, or redirected to by the /admin guard) lands on the shop with this dialog
 * open, so the shop is never hidden behind an authentication wall.
 */
export default function AuthModal() {
  const { authOpen, authNext, closeAuth, t } = useStore()
  const nav = useNavigate()

  useEffect(() => {
    if (!authOpen) return
    const onKey = (e) => { if (e.key === 'Escape') closeAuth() }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [authOpen, closeAuth])

  if (!authOpen) return null
  const done = (u) => {
    closeAuth()
    const team = u && ['admin', 'staff'].includes(u.role)
    nav(authNext || (team ? '/admin' : '/account'), { replace: true })
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t('تسجيل الدخول', 'Sign in')}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-choco/60 backdrop-blur-sm animate-fadeUp" onClick={closeAuth} aria-hidden="true" />
      <div className="relative w-full sm:max-w-md bg-cream rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto animate-fadeUp">
        <button onClick={closeAuth} aria-label={t('إغلاق', 'Close')} className="absolute top-3 end-4 text-2xl leading-none text-ink/40 hover:text-choco">×</button>
        <AuthCard next={authNext} onDone={done} onCancel={closeAuth} />
      </div>
    </div>
  )
}
