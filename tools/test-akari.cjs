const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: false })
  try {
    const p = await b.newPage({
      viewport: { width: 915, height: 412 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1.25,
    })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(String(e))
      console.log(String(e).slice(0, 250))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 190))
    })
    const tap = (id) => p.locator('#' + id).tap({ timeout: 9000 })
    const snap = (k) => p.screenshot({ path: '/tmp/akari-' + k + '.jpg', quality: 92 })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#displayRig canvas', { timeout: 80000 })
    await tap('resume')
    await tap('pause')
    await p.locator('.dock button').filter({ hasText: 'Worlds' }).tap()
    for (const id of ['travel', 'districtTab', 'fast']) await tap(id)
    await p.locator('#metroPorts button').nth(1).tap()
    await tap('enterVenue')
    await tap('joinClubs')
    await snap('clubs')
    await tap('nightDrag')
    await p.waitForTimeout(350)
    await snap('drag')
    await p.keyboard.down('w')
    await p.keyboard.down('Shift')
    await p.waitForTimeout(1600)
    await snap('racing')
    async function result() {
      await p.waitForSelector('#nightBoard[open]', { timeout: 22000 })
      await p.keyboard.up('w')
      await p.keyboard.up('Shift')
      return p.textContent('#nightResult')
    }
    assert.match(await result(), /Ghost beaten.*150 CR/)
    await snap('win')
    await tap('nightStop')
    await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      window.ds = await import(src('drive'))
      window.ps = (await import(src('scene'))).player
    })
    await p.evaluate(() => {
      let brake = false
      const loop = () => {
        const z = ps.root.position.z,
          v = ds.state.speed
        if (z + ds.brakingDistance(Math.max(0, v)) >= 940) brake = true
        if (!brake) ds.keys.add('KeyW')
        else {
          ds.keys.delete('KeyW')
          if (v > 0.7) ds.keys.add('KeyS')
          else ds.keys.delete('KeyS')
        }
        if (!document.getElementById('nightBoard').open) requestAnimationFrame(loop)
      }
      loop()
    })
    assert.match(await result(), /Precision stop.*210 CR/)
    await tap('nightClose')
    for (const sign of [1, -1]) {
      await p.evaluate((s) => {
        ds.reset(false, 247, { x: -240, z: s === 1 ? 915 : 845, yaw: (-s * Math.PI) / 2 })
        ds.keys.add('KeyW')
      }, sign)
      await p.waitForFunction((s) => (ps.root.position.x + 240) * s > 10, sign, { timeout: 6000 })
      await p.evaluate(() => {
        ds.keys.clear()
        ds.keys.add('KeyS')
        function release() {
          if (ds.state.speed < 0.7) ds.keys.clear()
          else requestAnimationFrame(release)
        }
        release()
      })
      await p.waitForTimeout(1300)
      console.log(
        await p.evaluate(() => [ps.root.position.toArray(), ds.state.damage, ds.state.speed]),
      )
      await snap('bay' + sign)
      await tap('enterVenue')
      assert.equal(
        await p.textContent('#baysFound'),
        'Garages found ' + (sign === 1 ? 1 : 2) + '/2',
      )
      assert.equal(await p.evaluate(() => ds.state.damage), 0)
      await tap('nightClose')
    }
    assert.deepEqual(errors, [])
    console.log('Akari runs, payouts and both garage entries passed')
  } finally {
    await b.close()
  }
})()
