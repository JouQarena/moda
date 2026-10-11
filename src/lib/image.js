/**
 * Turn a picked image file into a small JPEG data URL, in the browser.
 *
 * InstaPay receipts are proof of a bank transfer: the shop has to look at them, but they don't
 * need to be gallery-quality. Shrinking + re-encoding on the device keeps them around 100-300 KB,
 * so the whole receipt can travel inside the order record itself — no object-storage bucket and
 * no extra service to pay for.
 */
export async function compressImage(file, { max = 1400, quality = 0.72, budget = 800000 } = {}) {
  const src = await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error('read_failed'))
    r.readAsDataURL(file)
  })
  const img = await new Promise((resolve, reject) => {
    const i = new Image()
    i.onload = () => resolve(i)
    i.onerror = () => reject(new Error('decode_failed'))
    i.src = src
  })
  const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1))
  const w = Math.max(1, Math.round((img.width || 1) * scale))
  const h = Math.max(1, Math.round((img.height || 1) * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  let out = canvas.toDataURL('image/jpeg', quality)
  let q = quality
  while (out.length > budget && q > 0.35) { q -= 0.1; out = canvas.toDataURL('image/jpeg', q) }
  return out
}

/** Human-readable size of a data URL, for the "file too big" message. */
export function dataUrlKb(dataUrl) {
  if (!dataUrl) return 0
  const i = dataUrl.indexOf(',')
  const b64 = i < 0 ? dataUrl : dataUrl.slice(i + 1)
  return Math.round((b64.length * 3) / 4 / 1024)
}
