// Encoders produce plain, static QR payloads. All form values stay in the browser.
export const formats = {
  url: ['URL', 'Link2', [['url', 'Website address', 'url', 'https://example.com']]],
  text: ['Text', 'Type', [['text', 'Your text', 'area', 'Write something…']]],
  wifi: [
    'Wi-Fi',
    'Wifi',
    [
      ['ssid', 'Network name', 'text', 'Home Wi-Fi'],
      [
        'security',
        'Security',
        [
          ['WPA', 'WPA / WPA2'],
          ['WEP', 'WEP'],
          ['nopass', 'Open network'],
        ],
      ],
      ['password', 'Password', 'password', 'Wi-Fi password'],
      ['hidden', 'Hidden network', 'check'],
    ],
  ],
  contact: [
    'Contact',
    'Contact',
    [
      ['first', 'First name', 'text', 'First name'],
      ['last', 'Last name', 'text', 'Last name'],
      ['phone', 'Mobile', 'tel', '+91 98765 43210'],
      ['email', 'Email', 'email', 'you@example.com'],
      ['org', 'Company', 'text', 'Company name'],
      ['job', 'Job title', 'text', 'Job title'],
      ['website', 'Website', 'url', 'https://'],
      ['address', 'Address', 'text', 'Street and city'],
    ],
  ],
  email: [
    'Email',
    'Mail',
    [
      ['to', 'Recipient', 'email', 'you@example.com'],
      ['subject', 'Subject', 'text', 'Hello!'],
      ['body', 'Message', 'area', 'Optional message'],
    ],
  ],
  whatsapp: [
    'WhatsApp',
    'MessageCircle',
    [
      ['phone', 'Number with country code', 'tel', '+91 98765 43210'],
      ['message', 'Message', 'area', 'Hi there!'],
    ],
  ],
  upi: [
    'UPI',
    'IndianRupee',
    [
      ['upi', 'UPI ID', 'text', 'yourname@bank'],
      ['name', 'Payee name', 'text', 'Your name'],
      ['amount', 'Amount in ₹ (optional)', 'number', '0.00'],
      ['note', 'Note', 'text', 'Optional'],
    ],
  ],
  phone: ['Call', 'Phone', [['phone', 'Phone number', 'tel', '+91 98765 43210']]],
  sms: [
    'SMS',
    'MessageSquare',
    [
      ['phone', 'Phone number', 'tel', '+91 98765 43210'],
      ['message', 'Message', 'area', 'Your message'],
    ],
  ],
  geo: [
    'Location',
    'MapPin',
    [
      ['lat', 'Latitude', 'decimal', '12.9716'],
      ['lng', 'Longitude', 'decimal', '77.5946'],
    ],
  ],
  event: [
    'Event',
    'CalendarDays',
    [
      ['title', 'Event name', 'text', 'Launch party'],
      ['place', 'Location', 'text', 'Venue'],
      ['start', 'Starts (local time)', 'datetime-local'],
      ['end', 'Ends (local time)', 'datetime-local'],
      ['note', 'Description', 'area', 'Optional details'],
    ],
  ],
  custom: ['App link', 'Smartphone', [['link', 'Deep link', 'text', 'myapp://open/item']]],
}
export const xml = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c],
  )
const escapeWifi = (v) => v.replace(/[\\;,":]/g, '\\$&')
const card = (v = '') => v.replace(/[\\;,]/g, '\\$&').replace(/\r?\n|\r/g, '\\n')
function ensure(ok, msg) {
  if (!ok) throw new Error(msg)
}
function query(props) {
  const qs = Object.entries(props)
    .filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
  return qs.length ? '?' + qs.join('&') : ''
}
function url(raw) {
  const msg = 'Enter a valid website address.'
  ensure(raw && !/\s/.test(raw), msg)
  const s = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw
  let u
  try {
    u = new URL(s)
  } catch {
    throw Error(msg)
  }
  ensure(
    u.hostname &&
      (u.hostname.includes('.') || u.hostname === 'localhost' || u.hostname.startsWith('[')) &&
      !u.username &&
      !u.password &&
      !u.hostname.endsWith('.') &&
      !u.hostname.startsWith('.'),
    msg,
  )
  return s
}
function phone(raw) {
  const p = raw.replace(/[\s()\-\.]/g, '')
  ensure(/^\+?\d{3,15}$/.test(p), 'Enter a valid phone number.')
  return p
}
function mail(v) {
  ensure(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address.')
  return v
}
export function payload(kind, data = {}) {
  const v = (key) => (data[key] ?? '').toString().trim()
  switch (kind) {
    case 'url':
      return url(v('url'))
    case 'text':
      ensure(v('text'), 'Add some text to get started.')
      return data.text
    case 'wifi': {
      ensure(v('ssid'), 'Enter a Wi-Fi network name.')
      let sec = data.security || 'WPA'
      ensure(sec === 'nopass' || data.password, 'Enter the Wi-Fi password or select an open network.')
      return (
        'WIFI:T:' +
        sec +
        ';S:' +
        escapeWifi(data.ssid) +
        ';' +
        (sec === 'nopass' ? '' : 'P:' + escapeWifi(data.password) + ';') +
        (data.hidden ? 'H:true;' : '') +
        ';'
      )
    }
    case 'contact': {
      const first = v('first'),
        last = v('last'),
        full = [first, last].filter(Boolean).join(' ')
      ensure(full, 'Enter a contact name.')
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:' + card(last) + ';' + card(first) + ';;;',
        'FN:' + card(full),
      ]
      if (v('phone')) lines.push('TEL;TYPE=CELL:' + phone(v('phone')))
      if (v('email')) lines.push('EMAIL:' + card(mail(v('email'))))
      if (v('org')) lines.push('ORG:' + card(v('org')))
      if (v('job')) lines.push('TITLE:' + card(v('job')))
      if (v('website')) lines.push('URL:' + url(v('website')))
      if (v('address')) lines.push('ADR:;;' + card(v('address')) + ';;;;')
      return [...lines, 'END:VCARD'].join('\r\n')
    }
    case 'email':
      return 'mailto:' + mail(v('to')) + query({ subject: v('subject'), body: data.body })
    case 'phone':
      return 'tel:' + phone(v('phone'))
    case 'sms':
      return 'sms:' + phone(v('phone')) + query({ body: data.message })
    case 'whatsapp': {
      const n = phone(v('phone')).replace(/^\+/, '')
      ensure(/^[1-9]\d{6,14}$/.test(n), 'Include the country code in the number.')
      return 'https://wa.me/' + n + query({ text: data.message })
    }
    case 'upi': {
      ensure(/^[\w.-]+@[a-z\d.-]+$/i.test(v('upi')), 'Enter a UPI ID such as yourname@bank.')
      ensure(v('name'), 'Enter the payee’s name.')
      const a = v('amount')
      ensure(
        !a || (/^\d+(\.\d{1,2})?$/.test(a) && Number(a) > 0 && Number(a) < 1e12),
        'Use a positive amount with up to two decimal places.',
      )
      return (
        'upi://pay' +
        query({
          pa: v('upi'),
          pn: v('name'),
          am: a ? Number(a).toFixed(2) : '',
          cu: 'INR',
          tn: v('note'),
        })
      )
    }
    case 'geo': {
      ensure(
        ['lat', 'lng'].every(
          (k, i) => /^[+-]?(\d+\.?\d*|\.\d+)$/.test(v(k)) && Math.abs(+v(k)) <= [90, 180][i],
        ),
        'Use a latitude from −90 to 90 and a longitude from −180 to 180.',
      )
      return 'geo:' + v('lat') + ',' + v('lng')
    }
    case 'event': {
      ensure(v('title'), 'Give the event a name.')
      ensure(
        v('start') && v('end') && new Date(v('end')) > new Date(v('start')),
        'Set a start time and a later end time.',
      )
      const when = (k) => v(k).slice(0, 16).replace(/[-:]/g, '') + '00'
      return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//QR Pop//EN',
        'BEGIN:VEVENT',
        'SUMMARY:' + card(v('title')),
        'DTSTART:' + when('start'),
        'DTEND:' + when('end'),
        'LOCATION:' + card(v('place')),
        'DESCRIPTION:' + card(v('note')),
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n')
    }
    case 'custom':
      ensure(
        /^[a-z][a-z0-9+.-]*:\S+$/i.test(v('link')) &&
          !/^(javascript|vbscript|data|file):/i.test(v('link')),
        'Enter an app link with a valid scheme.',
      )
      return v('link')
    default:
      throw Error('Choose a content type.')
  }
}
