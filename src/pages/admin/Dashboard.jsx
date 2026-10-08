import { Link } from 'react-router-dom'
import { useStore } from '../../store'
import { useLoad, Card, PageTitle, Spinner, Status, money, dt, STATUS, Empty } from './kit'

const Kpi = ({ label, value, sub, accent }) => <Card className={`p-5 ${accent ? 'bg-choco text-cream border-0' : ''}`}><p className={`text-xs ${accent ? 'text-gold' : 'text-ink/50'}`}>{label}</p><p className={`font-serif text-3xl mt-2 ${accent ? 'text-cream' : 'text-choco'}`}>{value}</p>{sub && <p className={`text-[11px] mt-1 ${accent ? 'text-cream/60' : 'text-ink/40'}`}>{sub}</p>}</Card>

function Chart({ series, lang }) {
  const max = Math.max(1, ...series.map((d) => d.revenue)); const W = 600, H = 160, bw = W / series.length
  return <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full h-48" role="img" aria-label="30-day revenue">
    {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={W} y1={H - g * H} y2={H - g * H} stroke="#3E2723" strokeOpacity=".06" />)}
    {series.map((d, i) => { const h = Math.max(d.revenue ? 3 : 1, (d.revenue / max) * (H - 8)); return <g key={d.day}><rect x={i * bw + 3} y={H - h} width={bw - 6} height={h} rx="3" fill={i === series.length - 1 ? '#C9A86A' : '#3E2723'} fillOpacity={d.revenue ? 0.85 : 0.12}><title>{`${d.day}: ${money(d.revenue, lang)} · ${d.orders}`}</title></rect>{i % 5 === 4 && <text x={i * bw + bw / 2} y={H + 16} fontSize="10" textAnchor="middle" fill="#2B2B2B" fillOpacity=".4">{d.day.slice(5)}</text>}</g> })}
  </svg>
}

export default function Dashboard() {
  const { t, lang } = useStore(); const { data: d } = useLoad('/dashboard')
  if (!d) return <Spinner />
  return <>
    <PageTitle title={t('لوحة التحكم', 'Dashboard')} sub={dt(new Date(), lang, { dateStyle: 'full' })} />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Kpi accent label={t('إيراد اليوم', 'Revenue today')} value={money(d.today.revenue, lang)} sub={t(`${d.today.orders} طلب اليوم`, `${d.today.orders} orders today`)} />
      <Kpi label={t('بانتظار التنفيذ', 'Pending fulfilment')} value={d.pending} sub={t('جديد · مؤكد · قيد التحضير', 'New · confirmed · preparing')} />
      <Kpi label={t('إيراد ٣٠ يوماً', '30-day revenue')} value={money(d.month.revenue, lang)} sub={t(`${d.month.orders} طلب`, `${d.month.orders} orders`)} />
      <Kpi label={t('مخزون منخفض', 'Low stock')} value={d.lowStock.length} sub={d.pendingReviews ? t(`${d.pendingReviews} تقييم بانتظار المراجعة`, `${d.pendingReviews} reviews to moderate`) : t('منتجات تحت الحد', 'Products under threshold')} />
    </div>
    <div className="grid lg:grid-cols-3 gap-4 mt-4">
      <Card className="p-5 lg:col-span-2"><div className="flex justify-between items-center"><h2 className="font-serif text-lg text-choco">{t('الإيراد – آخر ٣٠ يوماً', 'Revenue — last 30 days')}</h2><span className="text-[11px] text-ink/40">{t('بدون الملغي وغير المدفوع', 'Excl. cancelled & unpaid')}</span></div><Chart series={d.series} lang={lang} /></Card>
      <Card className="p-5"><h2 className="font-serif text-lg text-choco mb-3">{t('حسب الحالة', 'By status')}</h2><div className="space-y-2">{Object.keys(STATUS).map((s) => <Link key={s} to={`/admin/orders?status=${s}`} className="flex items-center justify-between hover:bg-cream rounded-lg px-2 py-1"><Status s={s} /><b className="text-choco">{d.byStatus[s] || 0}</b></Link>)}</div></Card>
    </div>
    <div className="grid lg:grid-cols-3 gap-4 mt-4">
      <Card className="lg:col-span-2"><div className="flex justify-between items-center p-5 pb-2"><h2 className="font-serif text-lg text-choco">{t('أحدث الطلبات', 'Recent orders')}</h2><Link to="/admin/orders" className="text-xs text-gold">{t('عرض الكل', 'View all')} →</Link></div>
        {d.recent.length ? <ul className="divide-y divide-choco/5">{d.recent.map((o) => <li key={o.id}><Link to={`/admin/orders/${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-cream/60 text-sm"><b className="text-choco font-mono text-xs" dir="ltr">#{o.id}</b><span className="flex-1 truncate">{o.name}</span><Status s={o.status} /><span className="w-24 text-end">{money(o.total, lang)}</span></Link></li>)}</ul> : <Empty>{t('لا طلبات بعد', 'No orders yet')}</Empty>}</Card>
      <div className="space-y-4">
        <Card className="p-5"><h2 className="font-serif text-lg text-choco mb-3">⚠️ {t('مخزون منخفض', 'Low stock')}</h2>{d.lowStock.length ? <ul className="space-y-2 text-sm">{d.lowStock.slice(0, 6).map((p) => <li key={p.id} className="flex justify-between"><Link to="/admin/products" className="truncate hover:text-gold">{t(p.name)}</Link><b className={p.stock === 0 ? 'text-red-700' : 'text-caramel'}>{p.stock}</b></li>)}</ul> : <p className="text-sm text-ink/40">{t('كل المنتجات متوفرة ✓', 'All products well stocked ✓')}</p>}</Card>
        <Card className="p-5"><h2 className="font-serif text-lg text-choco mb-3">{t('الأكثر مبيعاً', 'Top sellers')}</h2>{d.top.length ? <ol className="space-y-2 text-sm">{d.top.map(([n, q], i) => <li key={n} className="flex gap-2"><span className="text-gold w-4">{i + 1}</span><span className="flex-1 truncate">{n}</span><b>{q}</b></li>)}</ol> : <p className="text-sm text-ink/40">—</p>}</Card>
      </div>
    </div>
  </>
}
