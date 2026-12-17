import {
  Link2,
  Type,
  Wifi,
  Contact,
  Mail,
  Phone,
  MessageCircle,
  IndianRupee,
  MessageSquare,
  MapPin,
  CalendarDays,
  Smartphone,
  CircleHelp,
  Bookmark,
  Moon,
  Sun,
  Undo2,
  Redo2,
  RotateCcw,
  Dices,
  Layers,
  SlidersHorizontal,
  BookmarkPlus,
  Maximize,
  FileImage,
  Scaling,
  ChevronDown,
  Download,
  Copy,
  ShieldCheck,
  Heart,
  X,
  QrCode,
  Globe,
  Clipboard,
  LayoutGrid,
  Grid2x2,
  Eye,
  EyeOff,
  Palette,
  Image,
  Frame,
  Check,
  Plus,
  TriangleAlert,
  CircleCheck,
  LoaderCircle,
  Info,
  Trash2,
  Upload,
  FolderOpen,
  ChevronRight,
  Dot,
  FileArchive,
  ScanLine,
  ImagePlus,
  Ellipsis,
  Paintbrush,
} from 'lucide'
import { formats, xml } from './content.js'
import {
  makeQR,
  eyes,
  pupils,
  pixels,
  shape,
  swatch,
  emblem,
  presets,
  preset,
  initialStyle,
} from './qr.js'
import { dataUrl } from './export.js'
const icons = {
  Link2,
  Type,
  Wifi,
  Contact,
  Mail,
  Phone,
  MessageCircle,
  IndianRupee,
  MessageSquare,
  MapPin,
  CalendarDays,
  Smartphone,
  CircleHelp,
  Bookmark,
  Moon,
  Sun,
  Undo2,
  Redo2,
  RotateCcw,
  Dices,
  Layers,
  SlidersHorizontal,
  BookmarkPlus,
  Maximize,
  FileImage,
  Scaling,
  ChevronDown,
  Download,
  Copy,
  ShieldCheck,
  Heart,
  X,
  QrCode,
  Globe,
  Clipboard,
  LayoutGrid,
  Grid2x2,
  Eye,
  EyeOff,
  Palette,
  Image,
  Frame,
  Check,
  Plus,
  TriangleAlert,
  CircleCheck,
  LoaderCircle,
  Info,
  Trash2,
  Upload,
  FolderOpen,
  ChevronRight,
  Dot,
  FileArchive,
  ScanLine,
  ImagePlus,
  Ellipsis,
  Paintbrush,
}
export const $ = (s) => document.querySelector(s)
export const $$ = (s) => [...document.querySelectorAll(s)]
export const icon = (name) =>
  `<svg class="ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">${icons[
    name
  ]
    .map(
      ([type, attrs]) =>
        '<' +
        type +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')}</svg>`
const active = (bool) => ' aria-pressed="' + !!bool + '"'
export const btn = (action, body, attrs = '', cls = 'plain') =>
  `<button class="${cls}" data-do="${action}" ${attrs}>${body}</button>`
const choice = (what, key, item, activeValue, inside, cls) =>
  btn(what, inside, `data-key="${key}" data-value="${item}"${active(item === activeValue)}`, cls)
export function typeButton(k, current) {
  return choice('type', 'kind', k, current, icon(formats[k][1]) + formats[k][0], 'chip')
}
export function typeRow(kind) {
  const show = Object.keys(formats).slice(0, 5)
  const other = !show.includes(kind)
  return (
    show.map((k) => typeButton(k, kind)).join('') +
    btn('more', (other ? formats[kind][0] : 'More') + icon('ChevronDown'), active(other), 'chip more')
  )
}
export function fieldHTML(kind, data = {}) {
  return formats[kind][2]
    .map(([key, label, type, ph]) => {
      const value = xml(data[key]),
        field = `data-field="${key}" aria-label="${label}"`
      if (key === 'password' && data.security === 'nopass') return ''
      if (kind === 'url')
        return `<div class="urlfield span">${icon('Globe')}<input ${field} type="url" autocomplete="off" spellcheck="false" placeholder="${ph}" value="${value}">${btn('paste', icon('Clipboard'), 'aria-label="Paste from clipboard" title="Paste from clipboard"', 'plain square')}</div>`
      if (type === 'check')
        return `<label class="checkline"><input type="checkbox" ${field} ${data[key] ? 'checked' : ''}>${label}</label>`
      const area = type === 'area'
      const input = area
        ? `<textarea rows="3" ${field} placeholder="${ph}">${value}</textarea>`
        : Array.isArray(type)
          ? `<div class="select"><select ${field}>${type.map(([k, l]) => `<option value="${k}" ${data[key] === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${icon('ChevronDown')}</div>`
          : `<div class="inputwrap"><input value="${value}" type="${type === 'decimal' ? 'text' : type}" ${field} placeholder="${ph || ''}" autocomplete="off" ${type === 'number' ? 'min="0" step="0.01" inputmode="decimal"' : type === 'decimal' ? 'inputmode="decimal"' : ''}>${type === 'password' ? btn('reveal', icon('Eye'), 'aria-label="Show password"', 'plain square') : ''}</div>`
      const big = area || formats[kind][2].length === 1 || ['whatsapp', 'sms'].includes(kind)
      return `<div class="field ${big ? 'span' : ''}"><span>${label}</span>${input}</div>`
    })
    .join('')
}
const tabs = {
  Presets: 'LayoutGrid',
  Pixels: 'Grid2x2',
  Eyes: 'Eye',
  Colors: 'Palette',
  Logo: 'Image',
  Frame: 'Frame',
}
export const tabRow = (selected) =>
  Object.entries(tabs)
    .map(([tab, i]) => choice('tab', 'tab', tab, selected, icon(i) + tab, 'tab'))
    .join('')
const presetCards = presets.map(([name, , bg, , , , tint], i) => {
  const opts = { ...initialStyle(), ...preset(i), margin: 0 }
  const qr = makeQR('POP', opts, 180)
  return `<span class="tile" style="background:${tint}"><img src="${dataUrl(qr.svg.replace('fill="' + bg + '"', 'fill="none"'))}" alt=""> <span class="selected">${icon('Check')}</span></span><span>${name}</span>`
})
function pictures(s) {
  const list = presetCards.map((tile, i) => {
    const ps = preset(i)
    const match = Object.keys(ps).every(
      (k) =>
        k === 'angle' ||
        (k === 'end' && ps.gradient === 'Solid') ||
        JSON.stringify(s[k]) === JSON.stringify(ps[k]),
    )
    return btn('preset', tile, 'data-index="' + i + '"' + active(match), 'preset')
  })
  return '<div class="presets">' + list.join('') + '</div>'
}
const row = (label, content) => `<div class="group"><h3>${label}</h3>${content}</div>`
const selectOne = (key, names, value) =>
  `<div class="choices">${names.map((n) => choice('change', key, n, value, n, 'chip')).join('')}</div>`
export function slider(key, label, n, lo, hi, unit = '', step = 1) {
  return `<label class="slider"><span>${label}</span><output data-out="${key}">${n}${unit}</output><input type="range" data-prop="${key}" min="${lo}" max="${hi}" value="${n}" step="${step}" data-unit="${unit}"></label>`
}
const toggle = (key, label, v) =>
  `<label class="checkline"><input type="checkbox" role="switch" data-prop="${key}" ${v ? 'checked' : ''}>${label}</label>`
function shapes(s, key, list) {
  return `<div class="shapes">${list
    .map((name) => {
      let draw =
        key === 'pixel'
          ? swatch(name)
          : key === 'eye'
            ? shape(name, 0, 0, 70) + shape(name, 10, 10, 50, 10)
            : shape(name, 5, 5, 30)
      const w = key === 'eye' ? 70 : 40
      return choice(
        'change',
        key,
        name,
        s[key],
        `<svg viewBox="-1 -1 ${w + 2} ${w + 2}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${draw}"/></svg><span>${name}</span>`,
        'shape',
      )
    })
    .join('')}</div>`
}
const color = (key, label, c) =>
  `<label class="color"><span>${label}</span><span class="well"><input type="color" data-prop="${key}" aria-label="${label} picker" value="${c}"><input type="text" autocomplete="off" spellcheck="false" maxlength="7" aria-label="${label} hex" data-hex="${key}" value="${c.toUpperCase()}"></span></label>`
const textInput = (key, label, val, max) =>
  `<label class="field">${label}<input type="text" maxlength="${max}" data-prop="${key}" value="${xml(val)}" autocomplete="off"></label>`
const palettes = [
  ['#17151D', '#FFFFFF'],
  ['#6126DC', '#FFFFFF'],
  ['#153bb7', '#e7f3ff'],
  ['#005935', '#c3ffd4'],
  ['#d10558', '#fff3f9'],
  ['#4c1636', '#ffda63'],
  ['#453973', '#f6edff'],
  ['#173536', '#c1f457'],
]
export function options(s, tab, corner) {
  const spot = corner === -1 ? s : { ...s, ...s.corners[corner] }
  switch (tab) {
    case 'Presets':
      return pictures(s)
    case 'Pixels':
      return (
        row('Pixel shape', shapes(s, 'pixel', pixels)) +
        slider('density', 'Pixel size', s.density, 75, 100, '%', 1) +
        '<p class="hint">Bigger pixels are easier to scan. Alignment marks stay square.</p>'
      )
    case 'Eyes':
      return (
        row(
          'Choose a corner',
          `<div class="choices">${['All eyes', 'Top left', 'Top right', 'Bottom left'].map((n, i) => choice('corner', 'corner', i - 1, corner, n, 'chip')).join('')}</div>`,
        ) +
        row('Outer eye', shapes(spot, 'eye', eyes)) +
        row('Inner eye', shapes(spot, 'pupil', pupils)) +
        toggle('inkMode', 'Separate eye colors', spot.inkMode) +
        (spot.inkMode
          ? '<div class="fields">' +
            color('eyeInk', 'Outer eye', spot.eyeInk) +
            color('pupilInk', 'Inner eye', spot.pupilInk) +
            '</div>'
          : '')
      )
    case 'Colors':
      return (
        row(
          'Quick palettes',
          '<div class="palettes">' +
            palettes
              .map(([a, b], i) =>
                btn(
                  'palette',
                  '',
                  `title="${a} on ${b}" aria-label="${a} on ${b}" data-index="${i}" style="--a:${a};--b:${b}"`,
                  'palette',
                ),
              )
              .join('') +
            '</div>',
        ) +
        row('Fill', selectOne('gradient', ['Solid', 'Linear', 'Radial'], s.gradient)) +
        '<div class="fields">' +
        color('fg', s.gradient === 'Solid' ? 'Foreground' : 'Start color', s.fg) +
        (s.gradient === 'Solid' ? '' : color('end', 'End color', s.end)) +
        (!s.transparent ? color('bg', 'Background', s.bg) : '') +
        '</div>' +
        (s.gradient === 'Linear' ? slider('angle', 'Direction', s.angle, 0, 360, '°') : '') +
        toggle('transparent', 'Transparent background', s.transparent) +
        '<p class="hint">' +
        (s.transparent ? 'Use on a light surface. JPG and PDF use white. ' : '') +
        'Eye colors can be set separately in Eyes.</p>'
      )
    case 'Logo':
      return (
        `<button id="drop" class="drop" data-do="upload">${icon('ImagePlus')}<strong>Upload a logo</strong><span>Drop or select PNG, JPG, WebP, GIF or SVG · 8 MB max</span></button>` +
        row(
          'Center artwork',
          '<div class="shapes logos">' +
            [
              'None',
              'Smile',
              'Bolt',
              'Star',
              'Heart',
              'Flower',
              'Chat',
              'Play',
              'Initials',
              ...(s.logoImg ? ['Image'] : []),
            ]
              .map((k) =>
                choice(
                  'change',
                  'logo',
                  k,
                  s.logo,
                  (k === 'None'
                    ? icon('X')
                    : `<svg aria-hidden="true" viewBox="0 0 100 100">${emblem(k, s)}</svg>`) + k,
                  'shape',
                ),
              )
              .join('') +
            '</div>',
        ) +
        (s.logo === 'None'
          ? ''
          : (s.logo === 'Initials' ? textInput('logoText', 'Initials', s.logoText, 3) : '') +
            slider('logoSize', 'Logo size', s.logoSize, 10, 28, '%') +
            slider('logoPad', 'Padding', s.logoPad, 0, 25, '%') +
            row(
              'Logo background',
              selectOne('logoBack', ['Soft', 'Square', 'Circle', 'None'], s.logoBack),
            ) +
            '<p class="hint">High error correction is on while a logo is in use.</p>')
      )
    case 'Frame':
      return (
        row(
          'Frame style',
          '<div class="shapes frames">' +
            ['None', 'Outline', 'Corners', 'Top', 'Bottom']
              .map((k) => {
                let art =
                  k === 'None'
                    ? icon('X')
                    : `<svg viewBox="0 0 54 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round">${k === 'Corners' ? '<path d="M3 20V8H15M39 8H51V20M3 44V56H15M39 56H51V44"/>' : `<rect x="3" y="${k === 'Outline' ? 8 : 3}" width="48" height="${k === 'Outline' ? 48 : 58}" rx="5"/>`}${k === 'Top' || k === 'Bottom' ? `<path stroke-width="10" d="M4 ${k === 'Top' ? 9 : 55}h46"/>` : ''}<path d="M14 23h9v9h-9zM30 23h9v9h-9zM14 38h9v9h-9zM30 38h5v6h5" transform="translate(0 ${k === 'Bottom' ? -8 : k === 'Top' ? 2 : -3})"/></svg>`
                return choice('change', 'frame', k, s.frame, art + k, 'shape')
              })
              .join('') +
            '</div>',
        ) +
        (s.frame !== 'None'
          ? ['Top', 'Bottom'].includes(s.frame)
            ? textInput('caption', 'Caption', s.caption, 30) +
              '<div class="fields">' +
              color('frameColor', 'Frame', s.frameColor) +
              color('captionInk', 'Caption', s.captionInk) +
              '</div>'
            : color('frameColor', 'Frame color', s.frameColor)
          : '') +
        slider('margin', 'Quiet zone', s.margin, 4, 12, ' modules')
      )
  }
}
export function setPalette(s, index) {
  const [fg, bg] = palettes[index]
  Object.assign(s, {
    fg,
    bg,
    gradient: 'Solid',
    transparent: false,
    inkMode: false,
    eyeInk: fg,
    pupilInk: fg,
  })
  s.corners.forEach((c) => {
    delete c.eyeInk
    delete c.pupilInk
    delete c.inkMode
  })
}
export function settings(s) {
  return `<div class="settings">${row('Error correction', s.logo !== 'None' ? '<b>High · H</b> (logo protection)' : `<div class="choices">${['Low', 'Medium', 'Quartile', 'High'].map((v, i) => choice('change', 'ec', 'LMQH'[i], s.ec, v, 'chip')).join('')}</div>`)}<p class="hint">Higher correction adds more pixels and helps scanners read a damaged or decorated code. Use High with artwork.</p>${slider('margin', 'Quiet zone', s.margin, 4, 12, ' modules')}<p class="hint">Leave a clear border of at least four modules around the QR when printing.</p>${btn('close', 'Done', '', 'puff primary')}</div>`
}
