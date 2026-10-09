// Static UI strings (per language). Usage: tr(lang, 'footer.credit')
import ar from './ar.json'
import en from './en.json'
const DICT = { ar, en }
export const tr = (lang, key) => key.split('.').reduce((o, k) => o?.[k], DICT[lang] || DICT.ar) ?? key.split('.').reduce((o, k) => o?.[k], DICT.ar) ?? key
