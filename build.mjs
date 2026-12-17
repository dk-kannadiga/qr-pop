import { build, transform } from 'esbuild'
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
const read = (file) => readFile(file, 'utf8')
const brand = (await read('src/brand.svg')).trim()
const fonts = { 'DM Sans': 'dm-sans', Unbounded: 'unbounded', Bricolage: 'bricolage-grotesque' }
const sheet = await Promise.all(
  Object.entries(fonts).map(async ([family, folder]) => {
    const font = await readFile(
      `node_modules/@fontsource-variable/${folder}/files/${folder}-latin-wght-normal.woff2`,
    )
    return `@font-face{font-family:"${family}";src:url("data:font/woff2;base64,${font.toString('base64')}") format("woff2");font-style:normal;font-weight:100 900;font-display:swap}`
  }),
)
const css = await transform(await read('src/style.css'), {
  loader: 'css',
  minify: true,
  target: 'es2021',
})
const js = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2021',
  write: false,
  legalComments: 'inline',
})
const licenses = await Promise.all(
  [
    'jsqr',
    'qrcode',
    'dijkstrajs',
    'fflate',
    'lucide',
    ...Object.values(fonts).map((f) => '@fontsource-variable/' + f),
  ].map(async (name) => {
    const dir = 'node_modules/' + name
    const filename = (await readdir(dir)).find((v) => /^license/i.test(v))
    return name + '\n' + (await read(dir + '/' + filename))
  }),
)
const html = (await read('src/index.html'))
  .replace('{{brand}}', () => brand)
  .replace('{{favicon}}', () => encodeURIComponent(brand))
  .replace('/*STYLE*/', () => sheet.join('') + css.code)
  .replace('/*APP*/', () => js.outputFiles[0].text)
  .replace(
    '</body>',
    () =>
      '<template id="third-party-notices">' +
      licenses.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template>\n</body>',
  )
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
console.log('Built dist/index.html (' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KB)')

// In a GitHub or standalone checkout, refresh the Pages entry point too.
import { existsSync } from 'node:fs'
if (!existsSync('.openai/hosting.json')) await writeFile('index.html', html)
