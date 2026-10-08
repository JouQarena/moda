// Tiny declarative validator. v(schema, input) → { ok, value } | { ok:false, fields }
const clean = (s) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim()
const cleanText = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[<>]/g, '').trim()
export const S = {
  str: ({ min = 0, max = 200, req = false, re, text = false } = {}) => (x) => { const s = text ? cleanText(x) : clean(x); if (!s) return req ? ['required'] : [null, '']; if (s.length < min) return ['too_short']; if (s.length > max) return ['too_long']; if (re && !re.test(s)) return ['invalid']; return [null, s] },
  num: ({ min = -Infinity, max = Infinity, int = false, req = false } = {}) => (x) => { if (x === '' || x == null) return req ? ['required'] : [null, null]; const n = Number(x); if (!Number.isFinite(n) || (int && !Number.isInteger(n)) || n < min || n > max) return ['invalid']; return [null, n] },
  bool: () => (x) => [null, x === true || x === 'true' || x === 1],
  oneOf: (list, { req = true } = {}) => (x) => (list.includes(x) ? [null, x] : !req && (x == null || x === '') ? [null, null] : ['invalid']),
  date: ({ req = false } = {}) => (x) => { if (!x) return req ? ['required'] : [null, null]; const d = new Date(x); return isNaN(d) ? ['invalid'] : [null, d.toISOString()] },
  loc: (o = {}) => (x) => { const ar = S.str({ ...o, req: o.req !== false })(x?.ar); const en = S.str({ ...o, req: false })(x?.en); if (ar[0] || en[0]) return [ar[0] ? 'ar_' + ar[0] : 'en_' + en[0]]; return [null, { ar: ar[1], en: en[1] }] },
  arr: (item, { max = 100 } = {}) => (x) => { if (!Array.isArray(x)) return [null, []]; if (x.length > max) return ['too_many']; const out = []; for (const i of x) { const [e, v] = item(i); if (e) return ['item_' + e]; out.push(v) } return [null, out] },
  obj: (schema) => (x) => { const r = v(schema, x || {}); return r.ok ? [null, r.value] : ['invalid:' + Object.keys(r.fields).join(',')] },
  slug: ({ req = true } = {}) => S.str({ req, max: 60, re: /^[a-z0-9][a-z0-9-]*$/ }),
  url: () => (x) => { const s = clean(x); if (!s) return [null, '']; return /^(https:\/\/|\/uploads\/|\/brand\/)/.test(s) ? [null, s] : ['invalid'] },
}
export function v(schema, input) {
  const value = {}; const fields = {}
  for (const [k, fn] of Object.entries(schema)) { const [e, val] = fn(input?.[k]); if (e) fields[k] = e; else value[k] = val }
  return Object.keys(fields).length ? { ok: false, fields } : { ok: true, value }
}
export const bad = (fields) => [422, { error: 'validation', fields }]
