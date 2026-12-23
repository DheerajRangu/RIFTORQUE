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
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { drive, reset, state, keys, pulse, activate } = await import(src('drive'))
      const { league } = await import(src('main'))
      const { player } = await import(src('scene'))
      const { expedition: e, spawnFor, routeFor, worlds, jobs } = await import(src('league'))
      const { garage } = await import(src('garage'))
      const { heat } = await import(src('pursuit'))
      garage.worlds = worlds.map((_, i) => i)
      garage.times = jobs.map((_, i) => (i < 2 ? 30 : 0))
      const runs = []
      for (let i = 2; i < jobs.length; i++) {
        const map = Math.floor(i / 2)
        // A failed run must not invalidate the prerequisite of the next independent test.
        if (!garage.times[i - 1]) throw Error('Blocked after stage ' + (i - 1))
        for (const targetSpeed of [32, 38, 28, 35]) {
          if (targetSpeed !== 32) {
            garage.selected = 3
            if (!garage.owned.includes(3)) garage.owned.push(3)
          } else garage.selected = 0
          reset(false, 247, spawnFor(map), map, i)
          const loop = routeFor(map),
            d = i % 2 ? -1 : 1
          const p = player.root.position
          let index = 0
          let maxHeat = 0
          for (let j = 0; j < 5500; j++) {
            const at = (k) => loop[(k * d + 3600) % 360]
            while (index < 380 && at(index + 1).distanceTo(p) < at(index).distanceTo(p)) index++
            const t = at(index + 4)
            const a = Math.atan2(p.x - t.x, p.z - t.z) - state.yaw
            const angle = Math.atan2(Math.sin(a), Math.cos(a))
            keys.clear()
            if (Math.abs(angle) > 0.04) keys.add(angle > 0 ? 'KeyA' : 'KeyD')
            if (state.speed < targetSpeed) keys.add('KeyW')
            if (state.speed > targetSpeed + 4) keys.add('KeyS')
            if ((i % 2 || (heat.level > 0 && heat.closest < 23)) && !heat.cooldown) pulse()
            if (heat.level && garage.selected === 3) activate()
            drive(1 / 30)
            maxHeat = Math.max(maxHeat, heat.level)
            if (league.tick(1 / 30)) break
          }
          keys.clear()
          league.hub.close()
          if (!garage.times[i] && targetSpeed !== 35) continue
          runs.push({
            targetSpeed,
            i,
            index,
            maxHeat,
            gates: e.index,
            broken: e.broken,
            damage: state.damage,
            time: garage.times[i],
            title: document.querySelector('#worlds h2')?.textContent,
          })
          break
        }
      }
      return runs
    })
    console.log(runs)
    assert(runs.every((r) => r.time > 0))
    assert.equal(runs.at(-1).title, 'World legend')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
