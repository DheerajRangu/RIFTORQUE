const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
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
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('ERROR', e.message.slice(0, 200))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 22000 })
    await p.tap('#pause')
    await p.tap('#disaster90')
    await p.waitForTimeout(400)
    await p.keyboard.down('w')
    const seen = new Set()
    for (let i = 0; i < 180; i++) {
      await p.waitForTimeout(400)
      if (await p.isVisible('#finish90')) break
      const [target, warning] = await p.evaluate(() =>
        ['goal90', 'danger90'].map((id) => {
          const e = document.getElementById(id)
          return e.hidden ? '' : e.textContent
        }),
      )
      if (target.includes('CLIMB') && target.includes('42 M') && i > 72)
        await p.keyboard.press('e', { delay: 200 })
      if (target.includes('TAP FLY')) await p.tap('#fly')
      if (i % 10 === 0) console.log(i, target, warning)
      if (warning.includes('OR PULSE') && !seen.has(warning.split(' ')[0])) {
        seen.add(warning.split(' ')[0])
        console.log(warning)
        await p.screenshot({ path: '/tmp/hazard' + seen.size + '.jpg' })
        await p.tap('#pulse')
      }
    }
    await p.keyboard.up('w')
    await p.waitForSelector('#finish90', { timeout: 5000 })
    console.log(await p.textContent('#finish90'))
    await p.screenshot({ path: '/tmp/hazard-end.jpg' })
    await p.tap('#retry90')
    await p.waitForTimeout(500)
    assert.equal(await p.textContent('#clock90'), '90.0')
    await p.tap('#pause')
    await p.tap('#reset')
    await p.waitForTimeout(500)
    assert(!(await p.isVisible('#danger90')))
    assert(!(await p.isVisible('#escape90')))
    assert.deepEqual(errors, [])
    console.log('Retry and reset passed')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
