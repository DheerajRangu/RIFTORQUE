// Drive the bundled game in a clean profile. No ad network is contacted.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 800, height: 360 },
      offline: true,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(90000)
    await page.addInitScript(() => {
      window.requests = []
      window.NeonRewards = {
        testing: () => true,
        privacyRequired: () => false,
        watch: (id) => window.requests.push(id),
        cancel: (id) => window.neonReward(id, 'closed'),
        privacy: () => {},
      }
    })
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')))
    const tap = (id) => page.tap('#' + id)
    const ready = () => page.waitForSelector('#load', { state: 'detached' })
    await page.goto(pathToFileURL(resolve('NEON-VELOCITY.html')).href)
    await ready()
    await tap('worldCard')
    await tap('stage0')
    await page.keyboard.down('w')
    await page.keyboard.down('Shift')
    await page.waitForSelector('#worlds[open] #again')
    await page.keyboard.up('Shift')
    await page.keyboard.up('w')
    const { credits, bonus } = await save()
    assert.equal(credits, 400)
    assert.equal(bonus, 200)
    await tap('worldBack')
    await tap('pause')
    assert.equal(await page.evaluate(() => window.requests.length), 0)
    await tap('watchReward')
    await page.evaluate(() => window.neonReward(1, 'unavailable'))
    assert.equal((await save()).credits, credits)
    await tap('watchReward')
    await page.evaluate(() => {
      window.neonReward(2, 'earned')
      window.neonReward(2, 'earned')
      window.neonReward(2, 'closed')
    })
    assert.equal((await save()).credits, credits + bonus)
    assert.equal((await save()).bonus, 0)
    await page.reload()
    await ready()
    await tap('pause')
    assert.equal(await page.isVisible('#watchReward'), false)
    await tap('worldMenu')
    await tap('world1')
    await tap('travelWorld')
    assert.equal((await save()).credits, 600)
    await tap('travelWorld')
    assert.equal((await save()).credits, 150)
    assert.deepEqual((await save()).worlds, [0, 1])
    assert.deepEqual(errors, [])
    console.log('First Light 400, one simulated 200 bonus, reload, Ember Basin unlock, 150 remaining')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
