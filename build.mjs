import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'

const read = (file) => readFile(file, 'utf-8')
const fonts = []
const licenses = [await read('node_modules/three/LICENSE')]
for (const font of ['onest', 'cormorant-garamond', 'lora']) {
  const fontDir = 'node_modules/@fontsource-variable/' + font + '/'
  licenses.push(await read(fontDir + 'LICENSE'))
  for (const subset of ['cyrillic', 'latin']) {
    const data = await readFile(fontDir + 'files/' + font + '-' + subset + '-wght-normal.woff2')
    const src =
      (await read(fontDir + 'index.css'))
        .split('/* ' + font + '-' + subset + '-wght-normal */')[1]
        .split('}')[0] + '}'
    fonts.push(src.replace(/url\(.*?\)/, 'url(data:font/woff2;base64,' + data.toString('base64') + ')'))
  }
}
const result = await build({
  loader: { '.webp': 'dataurl', '.webm': 'dataurl', '.mp3': 'dataurl' },
  entryPoints: [process.argv.includes('--bake') ? 'test/studio.mjs' : 'src/main.mjs'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  write: false,
  legalComments: 'inline',
  charset: 'utf8',
})
const code = result.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')
const html = (await read('src/page.html'))
  .replace('/*STYLES*/', fonts.join('\n') + (await read('src/style.css')))
  .replace('/*SCRIPT*/', () => code)
  .replace('<!--LICENSES-->', '<!--\n' + licenses.join('\n').replaceAll('--', '—') + '\n-->')
await mkdir('dist', { recursive: true })
await writeFile(process.argv.includes('--bake') ? 'dist/studio.html' : 'dist/enigma.html', html)
console.log('Готово dist/enigma.html · ' + Math.round(Buffer.byteLength(html) / 1024) + ' КиБ')
