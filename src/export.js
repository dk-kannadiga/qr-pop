import { zlibSync, strToU8, zipSync } from 'fflate'
import jsQR from 'jsqr'
import { makeQR } from './qr.js'
export const mime = {
  PNG: 'image/png',
  SVG: 'image/svg+xml',
  WebP: 'image/webp',
  JPG: 'image/jpeg',
  PDF: 'application/pdf',
}
export const dataUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
export async function canvasFor(qr, width, white = false) {
  const img = new Image()
  img.src = dataUrl(qr.svg)
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round(width * qr.ratio)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (white) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, canvas.height)
  }
  ctx.drawImage(img, 0, 0, width, canvas.height)
  return canvas
}
export async function canRead(qr, text) {
  const width = Math.min(
    qr.output,
    Math.ceil(qr.side / 10) * Math.max(4, Math.min(14, Math.round(5600 / qr.side))),
  )
  const c = await canvasFor(qr, width, true)
  const ctx = c.getContext('2d')
  const pixels = ctx.getImageData(0, 0, c.width, c.height)
  const result = jsQR(pixels.data, c.width, c.height)
  return !!result && result.data === text
}
export function download(blob, name) {
  const href = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 45000)
}
// One page, with a losslessly compressed RGB image and a 4-inch print width.
export function pdf(rgb, w, h) {
  const parts = [],
    offsets = [],
    height = +((288 * h) / w).toFixed(3)
  let length = 0
  const write = (data) => {
    const block = typeof data === 'string' ? strToU8(data) : data
    parts.push(block)
    length += block.length
  }
  const obj = (n, contents, bytes) => {
    offsets.push(length)
    write(`${n} 0 obj\n<< ${contents}`)
    if (bytes) {
      write(` /Length ${bytes.length} >>\nstream\n`)
      write(bytes)
      write('\nendstream')
    } else write(' >>')
    write('\nendobj\n')
  }
  write('%PDF-1.4\n%âãÏÓ\n')
  obj(1, '/Type /Catalog /Pages 2 0 R')
  obj(2, '/Type /Pages /Kids [3 0 R] /Count 1')
  obj(
    3,
    `/Type /Page /Parent 2 0 R /MediaBox [0 0 288 ${height}] /Contents 4 0 R /Resources << /XObject << /Image 5 0 R >> >>`,
  )
  obj(4, '', strToU8(`q\n288 0 0 ${height} 0 0 cm\n/Image Do\nQ`))
  obj(
    5,
    `/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode`,
    zlibSync(rgb, { level: 5 }),
  )
  const start = length
  write('xref\n0 6\n0000000000 65535 f \n')
  for (const offset of offsets) write(String(offset).padStart(10, '0') + ' 00000 n \n')
  write(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(parts, { type: mime.PDF })
}
export async function exportQR(qr, format, width) {
  if (format === 'SVG') return new Blob([qr.svg], { type: mime.SVG })
  const c = await canvasFor(qr, width, format === 'JPG' || format === 'PDF')
  if (format === 'PDF') {
    const a = c.getContext('2d').getImageData(0, 0, width, c.height).data
    const rgb = new Uint8Array(width * c.height * 3)
    for (let i = 0, j = 0; i < a.length; i += 4) {
      rgb[j++] = a[i]
      rgb[j++] = a[i + 1]
      rgb[j++] = a[i + 2]
    }
    return pdf(rgb, width, c.height)
  }
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) =>
        b && b.type === mime[format]
          ? resolve(b)
          : reject(Error('This browser can’t export that format. Try PNG.')),
      mime[format],
      0.98,
    ),
  )
}
export async function batch(entries, style, format, width, progress) {
  const files = {},
    bad = []
  for (let i = 0; i < entries.length; i++) {
    const text = entries[i],
      name = 'qr-' + String(i + 1).padStart(3, '0') + '.' + format.toLowerCase()
    try {
      const qr = makeQR(text, style, width)
      if (!(await canRead(qr, text))) bad.push(name)
      files[name] = new Uint8Array(await (await exportQR(qr, format, width)).arrayBuffer())
    } catch (e) {
      throw Error('Line ' + (i + 1) + ' · ' + e.message)
    }
    progress(i + 1)
    await new Promise((r) => setTimeout(r, 0))
  }
  if (bad.length)
    files['check-before-printing.txt'] = strToU8(
      'Please test these codes on a phone. Automated scan failed.\n' + bad.join('\n'),
    )
  return {
    blob: new Blob([zipSync(files, { level: format === 'SVG' ? 5 : 0 })], { type: 'application/zip' }),
    bad,
  }
}
export async function rasterizeLogo(file) {
  if (
    !file ||
    !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'].includes(file.type)
  )
    throw Error('Choose a PNG, JPG, WebP, GIF or SVG image.')
  if (file.size > 8 * 1024 * 1024) throw Error('Choose a logo under 8 MB.')
  const img = new Image(),
    href = URL.createObjectURL(file)
  try {
    img.src = href
    await img.decode()
    const c = document.createElement('canvas')
    const ratio = 512 / Math.max(img.naturalWidth, img.naturalHeight)
    c.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    c.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/png')
  } catch {
    throw Error('Couldn’t read this image. Try another file.')
  } finally {
    URL.revokeObjectURL(href)
  }
}
