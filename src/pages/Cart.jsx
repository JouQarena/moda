import { Link } from 'react-router-dom'
import { useStore, egp } from '../store'
import { Img } from '../components/ui'
import { FREE_SHIP } from '../lib/pricing'
import { Summary } from './Checkout'

export default function Cart() {
  const { t, lang, cart, setQty } = useStore()
  if (!cart.length) return <div className="container-x py-32 text-center"><div className="text-6xl">🍫</div><h1 className="font-serif text-4xl text-choco mt-4">{t('سلتك فارغة', 'Your cart is empty')}</h1><Link to="/shop" className="btn-primary mt-8">{t('ابدأ التسوق', 'Start shopping')}</Link></div>
  return (
    <section className="container-x py-12">
      <h1 className="h-title mb-10">{t('سلة التسوق', 'Shopping Cart')}</h1>
      <div className="grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-4">
          {cart.map((i) => (
            <div key={i.key} className="card p-4 flex gap-4 items-center">
              <Img src={i.img} alt="" className="w-24 h-24 rounded-2xl shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-serif text-lg text-choco">{t(i.name)}</p>
                {i.meta && <p className="text-xs text-ink/50 line-clamp-2">{t(i.meta)}</p>}
                {i.id === 'custom-box' && <Link to={`/gift-builder?edit=${encodeURIComponent(i.key)}`} className="text-xs text-gold underline">✏️ {t('تعديل العلبة', 'Edit box')}</Link>}
                <p className="text-sm text-gold mt-1">{egp(i.price, lang)}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center border border-choco/20 rounded-full"><button className="w-8 h-8" onClick={() => setQty(i.key, i.qty - 1)}>−</button><span className="w-6 text-center text-sm">{i.qty}</span><button className="w-8 h-8" onClick={() => setQty(i.key, i.qty + 1)}>+</button></div>
                <button onClick={() => setQty(i.key, 0)} className="text-xs text-ink/40 hover:text-red-700">{t('إزالة', 'Remove')}</button>
              </div>
            </div>
          ))}
          <div className="bg-caramel/15 rounded-2xl p-4 text-sm text-choco">❄️ {t('للحفاظ على جودة الشوكولاتة في حرارة مصر، نشحن جميع الطلبات في صندوق عازل حراري مع أكياس ثلج.', 'To protect your chocolate from the Egyptian heat, every order ships in an insulated box with ice packs.')}</div>
        </div>
        <div><Summary /><Link to="/checkout" className="btn-primary w-full mt-4">{t('إتمام الطلب', 'Proceed to Checkout')}</Link><p className="text-xs text-center text-ink/50 mt-3">{t(`توصيل مجاني فوق ${FREE_SHIP} ج.م`, `Free delivery over ${FREE_SHIP} EGP`)}</p></div>
      </div>
    </section>
  )
}
