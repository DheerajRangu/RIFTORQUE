const TARGET_URL = 'http://localhost:5196/'
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1.3,
      viewport: { width: 854, height: 393 },
    })
    const errors = []
    p.setDefaultTimeout(80000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 900))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached' })
    await p.tap('#pause')
    const runs = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts')).name
      const { garage } = await import(src('garage'))
      const { rings, parkStep, loadPark, obstacles, cells } = await import(src('outlands'))
      const { beginWorld, routeFor, expedition } = await import(src('league'))
      const state = { speed: 14, fuel: 30, damage: 32 }
      const effects = []
      for (let id = 3; id < 15; id++) {
        beginWorld(id)
        loadPark()
        const start = garage.credits
        const step = (p) =>
          parkStep(
            p,
            1 / 30,
            1,
            state,
            () => {},
            () => effects.push('jam'),
            () => effects.push('pulse'),
          )
        if (rings.length !== 3) throw Error('Ring count ' + id)
        for (const r of rings) {
          step(r.position)
          step(r.position)
        }
        if (garage.credits !== start + 350 || garage.rings[id] !== 7) throw Error('Payout ' + id)
        beginWorld(id)
        loadPark()
        if (rings.some((r) => r.visible)) throw Error('Already collected ' + id)
        state.damage = 32
        state.fuel = 30
        step(routeFor(id)[9])
        if (expedition.dash > 0) effects.push('dash')
        if (state.damage === 17 && state.fuel === 100) effects.push('repair')
        if (!obstacles.length || !cells.length) throw Error('Empty ' + id)
        beginWorld(id, id * 2)
        loadPark()
        if (rings.some((r) => r.visible)) throw Error('Visible on circuit')
      }
      beginWorld(0)
      loadPark()
      if (obstacles.length || cells.length || rings.length) throw Error('Map resources left over')
      return effects
    })
    for (const name of ['dash', 'jam', 'repair', 'pulse'])
      assert.equal(runs.filter((x) => x === name).length, 3)
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached' })
    await p.tap('#worldCard')
    await p.tap('#region3')
    assert.match(await p.textContent('.ringCount'), /3\/3/)
    console.log('36 ring pickups, duplicate collection, travel, reload and 12 pad effects passed')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
