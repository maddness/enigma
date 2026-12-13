import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const full = process.argv.includes('--gpu')
const software = process.argv.includes('--software')
const out = 'test-output/poster-' + (full ? '3d' : software ? 'hybrid' : 'flat')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.argv[2],
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
    ...(!full && !software ? ['--disable-webgl'] : []),
  ],
})
const page = await browser.newPage({ reducedMotion: 'reduce' })
page.setDefaultTimeout(25000)
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 100))
})
page.on('request', (req) => {
  if (/^https?:/.test(req.url())) errors.push(new URL(req.url()).origin)
})
const $$ = (s) => page.locator(s)
const snap = async (n) => page.screenshot({ path: out + '/' + n + '.png' })
const coords = async () =>
  await page.evaluate(() => {
    const b = document.getElementById('filmPrint').getBoundingClientRect()
    const x = b.x + b.width * 0.5,
      y = b.y + b.height * 0.5
    const controls = [
      ...document.querySelectorAll(
        '.levels button,#viewTools button,#header button,#openCase,#explanation,#controls .console,#points button',
      ),
    ]
      .map((e) => [e, e.getBoundingClientRect()])
      .filter(
        ([e, r]) =>
          r.width > 0 &&
          Math.min(r.right, b.right) - Math.max(r.left, b.left) > 7 &&
          Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 7,
      )
      .map(([e, r]) => e.innerText || e.id)
    return {
      x,
      y,
      width: b.width,
      height: b.height,
      visible: b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1,
      matches: document.elementFromPoint(x, y)?.id,
      controls,
    }
  })
await page.addInitScript((full) => {
  window.originalPlay = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () {
    if (this.tagName === 'AUDIO') window.guideAudio = this
    return window.originalPlay.apply(this, arguments)
  }
  if (full) {
    const ext = WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name === 'WEBGL_debug_renderer_info' ? null : ext.apply(this, arguments)
    }
  }
}, full)
try {
  await page.goto(pathToFileURL('dist/enigma.html').href)
  await page.waitForSelector('body[data-ready=true]', { state: 'attached' })
  await page.waitForTimeout(330)
  const issues = []
  const sizes = full
    ? [
        [1400, 900],
        [390, 844],
      ]
    : software
      ? [
          [1280, 800],
          [390, 844],
          [844, 390],
        ]
      : [
          [1600, 900],
          [1280, 800],
          [1366, 768],
          [1024, 768],
          [900, 900],
          [768, 1024],
          [430, 932],
          [390, 844],
          [375, 667],
          [320, 640],
          [844, 390],
          [667, 375],
          [568, 320],
        ]
  for (const [width, height] of sizes) {
    const size = width + 'x' + height
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(260)
    for (const level of [0, -1, 1]) {
      await $$('button[data-level="' + level + '"]').click()
      await page.waitForTimeout(110)
      const p = await coords()
      const label = size + '-' + (level + 1)
      if (!p.visible || p.matches !== 'model' || p.controls.length || p.width < 30) {
        issues.push([label, p])
        await snap('layout-' + label)
      }
      if (level === 0 || full) await snap('desk-' + label)
      if (p.matches !== 'model') continue
      await page.mouse.click(p.x, p.y)
      await page.waitForTimeout(165)
      const open = await page.evaluate(
        () => document.querySelector('#modal.filmCard[open] img')?.naturalWidth,
      )
      if (open !== 512) {
        issues.push([label, 'not opened', open])
        await snap('hit-' + label)
      } else {
        const fit = await page.evaluate(() => {
          const img = document.querySelector('.printPreview img').getBoundingClientRect()
          const dialog = document.getElementById('modal')
          return [
            img.width,
            img.height,
            img.top >= 0 && img.bottom <= innerHeight,
            dialog.scrollHeight - dialog.clientHeight,
          ]
        })
        if (!fit[2] || fit[3] > 2) issues.push([label, 'popup', fit])
        if (level === 0) await snap('popup-' + label)
      }
      await page.keyboard.press('Escape')
    }
    console.log('Checked', size)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await $$('button[data-level="2"]').click()
  await page.waitForTimeout(200)
  assert.equal(await $$('#filmPrint').isVisible(), false)
  await $$('#help').click()
  await $$('[data-choice="film"]').click()
  assert.equal(await $$('.printPreview img').isVisible(), true)
  await $$('#closeDialog').click()
  await $$('button[data-level="0"]').click()
  console.log('Initial layout review', JSON.stringify(issues))
  await page.locator('#filmPrint').waitFor({ state: 'visible' })
  await page.locator('#filmPrint').focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('#modal.filmCard[open] img')
  assert.equal(await $$('.printPreview img').isVisible(), true)
  await page.keyboard.press('Escape')
  if (!full) {
    await $$('#tour').click()
    await page.waitForFunction(() => window.guideAudio?.currentTime > 0.25)
    await $$('#next').click()
    await page.waitForFunction(() => document.querySelector('#tourStep').textContent === '2 / 7')
    await page.waitForTimeout(380)
    const pos = await coords()
    await page.mouse.click(pos.x, pos.y)
    await page.waitForSelector('#modal.filmCard[open]')
    const when = await page.evaluate(() => [window.guideAudio.paused, window.guideAudio.currentTime])
    assert.ok(when[0])
    await page.waitForTimeout(355)
    assert.ok(Math.abs((await page.evaluate(() => window.guideAudio.currentTime)) - when[1]) < 0.09)
    await $$('#closeDialog').click()
    await page.waitForFunction(
      (t) => !window.guideAudio.paused && window.guideAudio.currentTime > t + 0.1,
      when[1],
    )
  }
  console.log('Errors', errors, JSON.stringify(issues))
  assert.equal(issues.length, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
