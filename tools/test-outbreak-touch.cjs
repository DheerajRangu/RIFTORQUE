const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const path = require('node:path')
const TARGET_URL = require('node:url').pathToFileURL(
  path.join(__dirname, '..', 'NEON-VELOCITY.html'),
).href
const output = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'neon-outbreak-'))
console.log('Gameplay captures in', output)
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 100,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 854, height: 393 }, isMobile: true, hasTouch: true })
    const errors = []

    p.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    if (process.argv.includes('--ultra')) {
      await p.addInitScript(() => {
        localStorage.setItem('neon.city.preferences', JSON.stringify({ graphics: 3, mobilePreset: 1 }))
      })
    }
    p.on('pageerror', (e) => {
      console.log('error', e.message)
      errors.push(e.message)
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 45000 })
    await p.tap('#browseRides')
    await p.getByRole('button', { name: 'Survival', exact: true }).tap()
    await p.tap('#outbreakMode')
    await p.screenshot({ path: path.join(output, 'Outbreak-Pit.jpg'), quality: 95 })
    await p.tap(process.argv.includes('--warden') ? '#warden' : '#valkyrie')
    await p.waitForTimeout(1000)
    const client = await p.context().newCDPSession(p)
    const gas = await p.locator('[aria-label="Accelerate"]').boundingBox()
    const pulse = await p.locator('#pulse').boundingBox()
    const press = (id, r) => ({ id, x: r.x + r.width / 2, y: r.y + r.height / 2 })
    const hold = press(0, gas)
    const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    const snap = async (n) =>
      p.screenshot({ path: path.join(output, 'Outbreak-' + n + '.jpg'), quality: 95 })
    const report = async () =>
      console.log(
        await p.textContent('#paradiseBar'),
        await p.textContent('#charge'),
        await p.textContent('#condition'),
        await p.textContent('#bank'),
      )
    const wait = async (tip) => {
      try {
        await p.waitForFunction(
          (t) =>
            document.querySelector('#paradiseTip').textContent.includes(t) ||
            document.querySelector('#chaosEnd').open,
          tip,
          { timeout: 32000 },
        )
      } catch (e) {
        await snap('Error')
        await report()
        throw e
      }
      await report()
      if (await p.isVisible('#chaosEnd')) throw Error(await p.textContent('#chaosTitle'))
    }
    await send('touchStart', [hold])
    for (let i = 0; i < 3; i++) {
      await wait('FIRE')
      await p.waitForTimeout(1260)
      await snap('Boss' + i)
      console.log(
        'Wave',
        i + 1,
        await p.textContent('#frameRate'),
        'JS heap MiB',
        await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576)),
      )
      await send('touchStart', [hold, press(1, pulse)])
      await p.waitForTimeout(85)
      await snap('Cannon' + i)
      await wait('Rescue ')
      await snap('Fall' + i)
      await send('touchEnd', [])
      await send('touchStart', [hold])
      await p.waitForFunction(
        () => {
          const m = document.querySelector('#paradiseTip').textContent.match(/Rescue (\d+) m/)
          return (
            (m && Number(m[1]) <= 14) ||
            document.querySelector('#paradiseTip').textContent.includes('Safe house')
          )
        },
        null,
        { timeout: 14000 },
      )
      await snap('People' + i)
      await wait('Safe house')
      if (!i) {
        await p.waitForTimeout(3100)
        await snap('Shelter')
      }
    }
    await p.waitForSelector('#chaosEnd[open]', { timeout: 24000 })
    await send('touchEnd', [])
    console.log(
      await p.textContent('#chaosTitle'),
      await p.textContent('#chaosPrize'),
      await p.textContent('#chaosResult'),
    )
    assert.equal(await p.textContent('#chaosTitle'), 'Evacuation complete')
    await p.tap('#chaosRetry')
    await p.waitForTimeout(300)
    await report()
    console.log(
      'Browser render sample',
      await p.textContent('#frameRate'),
      'JS heap MiB',
      await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576)),
    )
    await p.tap('#pause')
    await p.tap('#deckPrefs')
    await p.tap('#reset')
    await p.waitForSelector('#paradiseBar', { state: 'hidden' })
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached', timeout: 45000 })
    const save = await p.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')))
    console.log('saved', save.outbreakBest)
    assert(save.outbreakBest >= 6000)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
