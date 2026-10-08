// Lightweight Portable Text renderer (Sanity rich text) — headings, paragraphs, quotes, lists, marks, links, images.
import { Img } from './ui'
const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
const spanText = (b) => (b.children || []).map((c) => c.text).join('')
function Spans({ block }) {
  const defs = Object.fromEntries((block.markDefs || []).map((d) => [d._key, d]))
  return (block.children || []).map((c, i) => {
    let el = c.text
    for (const m of c.marks || []) {
      if (m === 'strong') el = <strong key={m}>{el}</strong>
      else if (m === 'em') el = <em key={m}>{el}</em>
      else if (m === 'underline') el = <u key={m}>{el}</u>
      else if (defs[m]?._type === 'link') el = <a key={m} href={defs[m].href} target="_blank" rel="noreferrer" className="text-gold underline">{el}</a>
    }
    return <span key={i}>{el}</span>
  })
}
export const headingsOf = (blocks = []) => blocks.filter((b) => b.style === 'h2').map((b) => ({ id: slug(spanText(b)), text: spanText(b) }))

export default function PortableText({ value = [], className = '' }) {
  const out = []; let list = null
  value.forEach((b, i) => {
    if (b.listItem) { const tag = b.listItem === 'number' ? 'ol' : 'ul'; if (!list || list.tag !== tag) { list = { tag, items: [] }; out.push(list) } list.items.push(<li key={i}><Spans block={b} /></li>); return }
    list = null
    if (b._type === 'image') return out.push(<figure key={i} className="my-8"><Img src={b.url} alt={b.alt || ''} className="w-full rounded-2xl" />{b.alt && <figcaption className="text-xs text-ink/50 text-center mt-2">{b.alt}</figcaption>}</figure>)
    const s = b.style || 'normal'
    if (s === 'h2') out.push(<h2 key={i} id={slug(spanText(b))} className="font-serif text-2xl md:text-3xl text-choco mt-10 mb-4 scroll-mt-32"><Spans block={b} /></h2>)
    else if (s === 'h3') out.push(<h3 key={i} className="font-serif text-xl text-choco mt-8 mb-3"><Spans block={b} /></h3>)
    else if (s === 'blockquote') out.push(<blockquote key={i} className="border-s-4 border-gold bg-gold/5 rounded-e-xl px-5 py-4 my-6 font-serif italic text-lg text-choco"><Spans block={b} /></blockquote>)
    else out.push(<p key={i} className="my-4 leading-loose"><Spans block={b} /></p>)
  })
  return <div className={`text-ink/80 ${className}`}>{out.map((x, i) => x.tag ? (x.tag === 'ol' ? <ol key={'l' + i} className="list-decimal ps-6 space-y-2 my-4 marker:text-gold marker:font-semibold">{x.items}</ol> : <ul key={'l' + i} className="list-disc ps-6 space-y-2 my-4 marker:text-gold">{x.items}</ul>) : x)}</div>
}
