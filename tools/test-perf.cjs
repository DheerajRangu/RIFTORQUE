const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict')
const TARGET_URL = require('node:url').pathToFileURL(
  require('node:path').resolve('NEON-VELOCITY.html'),
).href
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 100,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({
      viewport: { width: 960, height: 540 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1.25,
    })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(-800))
      }
    })
    await p.addInitScript(() => {
      localStorage.setItem(
        'neon.city.garage.1',
        JSON.stringify({ worlds: Array.from({ length: 15 }, (_, i) => i), credits: 20000 }),
      )
      const orig = WebGL2RenderingContext.prototype.drawElements
      let current = 0
      window.stamps = []
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        if (window.track && current !== document.timeline.currentTime) {
          current = document.timeline.currentTime
          window.stamps.push(performance.now())
        }
        return orig.apply(this, args)
      }
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 90000 })
    const tap = (k) => p.tap('#' + k, { timeout: 15000 })
    const run = []
    for (const [id, level] of [
      [0, 'Medium'],
      [10, 'Medium'],
      [14, 'Medium'],
      [5, 'High'],
    ]) {
      if (id) {
        await tap('pause')
        if (level === 'High') await tap('quality')
        await tap('worldMenu')
        await tap('region' + Math.floor(id / 3))
        await tap('world' + id)
        await tap('travelWorld')
      }
      await p.waitForTimeout(1700)
      const district = await p.textContent('#district')
      await p.evaluate(() => {
        window.track = true
        window.stamps = []
      })
      await p.keyboard.down('w')
      await p.waitForTimeout(5200)
      await p.keyboard.up('w')
      await p.waitForTimeout(1000)
      const metrics = await p.evaluate(() => {
        window.track = false
        const stamps = window.stamps,
          frames = stamps.length - 1
        const dt = stamps
          .slice(1)
          .map((t, i) => t - stamps[i])
          .sort((a, b) => a - b)
        const s = (stamps.at(-1) - stamps[0]) * 0.001
        const c = document.querySelector('body > canvas')
        return {
          frames,
          seconds: +s.toFixed(2),
          fps: +(frames / s).toFixed(1),
          p95_ms: +dt[Math.floor(0.95 * dt.length)].toFixed(1),
          heap_MiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
          meter: document.querySelector('#frameRate').textContent,
          width: c.width,
          height: c.height,
        }
      })
      console.log(id, district, metrics)
      assert(metrics.frames > 0)
      run.push({ id, district, level, ...metrics })
      fs.writeFileSync('/tmp/neon-performance.json', JSON.stringify(run, null, 2))
      await p.screenshot({ path: '/tmp/live-road' + id + '.jpg', quality: 93 })
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
