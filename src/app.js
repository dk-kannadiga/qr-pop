import { initial, initialStyle, presets, preset, makeQR, pixels, eyes, pupils } from './qr.js'
import { formats, payload, xml } from './content.js'
import { dataUrl, exportQR, download, rasterizeLogo, batch, canRead } from './export.js'
import {
  $,
  $$,
  icon,
  btn,
  fieldHTML,
  typeRow,
  typeButton,
  tabRow,
  options,
  settings,
  setPalette,
} from './ui.js'

let state = initial(),
  tab = 'Presets',
  corner = -1,
  activeModal = '',
  busy = false,
  bulkBusy = false
let rendered = null,
  content = '',
  scan = 'pending',
  checkTimer,
  toastTimer,
  validation = '',
  token = 0
let past = [],
  future = [],
  mergeKey = '',
  lastChange = 0
const modal = $('#modal'),
  body = $('#dialog-body'),
  code = $('#code')
const savedKey = 'qrpop:designs:1',
  themeKey = 'qrpop:theme:1'
const format = () => $('#format').value,
  size = () => +$('#width').value
const rand = (list) => list[Math.floor(Math.random() * list.length)]
const inModal = () => modal.open
const triggered = (action) => $$('[data-do="' + action + '"]')
const downlabel = () => icon('Download') + 'Download QR'
const html = (id, v) => {
  $('#' + id).innerHTML = v
}
const inform = (msg) => {
  clearTimeout(toastTimer)
  const t = $('#toast')
  ;(inModal() ? modal : document.body).append(t)
  t.textContent = msg
  t.hidden = false
  toastTimer = setTimeout(() => {
    t.hidden = true
  }, 3200)
}
function choices() {
  html('types', typeRow(state.kind))
  html('fields', fieldHTML(state.kind, state.forms[state.kind]))
}
function customize() {
  html('tabs', tabRow(tab))
  html('options', options(state.style, tab, corner))
}
function undoState() {
  triggered('undo')[0].disabled = !past.length
  triggered('redo')[0].disabled = !future.length
}
function change(fn, key = '') {
  const now = Date.now()
  if (!key || key !== mergeKey || now - lastChange > 800) {
    past.push(structuredClone(state))
    if (past.length > 60) past.shift()
  }
  future = []
  fn()
  mergeKey = key
  lastChange = now
  undoState()
}
function restore(back) {
  const from = back ? past : future,
    to = back ? future : past
  if (!from.length) return
  to.push(state)
  state = from.pop()
  mergeKey = ''
  render()
}
function setStyle(key, value) {
  const s = state.style
  if (['eye', 'pupil', 'eyeInk', 'pupilInk', 'inkMode'].includes(key)) {
    if (corner > -1 && tab === 'Eyes') {
      s.corners[corner][key] = value
      return
    }
    for (const c of s.corners) delete c[key]
  }
  s[key] = value
}
function contrast() {
  const s = state.style
  const lum = (c) => {
    const x = c
      .match(/[0-9a-f]{2}/gi)
      .map((h) => parseInt(h, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return x[0] * 0.2126 + x[1] * 0.7152 + x[2] * 0.0722
  }
  let inks = [s.fg, ...(s.gradient !== 'Solid' ? [s.end] : [])]
  s.corners.forEach((sp) => {
    let c = { ...s, ...sp }
    if (c.inkMode) inks.push(c.eyeInk, c.pupilInk)
  })
  return (lum(s.transparent ? '#ffffff' : s.bg) + 0.05) / (Math.max(...inks.map(lum)) + 0.05)
}
function status(name) {
  scan = name
  const [i, t] = {
    pending: ['LoaderCircle', 'Checking scan…'],
    ok: ['CircleCheck', 'Scan check passed'],
    warning: ['TriangleAlert', 'Low contrast · Review'],
    fail: ['TriangleAlert', 'Scan failed · Fix it'],
    wait: ['Info', 'Waiting for content'],
    unknown: ['Info', 'Test with your phone'],
  }[name]
  $('#status').dataset.scan = name
  html('status', icon(i) + t)
  $('#preview').classList.toggle('invalid', !rendered)
}
function preview() {
  clearTimeout(checkTimer)
  const stamp = ++token
  try {
    content = payload(state.kind, state.forms[state.kind])
    rendered = makeQR(content, state.style, size())
    validation = ''
  } catch (e) {
    validation = e.message
    rendered = null
  }
  triggered('download')
    .concat(triggered('copy'), triggered('zoom'), triggered('save'))
    .forEach((b) => (b.disabled = !rendered || busy))
  $('#validation').hidden = !validation
  $('#validation').textContent = validation
  $('#empty').hidden = !!rendered
  code.hidden = !rendered
  if (!rendered) {
    status('wait')
    $('#float').hidden = true
    code.removeAttribute('src')
    $('#floatimg').removeAttribute('src')
    return
  }
  code.src = dataUrl(rendered.svg)
  $('#floatimg').src = code.src
  $('#sheet').style.setProperty('--ratio', rendered.ratio)
  $('#sheet').classList.toggle('transparent', state.style.transparent)
  showMini()
  status('pending')
  checkTimer = setTimeout(async () => {
    try {
      const read = await canRead(rendered, content)
      if (stamp !== token) return
      status(!read ? 'fail' : contrast() < 3.5 ? 'warning' : 'ok')
    } catch {
      if (stamp === token) status('unknown')
    }
  }, 230)
}
function render() {
  choices()
  customize()
  undoState()
  preview()
}
function toggleTheme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  $('meta[name="theme-color"]').content = dark ? '#1c1929' : '#faf8f1'
  triggered('theme')[0].innerHTML = icon(dark ? 'Sun' : 'Moon')
  try {
    localStorage.setItem(themeKey, dark ? 'dark' : 'light')
  } catch {}
}
function openDialog(kind, title, markup) {
  activeModal = kind
  $('#title').textContent = title
  modal.dataset.content = kind
  body.innerHTML = markup
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function close() {
  if (!bulkBusy) {
    modal.close()
    activeModal = ''
  }
}
function getSaved() {
  try {
    const arr = JSON.parse(localStorage.getItem(savedKey) || '[]')
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}
function storeSaved(arr) {
  try {
    localStorage.setItem(savedKey, JSON.stringify(arr))
    return true
  } catch {
    inform('Storage is full or disabled. Download your QR instead.')
    return false
  }
}
function snapshot() {
  const s = structuredClone(state.style)
  if (s.logo !== 'Image') s.logoImg = ''
  const data = structuredClone(state.forms[state.kind] || {})
  if (state.kind === 'wifi' && data.security === 'nopass') delete data.password
  return { kind: state.kind, forms: { [state.kind]: data }, style: s }
}
function savedDialog() {
  const arr = getSaved()
  const rows = arr.map(({ name, date, item }, i) => {
    let img = ''
    try {
      img = `<img alt="" src="${dataUrl(makeQR(payload(item.kind, item.forms[item.kind]), item.style, 100).svg)}">`
    } catch {}
    return `<div class="saved-row">${btn('load', img + `<span>${xml(name)}<small>${formats[item.kind]?.[0] || 'QR'} · ${new Date(date).toLocaleDateString()}</small></span>`, 'data-index="' + i + '"')}${btn('delete', icon('Trash2'), 'aria-label="Delete ' + xml(name) + '" data-index="' + i + '"', 'plain square')}</div>`
  })
  openDialog(
    'saved',
    'My designs',
    arr.length
      ? '<p>Saved in this browser on this device.</p>' + rows.join('')
      : `<div class="placeholder">${icon('FolderOpen')}<h3>No designs yet</h3><p>Use the bookmark in Live preview to keep a QR on this device.</p>${rendered ? btn('save', icon('BookmarkPlus') + 'Save this design', '', 'puff primary') : ''}</div>`,
  )
}
function saveDialog() {
  if (!rendered) return
  openDialog(
    'save',
    'Save design',
    `<label class="field">Design name<input type="text" maxlength="50" value="${xml(formats[state.kind][0])} QR ${getSaved().length + 1}" id="design-name" autocomplete="off"></label><p>Only the current content, logo and design will be stored in this browser. Anyone using this browser profile can view them.${state.kind === 'wifi' ? ' This includes the Wi-Fi password for protected networks.' : ''}</p>${btn('commit', icon('Bookmark') + 'Save on this device', '', 'puff primary')}`,
  )
  $('#design-name').select()
}
function checkDialog() {
  if (!rendered) {
    inform(validation)
    return
  }
  const { n, version, ec } = rendered
  const text = {
    pending: 'The scan check is still running. Reopen this panel in a moment.',
    ok: 'The preview decoded correctly and matched your content.',
    fail: 'The scanner couldn’t verify this design. Try a smaller logo, bigger pixels, or simpler eyes.',
    warning: 'The preview decoded correctly but the contrast is low. Try a darker foreground.',
    unknown: 'Your browser couldn’t run the automatic check.',
  }[scan]
  openDialog(
    'check',
    'Scan check',
    `<p>${text}</p><p>Try it on a phone at its final size before printing. The check runs on the preview${state.style.transparent ? ' on a white background' : ''} and doesn’t verify the destination.</p><div class="metrics">QR version ${version} · ${n} × ${n} · Correction ${ec}<br>Minimum contrast ${contrast().toFixed(1)} to 1 · Margin ${state.style.margin} modules</div>${!['ok', 'pending'].includes(scan) ? btn('fix', 'Use high-contrast style', '', 'puff primary') : ''}`,
  )
}
function zoomDialog() {
  if (!rendered) return
  openDialog(
    'zoom',
    'Your QR code',
    `<div class="enlarged"><img src="${code.src}" alt="Enlarged QR code"></div><p>${$('#status').textContent}. Test on a phone before printing.</p>${btn('download', downlabel() + ' · ' + format(), '', 'puff primary')}`,
  )
}
async function output(copy = false, force = false) {
  if (busy || !rendered) return
  if (!force && scan === 'pending') {
    const at = token
    try {
      const passed = await canRead(rendered, content)
      if (at !== token) return
      status(!passed ? 'fail' : contrast() < 3.5 ? 'warning' : 'ok')
    } catch {
      if (at !== token) return
      status('unknown')
    }
    if (busy) return
  }
  if (!force && ['warning', 'fail'].includes(scan)) {
    openDialog(
      'warn',
      'Check before exporting',
      `<p>${scan === 'fail' ? 'The scan test failed for this design.' : 'Low contrast can make this QR difficult to read.'} Consider a higher-contrast style or test it with your phone first.</p>${btn('fix', 'Use high-contrast style', '', 'puff primary')}${btn(copy ? 'copyany' : 'saveany', (copy ? 'Copy' : 'Download') + ' anyway', '', 'plain secondary')}`,
    )
    return
  }
  const fmt = copy ? 'PNG' : format(),
    w = size(),
    qr = rendered
  busy = true
  const buttons = triggered('download').concat(triggered('copy'))
  buttons.forEach((b) => (b.disabled = true))
  try {
    if (copy) {
      if (!navigator.clipboard?.write || !globalThis.ClipboardItem)
        throw Error('Clipboard access unavailable. Download a PNG instead.')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': exportQR(qr, 'PNG', w) })])
      inform('QR copied as PNG')
    } else {
      download(await exportQR(qr, fmt, w), 'qr-pop.' + fmt.toLowerCase())
      inform(fmt + ' download started')
    }
  } catch (e) {
    inform(e.name === 'NotAllowedError' ? 'Clipboard blocked. Try downloading instead.' : e.message)
  } finally {
    busy = false
    buttons.forEach((b) => (b.disabled = !rendered))
  }
}
async function upload(file) {
  if (!file) return
  try {
    const image = await rasterizeLogo(file)
    change(() => Object.assign(state.style, { logo: 'Image', logoImg: image }))
    tab = 'Logo'
    customize()
    preview()
  } catch (e) {
    inform(e.message)
  }
}
const bulkDialog = () =>
  openDialog(
    'bulk',
    'Bulk create',
    `<p>Paste one link or text per line, up to 100. Each line is encoded as written using the current design. Include https:// for web links.</p><label class="field">Links or text<textarea id="bulk-text" rows="6" placeholder="https://example.com/one&#10;https://example.com/two"></textarea></label><p>${format()} · ${Math.min(size(), 1024)} px · ZIP file. A note lists any codes that fail the scan check.</p>${btn('bulkgo', icon('FileArchive') + 'Create ZIP', '', 'puff primary')}`,
  )
async function startBulk() {
  if (bulkBusy) return
  const lines = $('#bulk-text')
    .value.split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean)
  if (!lines.length || lines.length > 100) {
    inform('Add between 1 and 100 non-empty lines.')
    return
  }
  bulkBusy = true
  let b = triggered('bulkgo')[0]
  modal.querySelector('[data-do="close"]').disabled = true
  b.disabled = true
  $('#bulk-text').disabled = true
  try {
    const { blob, bad } = await batch(lines, state.style, format(), Math.min(size(), 1024), (n) => {
      b.textContent = `Creating ${n} / ${lines.length}`
    })
    download(blob, 'qr-pop-batch.zip')
    bulkBusy = false
    close()
    inform(
      `${lines.length} codes in ZIP · ${bad.length ? bad.length + ' need a scan check' : 'All scan checks passed'}`,
    )
  } catch (e) {
    inform(e.message)
  } finally {
    bulkBusy = false
    modal.querySelector('[data-do="close"]').disabled = false
    b.disabled = false
    b.textContent = 'Create ZIP'
    $('#bulk-text').disabled = false
  }
}
function showHelp() {
  openDialog(
    'help',
    'How it works',
    `<div class="help"><h3>${icon('Link2')} Add your content</h3><p>Choose a content type, then fill in its details. Try More for UPI, WhatsApp, events and other options.</p><h3>${icon('Paintbrush')} Make it yours</h3><p>Try a preset or roll the dice. Change pixels, edit each eye, add a logo, or put a caption on a frame.</p><h3>${icon('ScanLine')} Check and export</h3><p>The scanner tests your preview against your input. Try the finished code on a phone before printing. Choose SVG for scaling, PNG for sharing or PDF for print.</p><h3>${icon('ShieldCheck')} Your data stays here</h3><p>These static codes contain your data directly. Anyone who scans one can read it. Changing your design won’t update an already shared code. Saved designs live in this browser only.</p></div>`,
  )
}
function surprise() {
  change(() => {
    const s = state.style
    const theme = rand(presets.map((_, i) => i).filter((i) => presets[i][1] !== s.fg))
    Object.assign(s, preset(theme), {
      pixel: rand(pixels.filter((p) => p !== s.pixel)),
      eye: rand(eyes),
      pupil: rand(pupils.slice(0, 6)),
    })
  })
  $('.buddy').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], {
    duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 460,
    easing: 'ease-out',
  })
  customize()
  preview()
}
function updateField(key, value) {
  change(
    () => {
      ;(state.forms[state.kind] ??= {})[key] = value
    },
    'field' + state.kind + key,
  )
  if (key === 'security') choices()
  preview()
}
async function handleAction(b) {
  let { do: action, key, value, index } = b.dataset
  const i = +index
  switch (action) {
    case 'theme':
      return toggleTheme(!document.documentElement.classList.contains('dark'))
    case 'help':
      return showHelp()
    case 'more':
      return openDialog(
        'types',
        'Content type',
        '<div class="moretypes">' +
          Object.keys(formats)
            .map((k) => typeButton(k, state.kind))
            .join('') +
          '</div>',
      )
    case 'close':
      return close()
    case 'type': {
      close()
      if (value !== state.kind)
        change(() => {
          state.kind = value
        })
      choices()
      preview()
      return
    }
    case 'tab':
      tab = value
      corner = -1
      customize()
      break
    case 'surprise':
      return surprise()
    case 'reset':
      change(() => {
        state.style = initialStyle()
      })
      corner = -1
      tab = 'Presets'
      customize()
      preview()
      inform('Design reset · Content kept')
      return
    case 'undo':
      return restore(true)
    case 'redo':
      return restore(false)
    case 'preset':
      change(() => Object.assign(state.style, preset(i)))
      customize()
      preview()
      break
    case 'corner':
      corner = +value
      customize()
      break
    case 'palette':
      change(() => setPalette(state.style, i))
      customize()
      preview()
      break
    case 'change':
      change(() => setStyle(key, value))
      if (activeModal === 'settings') body.innerHTML = settings(state.style)
      customize()
      preview()
      break
    case 'settings':
      return openDialog('settings', 'QR settings', settings(state.style))
    case 'zoom':
      return zoomDialog()
    case 'upload':
      return $('#logo-file').click()
    case 'bulk':
      return bulkDialog()
    case 'bulkgo':
      return startBulk()
    case 'reveal': {
      const p = $('[data-field="password"]')
      p.type = p.type === 'password' ? 'text' : 'password'
      b.innerHTML = icon(p.type === 'text' ? 'EyeOff' : 'Eye')
      b.setAttribute('aria-label', p.type === 'text' ? 'Hide password' : 'Show password')
      return
    }
    case 'paste':
      try {
        const text = await navigator.clipboard.readText()
        if (!text) throw Error()
        if (state.kind === 'url') {
          updateField('url', text.trim())
          choices()
        }
      } catch {
        inform('Tap the field and paste with your keyboard.')
        $('[data-field="url"]')?.focus()
      }
      return
    case 'copy':
      return output(true)
    case 'download':
      return output()
    case 'copyany':
    case 'saveany':
      close()
      return output(action === 'copyany', true)
    case 'check':
      return checkDialog()
    case 'fix':
      change(() => {
        state.style = { ...initialStyle(), ...preset(1) }
      })
      tab = 'Presets'
      close()
      customize()
      preview()
      inform('Classic style applied · Undo to restore artwork')
      return
    case 'saved':
      return savedDialog()
    case 'save':
      return saveDialog()
    case 'commit': {
      const name = $('#design-name').value.trim()
      if (!name) return inform('Give your design a name.')
      let list = getSaved()
      list.unshift({ name, date: Date.now(), item: snapshot() })
      if (storeSaved(list)) {
        close()
        inform('Saved to My designs')
      }
      return
    }
    case 'load': {
      const entry = getSaved()[i]
      if (!entry) return savedDialog()
      change(() => {
        state = entry.item
      })
      tab = 'Presets'
      corner = -1
      close()
      render()
      return
    }
    case 'delete': {
      const entry = getSaved()[i]
      if (!entry) return savedDialog()
      return openDialog(
        'delete',
        'Delete design?',
        `<p>Remove “${xml(entry.name)}” from this device?</p>${btn('remove', 'Delete design', 'data-index="' + entry.date + '"', 'puff primary')}${btn('saved', 'Cancel', '', 'plain secondary')}`,
      )
    }
    case 'remove':
      if (storeSaved(getSaved().filter((e) => e.date !== i))) savedDialog()
      return
  }
  if (!b.isConnected) {
    const match = triggered(action).find(
      (el) => el.dataset.key === key && el.dataset.value === value && el.dataset.index === index,
    )
    match?.focus({ preventScroll: true })
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-do]')
  if (b && !b.disabled) handleAction(b).catch((err) => inform(err.message))
})
document.addEventListener('input', (e) => {
  const t = e.target,
    { field, prop, hex, unit } = t.dataset
  if (field) return updateField(field, t.type === 'checkbox' ? t.checked : t.value)
  if (prop) {
    const v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value
    change(() => setStyle(prop, v), 'style' + prop)
    if (t.type === 'checkbox') customize()
    if (t.type === 'color') $('[data-hex="' + prop + '"]').value = v.toUpperCase()
    if (t.type === 'range') $$('[data-out="' + prop + '"]').forEach((o) => (o.value = v + (unit || '')))
    preview()
  } else if (hex) {
    const v = t.value.trim().replace(/^#/, '')
    if (!/^[0-9a-f]{6}$/i.test(v)) return
    change(() => setStyle(hex, '#' + v), 'style' + hex)
    $('[data-prop="' + hex + '"]').value = '#' + v
    preview()
  }
})
document.addEventListener('change', (e) => {
  const t = e.target
  if (t.id === 'logo-file') {
    upload(t.files[0])
    t.value = ''
  }
  if (t.id === 'width') preview()
  if (t.dataset.hex) {
    const prop = $('[data-prop="' + t.dataset.hex + '"]')
    const v = t.value.trim().replace(/^#/, '')
    if (/^[0-9a-f]{3}$/i.test(v)) {
      prop.value = '#' + [...v].map((c) => c + c).join('')
      prop.dispatchEvent(new Event('input', { bubbles: true }))
    }
    t.value = prop.value.toUpperCase()
  }
  if (t.dataset.prop === 'margin' && inModal()) customize()
})
document.addEventListener('dragover', (e) => {
  if (e.target.closest('#drop')) {
    e.preventDefault()
    $('#drop').classList.add('drag')
  }
})
document.addEventListener('dragleave', (e) => {
  if (e.target.closest('#drop')) $('#drop')?.classList.remove('drag')
})
document.addEventListener('drop', (e) => {
  if (e.target.closest('#drop')) {
    e.preventDefault()
    $('#drop').classList.remove('drag')
    upload(e.dataTransfer.files?.[0])
  }
})
document.addEventListener('keydown', (e) => {
  if (inModal()) {
    if (e.key === 'Enter' && e.target.id === 'design-name') triggered('commit')[0].click()
    return
  }
  if (e.target.matches('input,select,textarea') || !(e.metaKey || e.ctrlKey)) return
  if (['z', 'y'].includes(e.key.toLowerCase())) {
    e.preventDefault()
    restore(e.key.toLowerCase() === 'z' && !e.shiftKey)
  }
})
modal.addEventListener('cancel', (e) => {
  if (bulkBusy) e.preventDefault()
})
modal.addEventListener('close', () => {
  activeModal = ''
  if ($('#toast').parentNode === modal) document.body.append($('#toast'))
})
modal.addEventListener('click', (e) => {
  const r = modal.getBoundingClientRect()
  if (
    e.target === modal &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    close()
})
function showMini() {
  const rect = $('#preview').getBoundingClientRect()
  $('#float').hidden = !(rendered && innerWidth <= 800 && rect.bottom < 60)
}
window.addEventListener('scroll', showMini, { passive: true })
window.addEventListener('resize', showMini)
$$('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)))
try {
  if (localStorage.getItem(themeKey) === 'dark') toggleTheme(true)
} catch {}
render()
