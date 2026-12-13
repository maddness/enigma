import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir, writeFile } from 'node:fs/promises'
import { ease, smooth } from '../src/math.mjs'
const bin = process.argv[2]
const out = process.argv[3] || 'textures'
const movie = process.argv.includes('--movie')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: bin,
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
const page = await browser.newPage({
  viewport: movie ? { width: 1560, height: 854 } : { width: 2016, height: 1120 },
})
page.on('pageerror', console.error)
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 200))
})
await page.goto(pathToFileURL('dist/studio.html').href)
await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 30000 })
async function bake(depth, file, options = {}) {
  const uri = await page.evaluate(([d, o]) => window.capture(d, o), [depth, options])
  const data = Buffer.from(uri.split(',')[1], 'base64')
  await writeFile(out + '/' + file + '.webp', data)
  console.log(file, data.length)
}
if (movie) {
  for (let i = 0; i < 60; i++) {
    const t = i / 59
    const depth = -1 + ease(t)
    await bake(depth, 'frame' + String(i).padStart(3, '0'), {
      delivery: 1 - smooth(0.06, 0.68, t),
      quality: 0.96,
    })
  }
} else {
  for (let i = -1; i <= 3; i++) await bake(i, 'level' + (i + 1), { delivery: 0 })
  for (const i of [0, 1, 3]) await bake(i, 'bare' + (i + 1), { plugged: false, delivery: 0 })
}
await browser.close()
