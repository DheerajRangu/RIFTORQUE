const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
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
    await p.waitForSelector('#displayRig canvas')
    const result = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { player } = await import(src('scene'))

      const { drive, keys, reset } = await import(src('drive'))
      const { heat, crime, pedestrianAlert } = await import(src('pursuit'))
      const q = player.root.position
      const summary = []
      // Aim inside the tree grates, where the sidewalk streams now bend.
      for (const [x, z, reverse] of [
        [13.35, 24, false],
        [-13.35, 60, false],
        [13.35, 126, true],
        [-13.35, 24, true],
      ]) {
        keys.clear()
        reset(false, 247, { x, z })
        keys.add('ShiftLeft')
        keys.add(reverse ? 'KeyS' : 'KeyW')
        let found = false
        for (let i = 0; i < 120; i++) {
          drive(1 / 30)
          if (heat.incident > 0) {
            found = true
            const before = heat.reward
            const item = {
              x,
              z,
              reverse,
              i,
              contact: q.z,
              level: heat.level,
              points: heat.pedestrianHeat,
              reward: before,
            }
            keys.clear()
            for (let k = 0; k < 5; k++) drive(1 / 30)
            item.active = heat.active
            summary.push(item)
            break
          }
        }
        if (!found) summary.push({ x, z, reverse })
      }
      keys.clear()
      reset()
      const clear = heat.pedestrianHeat === 0 && heat.incident === 0
      heat.free = false
      pedestrianAlert(40)
      const isolated = heat.points === 0
      heat.free = true
      pedestrianAlert(40)
      crime(4)
      return { summary, clear, isolated, mixedReward: heat.reward, combo: heat.combo }
    })
    console.log(JSON.stringify(result), errors)
    assert.deepEqual(errors, [])
    assert(result.clear)
    assert(
      result.summary.some(
        (i) => i.reverse && i.active === 1 && i.level === 1 && i.points === 18 && i.reward === 0,
      ),
    )
    assert(result.isolated && result.mixedReward === 51 && result.combo === 1)
    assert(
      result.summary.some(
        (i) => !i.reverse && i.active === 2 && i.level === 2 && i.points === 55 && i.reward === 0,
      ),
    )
  } finally {
    await b.close()
  }
})()
