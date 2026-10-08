// Minimal Sanity client (no SDK): GROQ over the CDN HTTP API. Works in browser and Node 18+.
const env = (typeof import.meta !== 'undefined' && import.meta.env) || (typeof process !== 'undefined' ? process.env : {})
const projectId = env.VITE_SANITY_PROJECT_ID || env.SANITY_PROJECT_ID
const dataset = env.VITE_SANITY_DATASET || env.SANITY_DATASET || 'production'
export const sanityEnabled = !!projectId

export async function groq(query, params = {}) {
  const qs = new URLSearchParams({ query })
  for (const [k, v] of Object.entries(params)) qs.set('$' + k, JSON.stringify(v))
  const r = await fetch(`https://${projectId}.apicdn.sanity.io/v2024-01-01/data/query/${dataset}?${qs}`)
  if (!r.ok) throw new Error('sanity ' + r.status)
  return (await r.json()).result
}
// Image helper: append CDN transforms to an asset URL
export const sized = (url, w = 900) => (url && url.includes('cdn.sanity.io') ? `${url}?w=${w}&auto=format&fit=crop` : url)
