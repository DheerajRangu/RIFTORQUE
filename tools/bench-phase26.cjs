// Exercise the packaged game using its real controls, no server or injected assets.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const TARGET_URL =
  process.env.NEON_URL ||
  require('node:url').pathToFileURL(require('node:path').resolve('NEON-VELOCITY.html')).href
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: ['--enable-precise-memory-info'],
  })
  try {
    for (const touch of [false, true]) {
      const p = await b.newPage({
        viewport: touch ? { width: 854, height: 393 } : { width: 1280, height: 720 },
        isMobile: touch,
        hasTouch: touch,
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error' || m.text().includes('GL_INVALID'))
          errors.push(m.text().slice(0, 190))
      })
      if (TARGET_URL.startsWith('file:')) await p.context().setOffline(true)
      await p.addInitScript((touch) => {
        localStorage.setItem(
          'neon.city.preferences',
          JSON.stringify({ graphics: touch ? 1 : 3, cinema: !touch }),
        )
        localStorage.setItem(
          'neon.weather.1',
          JSON.stringify({
            id: 6,
            hour: 23,
            rain: 0.74,
            cloud: 0.9,
            wind: 0.46,
            fog: 0.22,
            wet: 1,
          }),
        )
        window.samples = []
        window.__driveProbe = (r) => {
          window.gl = r.getContext()
          return (x, z, l) => window.samples.push([performance.now(), x, z, l])
        }
      }, touch)
      await p.addInitScript(() => {
        window.times = []
        function mark(t) {
          if (
            !document.getElementById('load') &&
            document.readyState !== 'loading' &&
            !window.readyAt
          )
            window.readyAt = performance.now()
          window.times.push(t)
          requestAnimationFrame(mark)
        }
        requestAnimationFrame(mark)
      })
      await p.goto(
        touch
          ? TARGET_URL.replace('NEON-VELOCITY.html', 'City-Update/Phase26/android.html')
          : TARGET_URL,
      )
      await p.waitForSelector('#displayRig canvas', { timeout: 70000 })
      const hit = (id) => (touch ? p.tap('#' + id) : p.click('#' + id))
      await p.waitForSelector('#load', { state: 'detached', timeout: 35000 })
      await hit('resume')
      await hit('pause')
      await hit('deckPrefs')
      await hit('openStudio')
      await p.waitForSelector('#cameraStudio[open]', { timeout: 5000 })
      await p.locator('#rise').fill('3')
      await hit('endPhoto')
      await p.waitForTimeout(300)
      await hit('pause')
      await p.locator('.dock button').filter({ hasText: 'Worlds' }).click()
      for (const id of ['travel', 'districtTab', 'fast']) await hit(id)
      await p.locator('#metroPorts button').first().click()
      await p.waitForTimeout(2100)
      console.log(
        'load',
        await p.evaluate(() => [readyAt, Math.max(...times.slice(1).map((t, i) => t - times[i]))]),
      )
      await p.evaluate(() => (window.samples = []))
      await p.keyboard.down('w')
      await p.waitForTimeout(6200)
      await p.keyboard.up('w')
      const report = await p.evaluate(() => {
        const a = window.samples,
          b = a[0],
          e = a.at(-1)
        const ms = a
          .slice(1)
          .map((s, i) => s[0] - a[i][0])
          .sort((x, y) => x - y)
        const gl = window.gl
        return {
          frames: ms.length,
          fps: +((1000 * ms.length) / (e[0] - b[0])).toFixed(1),
          p95ms: Math.round(ms[Math.floor(ms.length * 0.95)]),
          heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
          distance: Math.round(Math.hypot(b[1] - e[1], b[2] - e[2])),
          origin: b.slice(1),
          size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          glError: gl.getError(),
        }
      })
      console.log(touch ? 'touch' : 'desktop', report, errors.slice(0, 2))
      assert(report.distance > 3 && report.glError === 0 && !errors.length)
      await p.close()
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
