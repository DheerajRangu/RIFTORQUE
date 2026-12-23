// Real-time playthrough using an isolated profile. Traffic and collisions vary with frame timing.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const TARGET_URL = require('node:url').pathToFileURL(
  require('node:path').resolve(__dirname, '../NEON-VELOCITY.html'),
).href
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 100,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({
      viewport: { width: 854, height: 393 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1.25,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 200))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 18000 })
    await p.tap('#pause')
    await p.tap('#last90')
    await p.waitForTimeout(500)
    await p.keyboard.down('w')
    for (let i = 0; i < 48; i++) {
      await p.waitForTimeout(1950)
      const stat = await p.evaluate(() =>
        ['clock90', 'goal90', 'charge90', 'stars', 'pursuit'].map(
          (id) => document.getElementById(id).textContent,
        ),
      )
      console.log(i, ...stat)
      if ([1, 7, 13, 18, 21, 25, 27].includes(i))
        await p.screenshot({ path: '/tmp/play90-' + i + '.jpg' })
      if (stat[1].includes('TAP FLY')) await p.tap('#fly')
      if (stat[1].includes('CARRIER') && parseInt(stat[1].split('·')[1]) < 430)
        await p.screenshot({ path: '/tmp/play90-ship.jpg' })
      if (i === 10) await p.tap('#pulse')
      if (!(await p.isVisible('#escape90'))) break
    }
    await p.keyboard.up('w')
    await p.waitForSelector('#finish90', { timeout: 5000 })
    await p.screenshot({ path: '/tmp/play90-end.jpg' })
    console.log(
      await p.textContent('#finish90'),
      await p.evaluate(() => localStorage.getItem('neon.city.last90.best')),
    )
    assert.match(await p.textContent('#stats90'), /5\/5 gates.*25000 CR/)
    const first = await p.evaluate(() => localStorage.getItem('neon.city.last90.best'))
    assert(+first > 0)
    await p.tap('#hard90')
    await p.waitForTimeout(500)
    await p.keyboard.down('w')
    await p.waitForTimeout(6200)
    await p.keyboard.up('w')
    assert(await p.isVisible('#fuse90'))
    console.log('redline', await p.textContent('#fuse90'))
    await p.screenshot({ path: '/tmp/redline90.jpg' })
    await p.tap('#pause')
    const freeze = await p.textContent('#clock90')
    await p.waitForTimeout(650)
    assert.equal(await p.textContent('#clock90'), freeze)
    await p.tap('#resume')
    await p.waitForSelector('#finish90', { timeout: 30000 })
    console.log('redline loss', await p.textContent('#title90'))
    assert.match(await p.textContent('#stats90'), /No finish bonus/)
    await p.tap('#retry90')
    await p.waitForTimeout(400)
    assert.equal(await p.textContent('#clock90'), '90.0')
    await p.tap('#pause')
    await p.tap('#reset')
    await p.waitForTimeout(500)
    assert(!(await p.isVisible('#escape90')))
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached', timeout: 30000 })
    assert.equal(await p.evaluate(() => localStorage.getItem('neon.city.last90.best')), first)
    assert.deepEqual(errors, [])
    console.log('reset and saved record verified')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
