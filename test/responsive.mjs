import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ executablePath: process.argv[2], args: ['--disable-webgl'] })
const page = await browser.newPage({ reducedMotion: 'reduce' })
page.on('pageerror', console.error)
await page.goto(pathToFileURL('dist/enigma.html').href)
await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 20000 })
await page.waitForTimeout(600)
const screens = [
  [320, 640],
  [360, 740],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [480, 800],
  [540, 960],
  [600, 1024],
  [640, 900],
  [714, 870],
  [768, 1024],
  [800, 900],
  [845, 900],
  [950, 800],
  [995, 758],
  [1001, 690],
  [1024, 768],
  [1080, 780],
  [1131, 800],
  [1181, 768],
  [1230, 813],
  [1280, 577],
  [1366, 768],
  [1440, 900],
  [1500, 1050],
  [1520, 980],
  [1531, 1080],
  [1600, 900],
  [1728, 1117],
  [1920, 1080],
  [2560, 1440],
  [3440, 1440],
  [915, 412],
  [844, 390],
  [812, 375],
  [740, 360],
  [667, 375],
  [568, 320],
]
const reports = []
for (const [width, height] of screens) {
  await page.setViewportSize({ width, height })
  await page.waitForFunction(
    ([w, h]) =>
      window.innerWidth === w &&
      window.innerHeight === h &&
      document.documentElement.clientWidth === w &&
      document.documentElement.clientHeight === h,
    [width, height],
    { timeout: 5000 },
  )
  await page.waitForTimeout(105)
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  )
  const report = await page.evaluate(() => {
    const rect = (sel) => document.querySelector(sel).getBoundingClientRect()
    const issues = []
    const all = [...document.querySelectorAll('button')].filter(
      (e) => e.getBoundingClientRect().width > 0,
    )
    for (const el of all) {
      const r = el.getBoundingClientRect()
      const name = el.id || el.textContent.trim()
      if (r.x < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.y < -1)
        issues.push(name + ' outside screen')
      if (
        el.parentElement.matches('.tiles') &&
        el.parentElement.scrollWidth - el.parentElement.clientWidth > 1
      )
        issues.push(name + ' scroll')
      for (const other of all.slice(all.indexOf(el) + 1)) {
        const n = other.getBoundingClientRect()
        const overlapX = Math.min(r.right, n.right) - Math.max(r.left, n.left)
        const overlapY = Math.min(r.bottom, n.bottom) - Math.max(r.top, n.top)
        if (overlapX > 2 && overlapY > 3)
          issues.push(
            name +
              ' and ' +
              (other.id || other.textContent.trim()) +
              ' overlap ' +
              Math.round(overlapX) +
              ' × ' +
              Math.round(overlapY),
          )
      }
    }
    const occlude = (a, b) => {
      if (rect(a).right > rect(b).left + 2) issues.push(a + ' overlays ' + b)
    }
    if (innerWidth > 760 || innerHeight < 600) {
      occlude('.brand', '.modes')
      occlude('.modes', '.tools')
    }
    return { size: [innerWidth, innerHeight], issues }
  })
  if (report.issues.length) reports.push(report)
}
console.log('Viewport count', screens.length, 'Issues', JSON.stringify(reports))
await browser.close()
if (reports.length) process.exitCode = 1
