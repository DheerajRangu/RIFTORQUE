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
      console.log(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    const tap = (id) => p.locator('#' + id).tap({ timeout: 8500 })
    const snap = (k) => p.screenshot({ path: '/tmp/pier-test-' + k + '.jpg', quality: 95 })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#displayRig canvas', { timeout: 80000 })
    await tap('resume')
    await tap('pause')
    await p.locator('.dock button').filter({ hasText: 'Worlds' }).tap()
    for (const id of ['travel', 'districtTab', 'fast']) await tap(id)
    await p.locator('#metroPorts button').nth(4).tap()
    await tap('enterVenue')
    await snap('workshop')
    await tap('launchFreight')
    await p.waitForTimeout(750)
    await snap('chase')
    if (TARGET_URL.startsWith('file')) {
      assert.deepEqual(errors, [])
      return
    }
    const data = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { player } = await import(src('scene'))
      const { reset, drive, keys, state } = await import(src('drive'))
      const { freight: f, reportFreight, beginFreight } = await import(src('freight-run'))
      const { garage } = await import(src('garage'))
      const { gantries } = await import(src('bay'))
      const { heat } = await import(src('pursuit'))
      const q = player.root.position
      const runs = []
      for (const win of [true, false]) {
        if (!win) {
          reset(false, 247, { x: 642.55, z: -61 })
          beginFreight()
        }
        const initial = garage.credits
        let report = ''
        for (let i = 0; i < 650 && f.active; i++) {
          const gap = q.z - f.z
          const goal = win ? Math.min(34, f.speed + gap * 0.77) : 6
          keys.clear()
          if (state.speed < goal) keys.add('KeyW')
          if (state.speed > goal + 1) keys.add('KeyS')
          drive(1 / 30)
          report = reportFreight(q, false)
        }
        keys.clear()
        runs.push({
          report,
          again: reportFreight(q, false),
          heat: heat?.level,
          paid: garage.credits - initial,
          crane: gantries[1].age,
          damage: state.damage,
          q: q.toArray(),
          ...f,
        })
      }
      return runs
    })
    console.log(data, errors)
    assert.equal(data[0].paid, 180)
    assert.equal(data[0].again, '')
    assert.equal(data[1].paid, 0)
    assert.equal(data[1].active, false)
    assert.ok(data[0].crane >= 0)
    assert.equal(data[0].heat, 0)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
