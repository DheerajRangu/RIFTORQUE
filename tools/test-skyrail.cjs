const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: false })
  try {
    const p = await b.newPage({
      viewport: { width: 1152, height: 648 },
      isMobile: true,
      hasTouch: true,
    })
    p.on('pageerror', (e) => console.log(String(e).slice(0, 350)))
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 350))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#displayRig canvas', { timeout: 80000 })
    const pics = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { player, scene, renderer, cam, render } = await import(src('scene'))
      const { reset, drive, keys, state, steering } = await import(src('drive'))
      const runs = []
      for (const [x, z, yaw, dist] of [
        [-465, -317.5, -Math.PI / 2, 290],
        [-175, -322.5, Math.PI / 2, 290],
        [-317.45, -305, 0, 65],
        [-465, -312.45, -Math.PI / 2, 290],
      ]) {
        reset(false, 247, { x, z, yaw })
        steering.circuit = true
        keys.add('KeyW')
        let peak = 0
        const pos = player.root.position
        for (let i = 0; i < 500; i++) {
          drive(1 / 30)
          peak = Math.max(peak, pos.y)
          if (Math.hypot(x - pos.x, z - pos.z) >= dist) break
        }
        keys.clear()
        runs.push({
          peak,
          end: pos.toArray(),
          damage: state.damage,
          passed: Math.hypot(x - pos.x, z - pos.z) >= dist,
        })
      }
      return runs
    })
    console.log(pics)
    if (
      !pics.every(
        (r, i) =>
          r.passed &&
          r.damage === 0 &&
          Math.abs(r.peak - (i < 2 ? 7.4 : 0)) < 0.15 &&
          r.end[1] < 0.12,
      )
    )
      throw Error('SkyRail clearance')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
