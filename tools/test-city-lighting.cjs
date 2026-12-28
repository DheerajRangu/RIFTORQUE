const { chromium } = require('playwright')
const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await b.newPage({
      viewport: { width: 960, height: 540 },
      isMobile: true,
      hasTouch: true,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID_OPERATION')) errors.push(m.text().slice(0, 900))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#displayRig canvas', { timeout: 65000 })
    const shots = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { player, cam, scene, renderer, render } = await import(src('scene'))
      const { drive, reset } = await import(src('drive'))
      const { air, selectWeather, preset } = await import(src('forecast'))
      const { tickWeather } = await import(src('climate'))
      const checks = []
      const back = [2.55, 2.6, 45],
        cross = [2.55, 1, 16]
      reset(false, 247, { x: 2.55, z: 38 })
      const { climate } = await import(src('climate'))
      const { quality, resize } = await import(src('scene'))

      const ok = (test, msg) => {
        if (!test) throw Error(msg)
      }
      const draw = renderer.render
      let mirror = null,
        casts = 0
      renderer.render = function (world, camera) {
        if (
          camera.isPerspectiveCamera &&
          camera.position.y < 0 &&
          camera.layers.mask === 32 &&
          !this.getRenderTarget()?.isWebGLCubeRenderTarget
        )
          mirror = camera
        if (camera.isOrthographicCamera && world.overrideMaterial) casts++
        return draw.call(this, world, camera)
      }
      for (const presetIndex of [4,0,1,2,3]) {
        const level = Math.min(presetIndex,3)
        quality.cinema = presetIndex === 4
        quality.level = level
        resize()
        let count = 0
        for (const [id, hour, ref] of [
          [6, 23, 1],
          [1, 12, 1],
          [7, 19.2, 1],
          [10, 6, 0],
        ]) {
          const wx = { ...preset(id, hour), reflection: ref }
          selectWeather(wx, false)
          Object.assign(air, wx)
          tickWeather(1 / 30, hour, false)
          drive(1 / 30)
          cam.position.set(...back)
          cam.lookAt(...cross)
          cam.rotateZ(0.24)
          cam.updateMatrixWorld()
          mirror = null
          casts = 0
          render(1 / 30, hour, air.rain > 0.1, false, false, false)
          ok(!!mirror === !!ref, 'reflection setting ' + level + ' ' + id)
          if (mirror) {
            mirror.updateMatrixWorld()
            cam.updateMatrixWorld()
            const sample = cam.position.clone().set(6, 0, 21)
            const a = sample.clone().project(cam),
              b = sample.clone().project(mirror)
            ok(
              Math.abs(a.x - b.x) < 0.0001 && Math.abs(a.y + b.y) < 0.0001,
              'reflection tilt ' + JSON.stringify({ a, b }),
            )
          }
          if (hour === 12) ok(casts === +(level > 0), 'sun pass count ' + level)
          if (hour === 23) ok(!casts, 'midnight shadow pass')
          ok(Math.abs(scene.fog.density - climate.cityDensity.value) < 0.00001, 'fog alignment')
          ok(renderer.getContext().getError() === 0, 'WebGL error')
          count++
        }
        checks.push({ level: presetIndex, count })
      }
      return checks
    })
    await p.close()
    console.log(shots, errors)
    if (errors.length) throw Error('Chrome errors')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
