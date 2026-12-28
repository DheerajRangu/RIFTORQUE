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
    // The launch deck already pauses the simulation. Wait until loading is
    // complete before stepping the physics directly inside the page.
    await p.waitForSelector('#displayRig canvas')
    await p.evaluate(() => { document.querySelector('#menu').style.display = 'none' })
    const result = await p.evaluate(async (capture) => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { player, renderer, cam, render } = await import(src('scene'))
      const { garage } = await import(src('garage'))
      const { drive, keys, state, reset, activate } = await import(src('drive'))
      const { impactSite } = await import(src('crash'))
      const { stress, destruction } = await import(src('demolition'))
      const { brokenWindows } = await import(src('frontage'))
      const q = player.root.position
      const images = {}
      const summary = {}
      function snap(name, x, y, z, tx, ty, tz) {
        if (!capture) return
        cam.position.set(x, y, z)
        cam.lookAt(tx, ty, tz)
        cam.updateMatrixWorld()
        renderer.info.autoReset = false
        renderer.info.reset()
        render(0.033, 18.5, true, false, false, false)
        images[name] = renderer.domElement.toDataURL('image/jpeg', 0.93).split(',')[1]
        summary[name] = renderer.info.render.triangles
      }
      function run(name, x, z, yaw, air, boost) {
        keys.clear()
        reset(false, 247, { x, z, altitude: name === 'port' ? 22 : undefined })
        state.yaw = yaw
        if (air) {
          state.flying = true
          state.target = 22
          for (let i = 0; i < 80; i++) drive(1 / 30)
        }
        if (name === 'head') snap('shop', 69, 2.3, -3, 81, 3, -17)
        if (name === 'air') snap('towers', 130, 37, 20, 68, 27, -79)
        if (name === 'guard') {
          garage.selected = 2
          activate()
        }
        keys.add('KeyW')
        if (boost) keys.add('ShiftLeft')
        let first = 0,
          prev = 0,
          hits = [],
          min = 100
        for (let i = 1; i < 140; i++) {
          drive(1 / 30)
          min = Math.min(min, q.z)
          if (state.damage > prev) {
            if (!first) first = i
            hits.push([i, impactSite.kind, impactSite.speed, +state.damage.toFixed(2), +q.z.toFixed(2)])
            prev = state.damage
            if (name === 'head') snap('hit' + hits.length, 75.4, 1.82, -12, 80, 1.54, -16)
          }
          if (first && i === first + 8) {
            keys.clear()
            if (name === 'head') snap('rebound', 74.1, 1.62, -12.6, 80, 1.39, -16)
          }
          if (first && i > first + 18) break
        }
        summary[name] = {
          hits,
          min,
          yaw: state.yaw,
          panes: [...brokenWindows],
          stress: [...stress],
          towers: destruction.towers,
        }
      }
      run('head', 80, 5, 0, false, false)
      run('glance', 117, -5, 1.29, false, false)
      run('air', 80, 5, 0, true, false)
      // No render between reset and collision. The quay must be solid even
      // before the waterfront has issued its first draw.
      run('port', 758, -50, 0, true, false)
      run('ram', 80, 5, 0, false, true)
      run('guard', 80, 5, 0, false, true)
      garage.selected = 0
      keys.clear()
      reset()
      summary.restored = brokenWindows.size === 0 && stress.size === 0 && destruction.towers === 0
      return { images, summary }
    }, process.argv.includes('--capture'))
    for (const [name, img] of Object.entries(result.images))
      require('node:fs').writeFileSync(
        require('node:path').join(require('node:os').tmpdir(), 'brick-' + name + '.jpg'),
        Buffer.from(img, 'base64'),
      )
    console.log(JSON.stringify(result.summary))
    console.log(errors)
    assert.deepEqual(errors, [])
    const { head, glance, air, port, ram, guard, restored } = result.summary
    assert.deepEqual(
      head.hits.map((h) => h[1]),
      ['Glass breach', 'Shop interior'],
    )
    assert(
      head.hits[0][2] > head.hits[1][2] && head.hits[0][4] - head.hits[1][4] > 2 && head.towers === 0,
    )
    assert.deepEqual(head.panes, [['80:-38', [16, 0, 0, 0]]])
    assert(
      glance.hits.length > 0 &&
        glance.panes.length === 0 &&
        glance.stress[0][1] === 0 &&
        glance.yaw > 1.29,
    )
    assert(air.hits[0][1] === 'Tower' && air.towers === 0 && air.panes.length === 0)
    assert(port.hits[0]?.[1] === 'Tower' && port.stress.some(([id]) => id === 'port:office'))
    assert(ram.hits[1][3] > head.hits[1][3] && ram.towers === 0)
    assert(guard.towers === 1 && guard.hits.some((h) => h[1] === 'Breakthrough'))
    assert(restored)
  } finally {
    await b.close()
  }
})()
