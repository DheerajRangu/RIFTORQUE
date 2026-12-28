const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict')
const TARGET_URL =
  process.env.NEON_URL ||
  require('node:url').pathToFileURL(require('node:path').resolve('NEON-VELOCITY.html')).href
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    slowMo: 10,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({
      viewport: { width: 960, height: 540 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1.25,
    })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(-800))
      }
    })
    await p.addInitScript(() => {
      localStorage.setItem(
        'neon.city.garage.1',
        JSON.stringify({ worlds: Array.from({ length: 15 }, (_, i) => i), credits: 20000 }),
      )
      window.streamCosts = []
      window.citySteps = 0
      window.__cityStreamProbe = (cost, x, z) => {
        window.citySteps++
        if (window.track && cost > 3)
          window.streamCosts.push({ ms: +cost.toFixed(1), x: +x.toFixed(0), z: +z.toFixed(0) })
      }
      window.__driveProbe = (renderer, main) => {
        // Three counts indexed and non-indexed draws including instances. Each
        // render resets these counters. Read them before the next pass starts.
        let passes = []
        const render = renderer.render
        renderer.render = function (scene, camera) {
          const target = this.getRenderTarget()
          render.call(this, scene, camera)
          if (!window.track) return
          const kind =
            camera === main
              ? 'main'
              : target?.isWebGLCubeRenderTarget
                ? 'probe'
                : camera.isOrthographicCamera && !!scene.overrideMaterial
                  ? 'shadow'
                  : camera.isPerspectiveCamera && camera.position.y < 0
                    ? 'mirror'
                    : camera.isPerspectiveCamera
                      ? 'secondary'
                      : 'post'
          const { calls, triangles } = this.info.render
          passes.push({ kind, calls, triangles })
        }
        return (x, z, level) => {
          if (!window.track) return
          window.stamps.push({
            time: performance.now(), x, z, level, passes, programs: renderer.info.programs.length,
          })
          passes = []
        }
      }
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 90000 })
    const tap = (k) => p.tap('#' + k, { timeout: 15000 })
    const run = []
    for (const [id, level] of [
      [0, 'Medium'],
      [10, 'Medium'],
      [14, 'Medium'],
      [5, 'High'],
    ]) {
      if (id && (process.env.CITY_ONLY || process.env.CAMERA_RUN)) break
      if (!id) {
        await tap('resume')
        await tap('pause')
        await p.locator('.dock button').filter({ hasText: 'Worlds' }).tap()
        await tap('travel')
        await tap('districtTab')
        await tap('fast')
        await p.evaluate(() => { window.citySteps = 0 })
        await p.locator('#metroPorts button').first().tap()
      }
      if (id) {
        await tap('pause')
        if (level === 'High') {
          await tap('deckPrefs')
          await tap('quality')
        }
        await p.locator('.dock button').filter({ hasText: 'Worlds' }).tap()
        await tap('worldMenu')
        await tap('region' + Math.floor(id / 3))
        await tap('world' + id)
        await tap('travelWorld')
      }
      await p.waitForSelector('#menu', { state: 'hidden' })
      await p.waitForTimeout(1700)
      const district = await p.textContent('#district')
      if (!id) assert(await p.evaluate(() => window.citySteps > 0), 'City failed to stream after travel')
      await p.evaluate(() => {
        window.track = true
        window.citySteps = 0
        window.stamps = []
        window.streamCosts = []
      })
      await p.keyboard.down('w')
      if (process.env.CAMERA_RUN) {
        // Cycle through all five views before returning to chase.
        for (const delay of [6100, 4200, 4300, 4000, 4200]) {
          await p.waitForTimeout(delay)
          await p.keyboard.press('c')
        }
        await p.waitForTimeout(6200)
      } else await p.waitForTimeout(process.env.STREAM_RUN ? 20000 : 5200)
      await p.keyboard.up('w')
      await p.waitForTimeout(1000)
      const metrics = await p.evaluate(() => {
        window.track = false
        const stamps = window.stamps,
          frames = stamps.length - 1
        if (frames < 2) throw Error('No completed drive frames')
        const first = stamps[0],
          last = stamps.at(-1)
        const passes = {}
        for (const f of stamps) {
          const counts = {}
          for (const { kind, calls, triangles } of f.passes) {
            const key = kind + (counts[kind] = (counts[kind] || 0) + 1)
            const pass = (passes[key] ||= { frames: 0, calls: 0, triangles: 0 })
            pass.frames++
            pass.calls += calls
            pass.triangles += triangles
          }
        }
        for (const p of Object.values(passes)) {
          p.calls = Math.round(p.calls / p.frames)
          p.triangles = Math.round(p.triangles / p.frames)
        }
        const dt = stamps
          .slice(1)
          .map((t, i) => t.time - stamps[i].time)
          .sort((a, b) => a - b)
        const s = (last.time - first.time) * 0.001
        const c = document.querySelector('body > canvas')
        return {
          frames,
          passes,
          levelIndex: last.level,
          start: [first.x, first.z],
          end: [last.x, last.z],
          moved: Math.round(Math.hypot(last.x - first.x, last.z - first.z)),
          // Net program growth pinpoints shader variants missed by warmup.
          programGrowth: stamps.slice(1).flatMap((f, i) =>
            f.programs > stamps[i].programs
              ? [{ z: Math.round(f.z), added: f.programs - stamps[i].programs }]
              : [],
          ),
          worst_ms: +dt.at(-1).toFixed(1),
          streamCosts: window.streamCosts,
          streamSteps: window.citySteps,
          hitches: stamps.slice(1).flatMap((f, i) =>
            f.time - stamps[i].time > 80
              ? [
                  {
                    elapsed_ms: Math.round(f.time - first.time),
                    duration_ms: Math.round(f.time - stamps[i].time),
                    z: Math.round(f.z),
                    passes: f.passes.map((p) => p.kind),
                  },
                ]
              : [],
          ),
          stalls100: dt.filter((t) => t > 100).length,
          seconds: +s.toFixed(2),
          fps: +(frames / s).toFixed(1),
          p95_ms: +dt[Math.floor(0.95 * dt.length)].toFixed(1),
          heap_MiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
          meter: document.querySelector('#frameRate').textContent,
          width: c.width,
          height: c.height,
        }
      })
      console.log(id, district, metrics)
      if (!id) assert(Math.hypot(metrics.start[0] - 2.55, metrics.start[1] - 38) < 3)
      assert(metrics.moved > 1 && metrics.passes.main1?.calls > 0)
      if (!id && metrics.moved > 160) assert(metrics.streamSteps > 0, 'No blocks loaded during drive')
      assert.equal(metrics.levelIndex, ['Low', 'Medium', 'High', 'Ultra'].indexOf(level))
      run.push({ id, district, level, ...metrics })
      fs.writeFileSync('/tmp/neon-performance.json', JSON.stringify(run, null, 2))
      await p.screenshot({ path: '/tmp/live-road' + id + '.jpg', quality: 93 })
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
