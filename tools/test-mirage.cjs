// Simulate the Android callback contract in an isolated local profile.
// This tests game accounting, not SDK delivery or ad network availability.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const TARGET_URL = 'http://localhost:5196/'
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 900, height: 414 } })
    p.setDefaultTimeout(60000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 500))
    })
    await p.addInitScript(() => {
      window.ads = []
      window.NeonRewards = {
        testing: () => true,
        privacyRequired: () => true,
        privacy: () => window.neonPrivacy(true),
        watch: (id) => window.ads.push(id),
        cancel: (id) => window.neonReward(id, 'closed'),
      }
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached' })
    await p.tap('#pause')
    assert.equal(await p.isVisible('#watchReward'), false)
    await p.tap('#mirage')
    await p.waitForFunction(() => document.querySelector('#name').textContent === 'Mirage Mile')
    await p.tap('#pause')
    const results = await p.evaluate(async () => {
      const src = (name) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + name + '.ts'))
          ?.name || '/src/' + name + '.ts'
      const { player } = await import(src('scene'))
      const { drive, state, keys, reset, flight } = await import(src('drive'))
      const { stunt: a, startLine } = await import(src('stunts'))
      const { garage } = await import(src('garage'))
      const result = []
      for (const extra of [false, true]) {
        reset(false, 247, startLine)
        keys.add('KeyW')
        if (extra) {
          keys.add('Space')
          keys.add('ShiftLeft')
        }
        let y = 0,
          q = player.root.position
        for (let i = 0; i < 1000 && q.z > 410; i++) {
          drive(1 / 30)
          y = Math.max(y, q.y)
          if (a.duration) flight()
        }
        result.push([a.chain, garage.credits, garage.bonus, state.damage, y > 10, state.flying])
      }
      keys.clear()
      reset(false, 247, { x: startLine.x, z: 1543 })
      keys.add('KeyW')
      for (let i = 0; i < 120; i++) {
        if (i === 36) keys.clear()
        drive(1 / 30)
      }
      result.push([a.chain, garage.credits, a.text])
      keys.clear()
      reset(false, 247, startLine)
      return result
    })
    assert.deepEqual(results, [
      [4, 350, 200, 0, true, false],
      [4, 820, 230, 0, true, false],
      [0, 820, 'Missed landing  /  Chain lost'],
    ])
    await p.tap('#resume')
    await p.tap('#pause')
    const wallet = () => p.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')).credits)
    const cb = (id, status) => p.evaluate(([id, status]) => window.neonReward(id, status), [id, status])
    let called = 0
    async function watch() {
      await p.tap('#watchReward')
      await p.waitForFunction((n) => window.ads.length === n, ++called, { timeout: 3500 })
    }
    assert.match(await p.textContent('#watchReward'), /230 CR/)
    await watch()
    await cb(1, 'unavailable')
    await watch()
    await cb(2, 'closed')
    await cb(2, 'earned')
    assert.equal(await wallet(), 820)
    await watch()
    await p.tap('#resume')
    await p.waitForFunction(() => !document.querySelector('#watchReward').disabled)
    await cb(3, 'earned')
    assert.equal(await wallet(), 820)
    await p.tap('#pause')
    await watch()
    await cb(3, 'earned')
    assert.equal(await wallet(), 820)
    await cb(4, 'earned')
    await cb(4, 'earned')
    await cb(4, 'closed')
    assert.equal(await wallet(), 1050)
    assert.equal(await p.isVisible('#watchReward'), false)
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached' })
    await p.tap('#pause')
    assert.equal(await wallet(), 1050)
    assert.equal(await p.isVisible('#watchReward'), false)
    assert.match(await p.textContent('#mirage'), /Best [0-9]+[.][0-9]{2} s/)
    assert.deepEqual(errors, [])
    console.log('Mirage Mile passed', results, 'One optional payout, balance 1050 CR after reload')
  } finally {
    await b.close()
  }
})()
