// Exercise purchases and rendering on the actual offline build or local dev server.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({
      viewport: { width: 854, height: 393 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1.25,
    })
    const errors = []
    p.setDefaultTimeout(50000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(0, 500))
        console.error(errors.at(-1))
      }
    })
    await p.addInitScript(() => {
      const key = 'neon.city.garage.1'
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({
            worlds: [0, 1, 2],
            times: [11, 13, 74, 78, 68, 76],
            mods: [1, 2, 3, 2, 1, 0],
            owned: [0, 1],
            credits: 15000,
          }),
        )
    })
    await p.goto(
      process.argv.includes('--offline')
        ? pathToFileURL(path.resolve('NEON-VELOCITY.html')).href
        : 'http://localhost:5196/',
    )
    const tap = (id) => p.tap('#' + id)
    const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')))
    const snap = (name) => p.screenshot({ path: '/tmp/realm-' + name + '.jpg', quality: 90 })
    await p.waitForSelector('#load', { state: 'detached' })
    await tap('worldCard')
    assert.equal(await p.textContent('#worlds h2'), 'World champion')
    for (let i = 0; i < 3; i++) {
      await tap('world' + i)
      await tap('travelWorld')
      await p.waitForTimeout(800)
      await snap(i)
      await tap('pause')
      await tap('worldMenu')
    }
    for (let i = 3; i < 15; i++) {
      const region = Math.floor(i / 3)
      await tap('region' + region)
      if (i % 3 === 0) await snap('tab' + region)
      await tap('world' + i)
      const name = await p.textContent('#world' + i + ' b')
      const before = (await save()).credits
      if (i % 3) {
        assert(await p.isDisabled('#stage' + i * 2))
        await tap('travelWorld')
        assert.equal((await save()).credits, before)
        await tap('travelWorld')
        assert((await save()).credits < before)
      }
      assert(await p.isEnabled('#stage' + i * 2))
      assert(await p.isDisabled('#stage' + (i * 2 + 1)))
      await tap('travelWorld')
      await p.waitForFunction(
        (name) => document.querySelector('#district').textContent === name.toUpperCase(),
        name,
      )
      await p.waitForTimeout(400)
      await snap(i)
      console.log(i, name, (await save()).credits)
      await tap('pause')
      await tap('worldMenu')
    }
    await tap('region0')
    await tap('travelWorld')
    await p.waitForFunction(() => !document.body.classList.contains('away'))
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached' })
    await tap('worldCard')
    await tap('region4')
    await tap('world14')
    assert(await p.isEnabled('#stage28'))
    const data = await save()
    assert.equal(data.times.length, 30)
    assert.deepEqual(data.times.slice(0, 6), [11, 13, 74, 78, 68, 76])
    assert.deepEqual(data.mods, [1, 2, 3, 2, 1, 0])
    assert.deepEqual(data.owned, [0, 1])
    assert.equal(data.worlds.length, 11)
    assert.deepEqual(errors, [])
    console.log('All new worlds loaded, old progress and new purchases survived reload.')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
