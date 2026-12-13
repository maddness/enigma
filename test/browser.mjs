import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { encode, cords } from '../src/cipher.mjs'
import { words } from '../src/words.mjs'

const args = process.argv.slice(2)
const browserPath = args.find((x) => x.startsWith('--chromium='))?.slice(11)
const noGL = args.includes('--no-gl')
const gpu = args.includes('--gpu')
const guide = args.includes('--guide')
const artifacts = path.resolve('test-output', noGL ? 'no-gl' : gpu ? 'gpu' : guide ? 'guide' : 'browser')
await mkdir(artifacts, { recursive: true })
const url = args.includes('--server')
  ? 'http://127.0.0.1:41837/'
  : pathToFileURL(path.resolve('dist/enigma.html')).href
const browser = await chromium.launch({
  executablePath: browserPath,
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', ...(noGL ? ['--disable-webgl'] : [])],
})
const page = await browser.newPage({
  viewport: { width: 1366, height: 840 },
  reducedMotion: guide ? 'no-preference' : 'reduce',
})
const failures = [],
  requests = [],
  checks = []
const title = (name) => {
  console.log('✓', name)
  checks.push({ name, status: 'passed' })
}
const shot = async (n) => page.screenshot({ path: path.join(artifacts, n + '.png') })
const click = (selector) => page.locator(selector).click()
const text = (selector) => page.locator(selector).textContent()
const settled = () =>
  page.waitForFunction(
    () =>
      document.querySelector('#exhibit').dataset.playing === 'false' &&
      !document.querySelector('.waiting'),
    null,
    { timeout: 35000 },
  )
const info = () =>
  page.evaluate(() => ({
    letters: document.getElementById('letters').textContent,
    output: document.getElementById('encoded').textContent,
    current: document.querySelector('#letters [aria-current=true]').textContent,
    index: +document.querySelector('#letters [aria-current=true]').dataset.index,
    mode: document.querySelector('button[data-mode][aria-pressed=true]').dataset.mode,
    pause: document.querySelector('#play').getAttribute('aria-label'),
    level: +document.querySelector('button[aria-current=step]').dataset.level,
    hint: document.getElementById('hint').textContent,
    caption: document.getElementById('tourStep').textContent,
    overlay: document.getElementById('model').className,
  }))
page.on('pageerror', (e) => failures.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') failures.push(m.text().slice(0, 200))
})
page.on('request', (req) => {
  if (req.url() !== url && /^https?:/.test(req.url())) requests.push(new URL(req.url()).origin)
})
// Record that embedded sound actually plays. GPU mode also takes the unbaked path on CI.
await page.addInitScript((gpu) => {
  const original = HTMLMediaElement.prototype.play
  window.startedAudio = []
  HTMLMediaElement.prototype.play = function () {
    if (this.tagName === 'AUDIO' && !window.startedAudio.includes(this)) window.startedAudio.push(this)
    return original.apply(this, arguments)
  }
  if (gpu) {
    const extension = WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      if (name === 'WEBGL_debug_renderer_info') return null
      return extension.apply(this, arguments)
    }
  }
}, gpu)
try {
  const time = Date.now()
  await page.goto(url)
  await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 30000 })
  console.log('ready', Date.now() - time, 'ms')
  assert.equal(await text('#rate span'), '1×')
  if (guide) {
    await page.waitForTimeout(4150)
    await settled()
    await shot('home')
    await click('#tour')
    await page.waitForFunction(() => window.startedAudio[0]?.currentTime > 0.58)
    assert.equal((await info()).letters, 'МАМА')
    const duration = await page.evaluate(() => window.startedAudio[0].duration)
    assert.ok(duration > 90 && duration < 93)
    assert.match((await info()).hint, /шифровальная машина/)
    assert.equal(await page.evaluate(() => window.startedAudio[0].playbackRate), 1)
    assert.equal(await text('#rate span'), '1×')
    console.log('duration', duration)
    await click('#play')
    const held = await page.evaluate(() => window.startedAudio[0].currentTime)
    await page.waitForTimeout(415)
    assert.ok(Math.abs((await page.evaluate(() => window.startedAudio[0].currentTime)) - held) < 0.08)
    await click('#play')
    title('Озвучка, остановка и продолжение')
    const views = [-1, 0, 1, 2, 3, 0, 0]
    let i = 0
    for (const t of [1.03, 23.4, 30, 41, 50.49, 64.05, 73.05]) {
      if (i === 1) {
        await page.waitForFunction(() => window.startedAudio[0].currentTime >= 8.17)
        const intro = await info()
        assert.equal(intro.mode, 'enc')
        assert.match(intro.hint, /режиме шифрования/)
        assert.ok(await page.locator('#exhibit.explain-mode').count())
        await shot('intro-enc')
      }
      await page.waitForFunction((t) => window.startedAudio[0].currentTime >= t, t, {
        timeout: 44500,
      })
      const r = await info()
      console.log(t, r.caption, r.letters, r.output, r.level, r.hint)
      assert.equal(r.level, views[i])
      assert.equal(r.caption, i + 1 + ' / 7')
      if (i === 1) assert.equal(r.output[0], 'Ф')
      if (i === 2) assert.equal(await page.locator('#leaders circle[stroke="#ffe0a6"]').count(), 2)
      if (i === 5) assert.equal(r.output[2], 'Ц')
      if (i === 6) {
        assert.equal(r.letters, 'ФШЦВ')
        assert.equal(r.mode, 'dec')
        assert.match(r.hint, /режим расшифровки/)
        assert.ok(await page.locator('#exhibit.explain-mode').count())
      }
      await shot('chapter-' + (i + 1))
      i++
    }
    await page.waitForFunction(() => window.startedAudio[0].ended, null, { timeout: 49000 })
    await settled()
    assert.equal((await info()).output, 'МАМА')
    await shot('ending')
    await click('#tour')
    assert.equal((await info()).letters, 'ПРИВЕТ')
    title('Все семь сцен, обратное преобразование и восстановление прежнего слова')
  } else {
    await settled()
    const base = await info()
    assert.equal(base.letters, 'ПРИВЕТ')
    assert.equal(base.output, 'ЮДЁАУБ')
    if (gpu) assert.ok(!base.overlay.includes('cached'))
    if (noGL) assert.ok(await page.locator('.still-views').count())
    title('ПРИВЕТ → ЮДЁАУБ и загрузка автономной страницы')
    await shot('home')
    for (let i = -1; i <= 3; i++) {
      await click('button[data-level="' + i + '"]')
      await page.waitForTimeout(360)
      assert.equal((await info()).level, i)
      if (i === 3) {
        const path = await page.locator('.contact').allTextContents()
        assert.equal(path.join(''), 'ППГТЁДЛЫЮЮ')
      }
      await shot('level-' + (i + 1))
    }
    title('Пять уровней, видимость контактов и путь П → Ю')
    if (!gpu) {
      await click('button[data-level="0"]')
      await click('#rate')
      await click('[data-rate="4"]')
      await click('#play')
      await page.waitForTimeout(205)
      await click('#play')
      assert.equal((await info()).pause, 'Продолжить')
      await click('#play')
      await settled()
      assert.equal((await info()).output, 'ЮДЁАУБ')
      assert.equal((await info()).index, 5)
      await click('[data-mode=dec]')
      await settled()
      assert.equal((await info()).output, 'ПРИВЕТ')
      assert.equal((await info()).letters, 'ЮДЁАУБ')
      title('Пауза, скорость, конец слова и возврат ПРИВЕТ')
      await click('[data-mode=enc]')
      await settled()
      await click('#edit')
      assert.deepEqual(await page.locator('[data-word]').allTextContents(), words)
      await shot('vocabulary')
      for (const example of words) {
        await click('[data-word="' + example + '"]')
        assert.equal(await page.inputValue('#message'), example)
        assert.equal(await page.locator('#confirm').isEnabled(), true)
      }
      title('Выбор всех 30 слов, в том числе ЁЖИК и МЕДВЕДЬ')
      await page.evaluate(() => {
        const seen = new Set()
        for (let i = 0; i < 30; i++) {
          document.querySelector('#chooseRandom').click()
          seen.add(document.getElementById('message').value)
        }
        if (seen.size !== 30) throw Error('Повтор случайного слова')
      })
      title('Случайный выбор всех слов без повторов')
      await page.locator('#message').fill('Привет, Ёж!')
      assert.match(await text('#transcribed'), /ПРИВЕТ·ЁЖ/)
      await shot('word')
      await page.locator('#message').fill('Привет')
      await click('#confirm')
      await settled()
      assert.equal((await info()).letters, 'ПРИВЕТ')
      const secret = encode('ПРИВЕТ', 'ААА', cords)
      assert.equal((await info()).output, secret)
      await click('[data-mode=dec]')
      await settled()
      assert.equal((await info()).output, 'ПРИВЕТ')
      title('Кириллица и сохранение Ё без транслитерации')
      await click('#settings')
      await click('[data-dial="0"][data-jump="1"]')
      await click('[data-dial="2"][data-jump="-1"]')
      await click('#plugs')
      await shot('settings')
      await click('[data-choice=save]')
      await settled()
      assert.equal((await info()).output, encode(secret, 'БА·', []))
      await click('#settings')
      await click('[data-choice=reset]')
      await click('[data-choice=save]')
      await settled()
      assert.equal((await info()).output, 'ПРИВЕТ')
      title('Положение колёс, снятие проводов и возврат настроек')
      await click('[data-mode=enc]')
      await settled()
      await page.keyboard.type('fffff', { delay: 50 })
      await settled()
      assert.equal((await info()).output, 'ЪШЛВЩ')
      await page.keyboard.press('Backspace')
      await settled()
      assert.equal((await info()).output, 'ЪШЛВ')
      await click('#letters [data-index="1"]')
      await settled()
      assert.equal((await info()).index, 1)
      await click('#next')
      await settled()
      assert.equal((await info()).index, 2)
      title('Физическая клавиатура и пошаговый режим')
      await click('#edit')
      await page.locator('#message').fill('Х'.repeat(81))
      assert.equal(await page.locator('#confirm').isDisabled(), true)
      await page.locator('#message').fill('ПРИВЕТ')
      await click('#confirm')
      await settled()
      await click('#letters [data-index="0"]')
      await settled()
      const pos = await page.evaluate(() => [
        Number.parseFloat(document.querySelector('#keyAura').style.left),
        Number.parseFloat(document.querySelector('#keyAura').style.top),
      ])
      await page.mouse.click(...pos)
      await settled()
      assert.equal((await info()).letters, 'П')
      assert.equal((await info()).output, 'Ю')
      title('Выбор клавиши прямо на модели и ограничение длины')
      await click('#help')
      await shot('help')
      await page.keyboard.press('Escape')
      await click('#explanation')
      await shot('hint')
      await click('#closeDialog')
      await click('#zoomIn')
      await click('#zoomOut')
      await click('#resetView')
      if (!noGL) {
        await page.mouse.move(655, 422)
        await page.mouse.down()
        await page.mouse.move(754, 443, { steps: 5 })
        await page.mouse.up()
        await page.waitForTimeout(280)
        assert.ok(!(await info()).overlay.includes('cached'))
        await shot('orbit')
        await click('#resetView')
      }
      title('Подсказки, масштаб и управление ракурсом')
      await click('#tour')
      await page.waitForFunction(() => window.startedAudio[0]?.currentTime > 0.05)
      await click('#next')
      await page.waitForFunction(() => document.querySelector('#tourStep').textContent === '2 / 7')
      await click('#tour')
      assert.equal((await info()).letters, 'П')
      title('Прерывание экскурсии сохраняет введённый текст')
      await click('#random')
      const nextWord = (await info()).letters
      assert.ok(words.includes(nextWord))
      await click('#edit')
      await page.locator('#message').fill('Съешь ещё')
      await click('#confirm')
      await settled()
      await click('[data-mode=dec]')
      await settled()
      assert.equal((await info()).output, 'СЪЕШЬ·ЕЩЁ')
      title('Кубик и фраза с пробелом, Ё и обоими знаками')
    }
  }
  assert.deepEqual(requests, [])
  assert.deepEqual(failures, [])
  title('Нет сетевых запросов и ошибок JavaScript')
} catch (err) {
  console.error('Ошибка проверки', err.message, failures)
  checks.push({ name: 'Браузер', status: 'failed', message: err.message })
  await shot('failure')
  process.exitCode = 1
} finally {
  await writeFile(path.join(artifacts, 'checks.json'), JSON.stringify(checks, null, 2))
  await browser.close()
}
