import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { writeFile, mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ executablePath: process.argv[2], args: ['--disable-webgl'] })
const page = await browser.newPage({
  viewport: { width: 980, height: 642 },
  reducedMotion: 'no-preference',
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.addInitScript(() => {
  window.media = []
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () {
    if (!window.media.includes(this)) window.media.push(this)
    return play.apply(this, arguments)
  }
})
try {
  await page.goto(pathToFileURL('dist/enigma.html').href)
  await page.waitForSelector('body[data-ready=true]', { state: 'attached' })
  const result = await page.evaluate(async () => {
    const $ = (sel) => document.querySelector(sel)
    const click = (sel) => $(sel).click()
    const playing = () => $('#exhibit').dataset.playing === 'true'
    const until = async (check, time = 18000) => {
      const start = performance.now()
      while (!check()) {
        if (performance.now() - start > time) throw Error('Timed out waiting for ' + check.toString())
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      return Math.round(performance.now() - start)
    }
    const pick = (rate) => {
      click('#rate')
      click('[data-rate="' + rate + '"]')
    }
    const initial = $('#rate span').innerText
    const video = window.media.find((m) => m.tagName === 'VIDEO')
    const openingRate = video?.playbackRate
    const opening = await until(playing)
    const keyFast = await until(() => !playing())
    pick(0.5)
    click('#next')
    const keySlow = await until(() => !playing())
    click('[data-level="3"]')
    const camera = await until(playing)
    const pulseSlow = await until(() => !playing())
    await until(() => !!$('#leaders animateMotion'))
    const idleSlow = $('#leaders animateMotion').getAttribute('dur')
    pick(1)
    click('#next')
    const pulseFast = await until(() => !playing())
    await until(() => !!$('#leaders animateMotion'))
    const idleFast = $('#leaders animateMotion').getAttribute('dur')
    pick(0.5)
    click('#tour')
    const live = () => window.media.find((m) => m.tagName === 'AUDIO' && !m.paused)
    await until(() => live()?.currentTime > 0.7)
    const slowNarration = live().duration
    pick(1)
    await until(() => live()?.currentTime > 0.35 && live()?.duration < 100)
    const fastNarration = live().duration
    click('#play')
    pick(0.5)
    const remainsPaused = !live()
    click('#play')
    await until(() => live()?.currentTime > 0.85)
    click('#next')
    await until(() => $('#tourStep').textContent === '2 / 7')
    click('#tour')
    return {
      initial,
      openingRate,
      opening,
      keySlow,
      keyFast,
      camera,
      pulseSlow,
      pulseFast,
      idleSlow,
      idleFast,
      slowNarration,
      fastNarration,
      remainsPaused,
      restored: $('#rate span').innerText,
    }
  })
  console.log(result)
  assert.equal(result.initial, '1×')
  assert.equal(result.restored, '0,5×')
  assert.equal(result.openingRate, 1)
  assert.ok(result.opening > 1550 && result.opening < 2800)
  assert.ok(result.camera > 3950 && result.camera < 5600)
  assert.equal(result.idleSlow, '7.6s')
  assert.equal(result.idleFast, '3.8s')
  assert.equal(result.remainsPaused, true)
  assert.ok(result.slowNarration > 166 && result.slowNarration < 169)
  assert.ok(result.fastNarration > 90 && result.fastNarration < 93)
  for (const [slower, faster] of [
    [result.keySlow, result.keyFast],
    [result.pulseSlow, result.pulseFast],
  ]) {
    assert.ok(Math.abs(slower / faster - 2) < 0.15)
  }
  assert.deepEqual(errors, [])
  const data = [
    {
      name: 'Одна клавиша',
      before: result.keyFast,
      after: result.keySlow,
      unit: 'мс',
      better: 'higher',
    },
    {
      name: 'Путь сигнала',
      before: result.pulseFast,
      after: result.pulseSlow,
      unit: 'мс',
      better: 'higher',
    },
  ]
  await mkdir('test-output', { recursive: true })
  await writeFile('test-output/speed.json', JSON.stringify(data))
  console.log('✓ Старт на 1×, замедление до 0,5×, пауза и смена скорости.')
} finally {
  await browser.close()
}
