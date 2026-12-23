const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 854, height: 393 }, isMobile: true, hasTouch: true })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(0, 500))
        errors.push(m.text())
      }
    })
    await p.goto(
      require('node:url').pathToFileURL(require('node:path').join(__dirname, '..', 'NEON-VELOCITY.html'))
        .href,
    )
    p.setDefaultTimeout(12000)
    const snap = async (n) => p.screenshot({ path: '/tmp/Paddock-' + n + '.jpg', quality: 94 })
    const tab = async (t) => p.locator('.dock button').filter({ hasText: t }).tap()
    await p.waitForSelector('#displayRig canvas', { timeout: 45000 })
    await p.waitForTimeout(850)
    await snap('Home')
    await p.tap('#browseRides')
    for (let j = 0; j < 5; j++) {
      await p.locator('#genres button').nth(j).tap()
      assert.equal(await p.locator('#linecards button:visible').count(), 5)
      await p.waitForTimeout(180)
      await snap('Modes' + j)
    }
    await p.locator('#genres button').nth(2).tap()
    await p.tap('#outbreakMode')
    await p.tap('#outbreakBack')
    await tab('Garage')
    await p.waitForSelector('#dealer #turntable canvas')
    await p.tap('#exitGarage')
    await tab('Worlds')
    await snap('Destinations')
    await tab('Workshop')
    await snap('Workshop')
    await p.tap('#deckPrefs')
    await snap('Settings')
    await tab('Home')
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForTimeout(380)
    await snap('Portrait')
    await tab('Modes')
    await snap('Cards')
    await tab('Home')
    await p.setViewportSize({ width: 854, height: 393 })
    await p.tap('#resume')
    await p.waitForSelector('#menu', { state: 'hidden' })
    await p.keyboard.down('w')
    await p.waitForTimeout(5400)
    await p.keyboard.up('w')
    await snap('Drive')
    console.log(await p.textContent('#frameRate'))
    await p.tap('#pause')
    await tab('Modes')
    await p.locator('#genres button').first().tap()
    await p.tap('#mode')
    await snap('Career')
    assert.deepEqual(errors, [])
    console.log('Passed menu flow')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
