import QR from 'qrcode/lib/core/qrcode.js'
import { xml } from './content.js'

export const pixels = [
  'Square',
  'Soft',
  'Dots',
  'Liquid',
  'Pills',
  'Stripes',
  'Diamond',
  'Hex',
  'Spark',
  'Plus',
  'Heart',
  'Flower',
]
export const eyes = [
  'Square',
  'Round',
  'Circle',
  'Leaf',
  'Drop',
  'Cut',
  'Octagon',
  'Shield',
  'Petal',
  'Bubble',
]
export const pupils = [
  'Square',
  'Round',
  'Circle',
  'Leaf',
  'Diamond',
  'Hex',
  'Star',
  'Heart',
  'Plus',
  'Flower',
]
export const presets = [
  ['Grape Pop', '#6126dc', '#ffffff', 'Liquid', 'Round', 'Round', '#e8dcff', '#43159e'],
  ['Classic', '#14131a', '#ffffff', 'Square', 'Square', 'Square', '#eeeeef'],
  ['Bubblegum', '#d20b68', '#fff2f7', 'Dots', 'Circle', 'Circle', '#ffd4ea', '#a30e57'],
  ['Matcha', '#086447', '#f4fff2', 'Soft', 'Leaf', 'Round', '#cdf4cd', '#073f34'],
  ['Ocean', '#1142b4', '#effaff', 'Pills', 'Drop', 'Circle', '#c9efff', '#112675', '#008492'],
  ['Mango', '#b53600', '#fffae2', 'Hex', 'Cut', 'Round', '#ffe8a2', '#652100'],
  ['Berry', '#8711b6', '#fff6ff', 'Flower', 'Bubble', 'Flower', '#f4d5ff', '#5c1574', '#d00b57'],
  ['Midnight', '#18154a', '#e2eeff', 'Stripes', 'Octagon', 'Round', '#cdd8ff', '#121233'],
]
export function preset(n) {
  const [, fg, bg, pixel, eye, pupil, , eyeInk = fg, end] = presets[n]
  return {
    fg,
    bg,
    pixel,
    eye,
    pupil,
    eyeInk,
    pupilInk: eyeInk,
    inkMode: eyeInk !== fg,
    gradient: end ? 'Linear' : 'Solid',
    end: end || '#1462e6',
    angle: 120,
    transparent: false,
    corners: [{}, {}, {}],
    density: 100,
  }
}
export const initialStyle = () => ({
  ...preset(0),
  logo: 'None',
  logoSize: 20,
  logoPad: 9,
  logoBack: 'Soft',
  logoText: 'DK',
  logoImg: '',
  margin: 4,
  ec: 'H',
  frame: 'None',
  frameColor: '#211932',
  caption: 'SCAN ME',
  captionInk: '#ffffff',
})
export const initial = () => ({
  style: initialStyle(),
  kind: 'url',
  forms: { url: { url: 'https://example.com' } },
})
const f = (x) => +x.toFixed(3)
function poly(cx, cy, r, n, inner = 1, offset = -Math.PI / 2) {
  let path = ''
  for (let i = 0; i < n; i++) {
    let a = offset + (Math.PI * 2 * i) / n,
      rad = i % 2 ? inner * r : r
    path += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rad) + ' ' + f(cy + Math.sin(a) * rad)
  }
  return path + 'Z'
}
export function box(x, y, w, h, a = 0, b = a, c = a, d = b) {
  if (!a && !b && !c && !d) return `M${x} ${y}h${w}v${h}h-${w}Z`
  const r = x + w,
    t = y + h
  return `M${x + a} ${y}H${r - b}Q${r} ${y} ${r} ${y + b}V${t - c}Q${r} ${t} ${r - c} ${t}H${x + d}Q${x} ${t} ${x} ${t - d}V${y + a}Q${x} ${y} ${x + a} ${y}Z`
}
export function shape(kind, x, y, w, inset = 0) {
  const c = x + w / 2,
    d = y + w / 2,
    r = w / 2,
    e = x + w,
    t = y + w
  switch (kind) {
    case 'Circle':
    case 'Dots':
      return `M${x} ${d}a${r} ${r} 0 1 0 ${w} 0a${r} ${r} 0 1 0 -${w} 0Z`
    case 'Square':
      return box(x, y, w, w)
    case 'Round':
    case 'Soft':
      return box(x, y, w, w, Math.max(1, w * 0.28 - inset * 0.44))
    case 'Leaf':
      return box(x, y, w, w, w * 0.39, 0)
    case 'Drop':
      return box(x, y, w, w, w * 0.46, w * 0.46, w * 0.04, w * 0.46)
    case 'Petal':
      return box(x, y, w, w, 0, w * 0.46)
    case 'Shield':
      return box(x, y, w, w, 0, 0, w * 0.48, w * 0.48)
    case 'Bubble':
      return box(x, y, w, w, w * 0.46)
    case 'Cut':
    case 'Octagon': {
      const a = kind === 'Cut' ? w * 0.22 : w * 0.235,
        b = kind === 'Cut' ? 0 : a
      return `M${x + a} ${y}H${e - b}L${e} ${y + b}V${t - a}L${e - a} ${t}H${x + b}L${x} ${t - b}V${y + a}Z`
    }
    case 'Diamond': {
      if (w < 25) return poly(c, d, r * 1.06, 4)
      const p = r * 0.32
      return `M${c - p} ${y}h${p * 2}L${e} ${d - p}v${2 * p}L${c + p} ${t}h-${p * 2}L${x} ${d + p}v-${p * 2}Z`
    }
    case 'Hex':
      return poly(c, d, r * 1.03, 6)
    case 'Plus': {
      const a = f(w * (w >= 25 ? 0.17 : 0.29)),
        b = f(w - 2 * a)
      return `M${x + a} ${y}h${b}v${a}h${a}v${b}h-${a}v${a}h-${b}v-${a}h-${a}v-${b}h${a}Z`
    }
    case 'Star':
      return poly(c, d, r * 1.14, 10, 0.76)
    case 'Spark':
      return poly(c, d, r * 1.04, 16, 0.73)
    case 'Flower': {
      let path = ''
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4,
          pt = (R, A) => f(c + Math.cos(A) * R) + ' ' + f(d + Math.sin(A) * R)
        path +=
          (i ? '' : 'M' + pt(r * 0.79, a - Math.PI / 8)) +
          'Q' +
          pt(r * 1.23, a) +
          ' ' +
          pt(r * 0.79, a + Math.PI / 8)
      }
      return path + 'Z'
    }
    case 'Heart':
      return `M${c} ${t}C${e + w * 0.55} ${y + w * 0.28} ${x + w * 0.76} ${y - w * 0.25} ${c} ${y + w * 0.16}C${x + w * 0.24} ${y - w * 0.25} ${x - w * 0.55} ${y + w * 0.28} ${c} ${t}Z`
    default:
      return box(x, y, w, w, w * 0.2)
  }
}
export function finder(style, index = 0, x = 0, y = 0) {
  const s = { ...style, ...style.corners[index] },
    a = s.inkMode ? s.eyeInk : 'url(#ink)',
    b = s.inkMode ? s.pupilInk : a
  const eye = shape(s.eye, 0, 0, 70) + shape(s.eye, 10, 10, 50, 10)
  const turn = [0, 90, -90][index]
  return `<g transform="translate(${x} ${y})"><path transform="rotate(${turn} 35 35)" d="${eye}" fill-rule="evenodd" fill="${a}"/><path d="${shape(s.pupil, 20, 20, 30)}" fill="${b}"/></g>`
}
function modulePath(kind, x, y, size, u, d, l, r) {
  const a = (10 - size) / 2,
    X = x + a,
    Y = y + a
  if (kind === 'Liquid') {
    const bend = size * 0.5
    return box(
      X,
      Y,
      size,
      size,
      !u && !l ? bend : 0,
      !u && !r ? bend : 0,
      !d && !r ? bend : 0,
      !d && !l ? bend : 0,
    )
  }
  if (kind === 'Pills' || kind === 'Stripes') {
    const h = kind === 'Stripes',
      s = f(size * 0.81),
      p = (10 - s) / 2,
      cap = s / 2
    return h
      ? box(X, y + p, size, s, l ? 0 : cap, r ? 0 : cap, r ? 0 : cap, l ? 0 : cap)
      : box(x + p, Y, s, size, u ? 0 : cap, u ? 0 : cap, d ? 0 : cap, d ? 0 : cap)
  }
  if (kind === 'Soft') return shape(kind, X + 0.45, Y + 0.45, size - 0.9)
  return shape(kind, X, Y, size)
}
export function swatch(kind) {
  const m = ['1101', '1011', '0110', '1101']
  let path = ''
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const on = (a, b) => m[b]?.[a] === '1'
      if (on(x, y))
        path += modulePath(
          kind,
          x * 10,
          y * 10,
          10,
          on(x, y - 1),
          on(x, y + 1),
          on(x - 1, y),
          on(x + 1, y),
        )
    }
  return path
}
export function emblem(kind, s = {}) {
  switch (kind) {
    case 'Image':
      return `<image width="100" height="100" href="${xml(s.logoImg)}" preserveAspectRatio="xMidYMid meet"/>`
    case 'Smile':
      return '<circle cx="50" cy="50" r="46" fill="#ffdf42" stroke="#17131d" stroke-width="5"/><g transform="rotate(-12 50 50)" fill="#17131d"><ellipse cx="36" cy="39" rx="5" ry="10"/><ellipse cx="64" cy="39" rx="5" ry="10"/><path d="M23 58C31 83 69 83 77 58" fill="none" stroke="#17131d" stroke-width="5" stroke-linecap="round"/></g>'
    case 'Bolt':
      return '<path d="M52 5H88L59 41H86L28 96L42 56H15Z" fill="#ffdd35" stroke="#181421" stroke-linejoin="round" stroke-width="6"/>'
    case 'Heart':
      return (
        '<path fill="#fb548f" stroke="#271629" stroke-width="4" d="' + shape('Heart', 6, 8, 88) + '"/>'
      )
    case 'Star':
      return (
        '<path fill="#ffcbea" d="' +
        poly(50, 51, 46, 10, 0.56) +
        '" stroke="#241627" stroke-width="5" stroke-linejoin="round"/>'
      )
    case 'Flower':
      return (
        '<path fill="#bb91ff" stroke="#1b152a" stroke-width="4" d="' +
        shape('Flower', 4, 4, 92) +
        '"/><circle cx="50" cy="50" r="20" fill="#ffeb70" stroke="#1b152a" stroke-width="4"/>'
      )
    case 'Chat':
      return '<path d="M9 48 A41 41 0 1 1 30 83L8 92L14 70Z" fill="#0ba369"/><path stroke="#fff" d="M28 39H72M28 57H56" stroke-width="8" stroke-linecap="round"/>'
    case 'Play':
      return '<rect x="2" y="16" width="96" height="68" rx="20" fill="#ed1722"/><path d="M41 33 L69 50 L41 67Z" fill="#fff"/>'
    case 'Initials':
      return `<rect width="100" height="100" rx="23" fill="${s.fg || '#5724dc'}"/><text x="50" y="52" dominant-baseline="central" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-weight="bold" font-size="${(s.logoText || 'DK').length > 2 ? 36 : 54}">${xml(s.logoText || 'DK')}</text>`
    default:
      return ''
  }
}
function gradient(s, n) {
  const a = (s.angle * Math.PI) / 180,
    p = (Math.cos(a) * n) / 2,
    q = (Math.sin(a) * n) / 2
  const tag = s.gradient === 'Radial' ? 'radialGradient' : 'linearGradient'
  const props =
    s.gradient === 'Radial'
      ? `cx="${n / 2}" cy="${n / 2}" r="${n * 0.63}"`
      : `x1="${n / 2 - p}" x2="${n / 2 + p}" y1="${n / 2 - q}" y2="${n / 2 + q}"`
  return `<${tag} id="ink" gradientUnits="userSpaceOnUse" ${props}><stop stop-color="${s.fg}"/><stop offset="1" stop-color="${s.gradient === 'Solid' ? s.fg : s.end}"/></${tag}>`
}
function frame(s, q, side, extra) {
  if (s.frame === 'None') return ''
  const c = s.frameColor,
    z = side * 0.018,
    p = extra / 2
  if (s.frame === 'Corners') {
    const l = side * 0.165
    return `<g fill="none" stroke="${c}" stroke-width="${z}" stroke-linecap="round" stroke-linejoin="round">${[0, 90, 180, 270].map((a) => `<path d="M${p} ${p + l}V${p}H${p + l}" transform="rotate(${a} ${side / 2} ${side / 2})"/>`).join('')}</g>`
  }
  if (s.frame === 'Outline')
    return `<rect x="${p}" y="${p}" width="${q + extra}" height="${q + extra}" rx="${extra * 1.6}" fill="none" stroke="${c}" stroke-width="${z}"/>`
  const top = s.frame === 'Top',
    text = s.caption || 'SCAN ME'
  const height = side * 0.165,
    fs = Math.min(side * 0.075, (side * 1.17) / Math.max(text.length, 1))
  return `<path fill="${c}" fill-rule="evenodd" d="${box(0, 0, side, side + height, side * 0.055)}${box(extra, top ? height + extra : extra, q, q, extra)}"/><text x="${side / 2}" y="${top ? (height + extra) / 2 : side + (height - extra) / 2}" text-anchor="middle" dominant-baseline="central" font-weight="bold" font-size="${fs}" font-family="Arial,sans-serif" fill="${s.captionInk}">${xml(text)}</text>`
}
// Use a single path for data modules to keep large, dense symbols fast.
// Finder patterns are drawn separately. Timing and alignment marks stay solid.
export function makeQR(text, s, output = 1024) {
  if (!text) throw Error('Enter content for the QR code.')
  if (text.length > 7500) throw Error('That’s too much data for a QR. Try shorter text.')
  const logo = s.logo !== 'None',
    ec = logo ? 'H' : s.ec
  let qr
  try {
    qr = QR.create(text, { errorCorrectionLevel: ec })
  } catch {
    throw Error('Too much data. Shorten the content or reduce error correction.')
  }
  const m = qr.modules,
    n = m.size,
    grid = n * 10,
    margin = s.margin * 10,
    inner = grid + margin * 2
  const extra = s.frame === 'None' ? 0 : Math.round(inner * 0.037),
    side = inner + extra * 2
  const banner = ['Top', 'Bottom'].includes(s.frame) ? side * 0.165 : 0,
    height = side + banner
  const loc = margin + extra,
    y0 = loc + (s.frame === 'Top' ? banner : 0)
  const L = (grid * s.logoSize) / 100,
    mid = grid / 2
  function on(x, y) {
    if (x < 0 || y < 0 || x >= n || y >= n || !m.get(y, x)) return false
    if ((y < 7 && (x < 7 || x >= n - 7)) || (y >= n - 7 && x < 7)) return false
    if (logo && Math.abs(x * 10 + 5 - mid) < L / 2 && Math.abs(y * 10 + 5 - mid) < L / 2) {
      const distance = Math.hypot(x * 10 + 5 - mid, y * 10 + 5 - mid)
      if (s.logoBack !== 'Circle' || distance < L / 2) return false
    }
    return true
  }
  let data = ''
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (on(x, y)) {
        data += m.isReserved(y, x)
          ? box(x * 10, y * 10, 10, 10)
          : modulePath(
              s.pixel,
              x * 10,
              y * 10,
              s.density / 10,
              on(x, y - 1),
              on(x, y + 1),
              on(x - 1, y),
              on(x + 1, y),
            )
      }
  let overlay = ''
  if (logo) {
    const pad = (s.logoPad / 100) * L,
      offset = mid - L / 2
    const back =
      s.logoBack === 'None'
        ? ''
        : `<path d="${shape(s.logoBack, offset, offset, L)}" fill="${s.transparent ? '#ffffff' : s.bg}"/>`
    overlay = `${back}<g transform="translate(${offset + pad} ${offset + pad}) scale(${(L - pad * 2) / 100})">${emblem(s.logo, s)}</g>`
  }
  const fill = s.transparent ? '' : `<rect width="100%" height="100%" fill="${s.bg}"/>`
  const finds = [
    [0, 0],
    [grid - 70, 0],
    [0, grid - 70],
  ]
    .map(([x, y], i) => finder(s, i, x, y))
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${output}" height="${Math.round((output * height) / side)}" viewBox="0 0 ${side} ${height}"><defs>${gradient(s, grid)}</defs>${fill}${frame(s, inner, side, extra)}<g transform="translate(${loc} ${y0})"><path d="${data}" fill="url(#ink)"${s.pixel === 'Square' ? ' shape-rendering="crispEdges"' : ''}/>${finds}${overlay}</g></svg>`
  return {
    svg,
    n,
    ec,
    version: qr.version,
    ratio: height / side,
    side,
    loc,
    y0,
    inner,
    extra,
    margin,
    output,
  }
}
