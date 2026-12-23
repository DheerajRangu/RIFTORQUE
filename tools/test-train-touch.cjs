const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const path = require('node:path')
const TARGET_URL = require('node:url').pathToFileURL(
  path.join(__dirname, '..', 'NEON-VELOCITY.html'),
).href
const output = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'neon-train-'))
console.log('Gameplay captures in', output)
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 100,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 854, height: 393 }, isMobile: true, hasTouch: true })
    const errors = []

    p.on('pageerror', (e) => {
      console.log('error', e.message)
      errors.push(e.message)
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 45000 })
    await p.tap('#browseRides')
    await p.getByRole('button', { name: 'Survival', exact: true }).tap()
    await p.tap('#trainMode')
    const client = await p.context().newCDPSession(p)
    const gas = await p.locator('[aria-label="Accelerate"]').boundingBox()
    const pulse = await p.locator('#pulse').boundingBox()
    const press = (id, r) => ({ id, x: r.x + r.width / 2, y: r.y + r.height / 2 })
    const hold = press(0, gas)
    const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', [hold])
    const snap = async (n) => p.screenshot({ path: path.join(output, n + '.jpg'), quality: 95 })
    const wait = async (tip) => {
      await p.waitForFunction(
        (t) =>
          document.querySelector('#paradiseTip').textContent.includes(t) ||
          document.querySelector('#chaosEnd').open,
        tip,
        { timeout: 25000 },
      )
      console.log(await p.textContent('#paradiseBar'))
      if (await p.isVisible('#chaosEnd')) throw Error(await p.textContent('#chaosTitle'))
    }
    for (const [i, name] of ['Board', 'Jump', 'Jump', 'Jump', 'Brake'].entries()) {
      await wait('PULSE · ' + name)
      if (i === 0) await snap('Rail-Chase')
      if (i === 1) await snap('Rail-Load')
      await send('touchStart', [hold, press(1, pulse)])
      await send('touchEnd', [])
      if (i < 4) await send('touchStart', [hold])
      await p.waitForTimeout(440)
      if (i === 0) await snap('Rail-Board')
      if (i === 2) await snap('Rail-Jump')
      if (i === 4) {
        await p.waitForTimeout(780)
        await snap('Rail-Brake')
      }
    }
    await p.waitForSelector('#chaosEnd[open]', { timeout: 15000 })
    console.log(
      await p.textContent('#chaosTitle'),
      await p.textContent('#chaosPrize'),
      await p.textContent('#chaosResult'),
    )
    assert.equal(await p.textContent('#chaosTitle'), 'Train stopped')
    const best = await p.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')).trainBest)
    assert(best >= 7500)
    await p.tap('#chaosRetry')
    await send('touchStart', [hold])
    await wait('PULSE · Board')
    await send('touchStart', [hold, press(1, pulse)])
    await send('touchEnd', [])
    await wait('Bridge collapsing')
    await p.waitForTimeout(570)
    await snap('Rail-Fall')
    await p.waitForSelector('#chaosEnd[open]', { timeout: 9000 })
    assert.equal(await p.textContent('#chaosTitle'), 'Bridge collapsed')
    console.log('bridge loss OK')
    await p.tap('#chaosRetry')
    await p.tap('#pause')
    await p.tap('#deckPrefs')
    await p.tap('#reset')
    await p.waitForSelector('#paradiseBar', { state: 'hidden' })
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached', timeout: 45000 })
    await p.tap('#browseRides')
    await p.getByRole('button', { name: 'Survival', exact: true }).tap()
    assert((await p.textContent('#trainMode')).includes(String(best)))
    assert.deepEqual(errors, [])
    console.log('multi-touch, retry, reset, reload and best score OK')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
