const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const path = require('node:path')
const TARGET_URL = require('node:url').pathToFileURL(
  path.join(__dirname, '..', 'NEON-VELOCITY.html'),
).href
const output = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'neon-truck-'))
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
    await p.tap('#mayhemMode')
    await p.screenshot({ path: path.join(output, 'Truck-Pit.jpg'), quality: 95 })
    await p.tap('#truckStart0')
    await p.waitForTimeout(1000)
    const client = await p.context().newCDPSession(p)
    const gas = await p.locator('[aria-label="Accelerate"]').boundingBox()
    const pulse = await p.locator('#pulse').boundingBox()
    const press = (id, r) => ({ id, x: r.x + r.width / 2, y: r.y + r.height / 2 })
    const hold = press(0, gas)
    const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    const snap = async (n) =>
      p.screenshot({ path: path.join(output, 'Truck-' + n + '.jpg'), quality: 95 })
    const status = async () =>
      console.log(await p.textContent('#paradiseBar'), await p.textContent('#condition'))
    await snap('Start')
    await send('touchStart', [hold])
    await p.waitForFunction(
      () => document.querySelector('#paradiseTip').textContent.includes('Crushed'),
      null,
      { timeout: 12000 },
    )
    await snap('Crush')
    await p.waitForFunction(
      () => document.querySelector('#paradiseTip').textContent.includes('FLIP'),
      null,
      { timeout: 12000 },
    )
    await send('touchStart', [hold, press(1, pulse)])
    await send('touchEnd', [])
    await send('touchStart', [hold])
    await p.waitForTimeout(350)
    await snap('Flip')
    await p.waitForTimeout(1800)
    await status()
    await p.waitForFunction(
      () => document.querySelector('#paradiseTip').textContent.includes('Grandstand'),
      null,
      { timeout: 16000 },
    )
    await status()
    await send('touchEnd', [])
    await p.waitForTimeout(340)
    await snap('Break')
    await p.waitForFunction(() => document.querySelector('#condition').textContent !== '100%', null, {
      timeout: 30000,
    })
    await status()
    await send('touchStart', [press(0, await p.locator('[aria-label="Brake or reverse"]').boundingBox())])
    await p.waitForTimeout(2400)
    await send('touchEnd', [])
    await snap('Pursuit')
    await p.waitForSelector('#chaosEnd[open]', { timeout: 105000 })
    console.log(
      await p.textContent('#chaosTitle'),
      await p.textContent('#chaosPrize'),
      await p.textContent('#chaosResult'),
    )
    await p.tap('#chaosRetry')
    await p.waitForTimeout(350)
    await p.tap('#pause')
    await p.tap('#browseRides')
    await p.tap('#mayhemMode')
    await p.tap('#truckKit0', { timeout: 3000 })
    await p.tap('#truckKit1')
    await p.tap('#truckKit2')
    await p.tap('#truckStart1')
    await p.waitForTimeout(600)
    await snap('Night')
    await p.tap('#pause')
    await p.tap('#deckPrefs')
    await p.tap('#reset')
    await p.waitForSelector('#paradiseBar', { state: 'hidden' })
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached', timeout: 45000 })
    const save = await p.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')))
    console.log(save.truckParts, save.truckBest, save.credits)
    assert.deepEqual(save.truckParts, [1, 1, 1])
    assert(save.truckBest[0] > 5000)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
