const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const TARGET_URL = 'http://127.0.0.1:5237/'
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: false, slowMo: 100 })
  try {
    const p = await b.newPage({ viewport: { width: 854, height: 393 }, isMobile: true, hasTouch: true })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 30000 })
    await p.tap('#pause')
    const result = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { beginDisaster, disasterStep, disaster, endDisaster, player, units, state, reset, drive } =
        Object.assign(
          {},
          ...(await Promise.all(['disaster', 'scene', 'pursuit', 'drive'].map((n) => import(src(n))))),
        )
      reset(false, 247, { x: -478, z: 1395 })
      drive(1 / 30)
      const car = player.root.position
      const u = units[0],
        q = u.root.position
      car.set(-478, 0, 1395)
      beginDisaster(true)
      disasterStep(0.033)
      const side = document.querySelector('#danger90').textContent.includes('LEFT') ? 1 : -1
      u.active = true
      q.set(-480 + 4 * side, 0, 1386)
      car.set(-480 - 4 * side, 0, 1379)
      disasterStep(0.033)
      q.z = 1378
      disasterStep(0.033)
      const data = [disaster.score, disaster.trapped, u.active]
      endDisaster()
      car.set(-480, 0, 1395)
      beginDisaster(true)
      car.z = 1376
      const before = state.damage
      disasterStep(0.033)
      data.push(state.damage - before)
      endDisaster()
      return data
    })
    console.log(result)
    assert.deepEqual(result, [1, 1, false, 10])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
