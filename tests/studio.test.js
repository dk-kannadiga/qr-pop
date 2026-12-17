import test from 'node:test'
import assert from 'node:assert/strict'
import { Resvg } from '@resvg/resvg-js'
import jsQR from 'jsqr'
import ZX from '@zxing/library'
import { initialStyle, makeQR, preset, presets, pixels, eyes, pupils } from '../src/qr.js'
import { payload, formats } from '../src/content.js'
import { pdf } from '../src/export.js'

const url = 'https://example.com'
function check(text, style, width = 512, secondReader = false) {
  const { svg } = makeQR(text, { ...initialStyle(), ...style }, width)
  const img = new Resvg(svg, { background: 'white' }).render()
  const rgba = new Uint8ClampedArray(img.pixels)
  const code = jsQR(rgba, img.width, img.height, { inversionAttempts: 'dontInvert' })
  assert.equal(
    code?.data,
    text,
    'Failed to decode at width ' + width + ' for ' + JSON.stringify(style) + ' and ' + text,
  )
  if (secondReader) {
    const lum = new Uint8ClampedArray(img.width * img.height)
    for (let i = 0; i < lum.length; i++)
      lum[i] = (rgba[4 * i] + 2 * rgba[4 * i + 1] + rgba[4 * i + 2]) / 4
    const bitmap = new ZX.BinaryBitmap(
      new ZX.HybridBinarizer(new ZX.RGBLuminanceSource(lum, img.width, img.height)),
    )
    assert.equal(new ZX.QRCodeReader().decode(bitmap).getText(), text)
  }
}
const cases = {
  url: [{ url: 'example.com' }, url],
  text: [{ text: 'ನಮಸ್ಕಾರ ಡೀಕೆ 🌻' }, 'ನಮಸ್ಕಾರ ಡೀಕೆ 🌻'],
  wifi: [{ ssid: 'A;B', password: 'a:b,c', hidden: true }, 'WIFI:T:WPA;S:A\\;B;P:a\\:b\\,c;H:true;;'],
  contact: [
    { first: 'DK', last: 'K', org: 'A;B' },
    'BEGIN:VCARD\r\nVERSION:3.0\r\nN:K;DK;;;\r\nFN:DK K\r\nORG:A\\;B\r\nEND:VCARD',
  ],
  email: [
    { to: 'test@example.com', subject: 'A & B', body: 'ok?' },
    'mailto:test@example.com?subject=A%20%26%20B&body=ok%3F',
  ],
  whatsapp: [{ phone: '+91 12345 67890', message: 'Hi!' }, 'https://wa.me/911234567890?text=Hi!'],
  upi: [
    { upi: 'demo@bank', name: 'A B', amount: '2.5' },
    'upi://pay?pa=demo%40bank&pn=A%20B&am=2.50&cu=INR',
  ],
  phone: [{ phone: '+1 (234) 567-8900' }, 'tel:+12345678900'],
  sms: [{ phone: '12345', message: 'Hello 🌿' }, 'sms:12345?body=Hello%20%F0%9F%8C%BF'],
  geo: [{ lat: '12.9716', lng: '77.5946' }, 'geo:12.9716,77.5946'],
  custom: [{ link: 'myapp://foo' }, 'myapp://foo'],
  event: [
    { title: 'Friday', start: '2026-12-18T09:05', end: '2026-12-18T10:05' },
    /DTSTART:20261218T090500\r\nDTEND:20261218T100500/,
  ],
}
test('Each form builds the expected payload and round-trips including Unicode', () => {
  for (const kind of Object.keys(formats)) {
    const [form, expected] = cases[kind],
      text = payload(kind, form)
    if (expected instanceof RegExp) assert.match(text, expected)
    else assert.equal(text, expected)
    check(text, {})
    assert.throws(() => payload(kind, {}))
  }
})
test('Invalid coordinates, amounts and oversized QR codes are rejected', () => {
  assert.throws(() => payload('geo', { lat: 91, lng: 14 }))
  assert.throws(() => payload('upi', { name: 'Test', upi: 'a@bank', amount: '-10' }))
  assert.throws(() => makeQR('a'.repeat(4000), initialStyle()))
  assert.throws(() => payload('custom', { link: 'javascript:alert(1)' }))
  assert.equal(
    payload('wifi', { ssid: 'Open', security: 'nopass', password: 'ignored' }),
    'WIFI:T:nopass;S:Open;;',
  )
})
test('Decode all presets at two sizes with Latin and Kannada payloads', () => {
  for (const i of presets.keys())
    for (const text of [url, 'Hello world!', 'ನಮಸ್ಕಾರ ಡೀಕೆ', 'https://dk-kannadiga.github.io/qr-pop/'])
      for (const size of [256, 512]) check(text, preset(i), size)
})
test('Verify all pixel and eye shapes against two resolutions', () => {
  for (const [key, values] of Object.entries({ pixel: pixels, eye: eyes, pupil: pupils }))
    for (const v of values) for (const w of [256, 512]) check(url, { [key]: v }, w)
})
test('Confirm presets against an independent ZXing decoder', () => {
  for (const i of presets.keys()) check(url, preset(i), 512, true)
})
test('Logos, frames, gradients and asymmetric corners still decode', () => {
  for (const logo of ['Smile', 'Bolt', 'Heart', 'Play', 'Star', 'Chat', 'Flower', 'Initials'])
    check(url, { logo })
  for (const frame of ['Top', 'Bottom', 'Outline', 'Corners'])
    check(url, { frame, logo: 'Smile', gradient: 'Radial', transparent: true })
  check(url, {
    corners: [{ eye: 'Leaf' }, { eye: 'Drop', pupil: 'Heart' }, {}],
    gradient: 'Linear',
    inkMode: false,
  })
  assert.equal(makeQR('logo', { ...initialStyle(), logo: 'Smile', ec: 'L' }).ec, 'H')
  assert.doesNotMatch(
    makeQR('A', { ...initialStyle(), frame: 'Top', caption: '<x> & <script>' }).svg,
    /<script>/,
  )
})
test('PDF header and xref index point to the actual PDF objects', async () => {
  const a = await pdf(new Uint8Array(60), 4, 5).arrayBuffer()
  const s = Buffer.from(a).toString('latin1')
  assert.ok(s.startsWith('%PDF-1.4'))
  const start = Number(s.match(/startxref\n(\d+)/)[1])
  assert.equal(s.indexOf('xref'), start)
  for (let i = 1; i <= 5; i++)
    assert.equal(+s.slice(start).split('\n')[2 + i].slice(0, 10), s.indexOf(i + ' 0 obj'))
})
