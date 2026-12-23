const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 100,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1.25,
      viewport: { width: 960, height: 540 },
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
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 80000 })
    const tap = (k) => p.tap('#' + k)
    const shot = async (id) => {
      await p.waitForTimeout(800)
      await p.screenshot({ path: '/tmp/live-' + id + '.jpg', quality: 92 })
    }
    await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      window.m = Object.assign(
        {},
        ...(await Promise.all(['scene', 'drive', 'league'].map((n) => import(src(n))))),
      )
    })
    for (let i = 0; i < 5; i++) {
      await shot('camera' + i)
      console.log(i, await p.evaluate(() => [window.m.cam.position.toArray(), window.m.cam.fov]))
      await tap('view')
    }
    for (const preset of ['High', 'Ultra', 'Low', 'Medium']) {
      await tap('pause')
      await tap('quality')
      assert((await p.textContent('#quality')).includes(preset))
      await tap('resume')
      await shot('level' + preset)
      console.log(
        preset,
        await p.evaluate(() => [window.m.renderer.domElement.width, window.m.renderer.domElement.height]),
      )
    }
    await tap('pause')
    await tap('quality')
    await tap('quality')
    await tap('resume')
    for (const id of [6, 14, 3]) {
      await p.evaluate((id) => {
        const { reset, spawnFor } = window.m
        reset(false, 247, spawnFor(id), id)
      }, id)
      await shot('ultra' + id)
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
