const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
const { chromium } = require('playwright')
const dir = process.env.CAPTURE_DIR || './'
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: false })
  try {
    for (const variant of ['after']) {
      const p = await b.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: false })
      const errors = []
      p.on('pageerror', (e) => errors.push(String(e)))
      p.on('console', (m) => {
        if (m.type() === 'warning') console.log(m.text().slice(0, 110))
        if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
      })
      p.on('console', (m) => {
        if (m.text().startsWith('IMPORT')) console.log(m.text())
      })
      await p.goto(TARGET_URL)
      await p.waitForSelector('#displayRig canvas', { timeout: 60000 })
      const photos = await p.evaluate(async () => {
        const src = (n) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
            ?.name || '/src/' + n + '.ts'
        const { scene, renderer, cam, render, worldTime } = await import(src('scene'))
        const { reset, drive } = await import(src('drive'))
        const { quality, resize } = await import(src('scene'))
        const { tickWeather } = await import(src('climate'))
        const { preset, selectWeather } = await import(src('forecast'))
        const out = {}
        quality.level = 3
        quality.cinema = true
        resize()
        selectWeather(preset(6, 23), false)
        for (const [key, x, z] of [
          ['street', 2.6, 31],
          ['crossing', 2.6, 21],
          ['front', -10, 48],
          ['cafe', 7, 24],
        ]) {
          reset(false, 247, { x, z })
          for (let i = 0; i < 35; i++) {
            tickWeather(1 / 30, 23, false)
            drive(1 / 30)
          }
          if (key === 'street')
            for (let i = 0; i < 22; i++) {
              render(1 / 30, 23, true, false, false, false)
              await new Promise((r) => setTimeout(r, 100))
            }
          worldTime.value = 7
          cam.fov = 56
          cam.updateProjectionMatrix()
          cam.position.set(x, 2.25, z + 6.7)
          cam.lookAt(x, 1.99, z - 14)
          cam.updateMatrixWorld()
          if (key === 'front' || key === 'cafe') {
            cam.fov = 72
            cam.updateProjectionMatrix()
            cam.position.set(x < 0 ? -12.91 : x, 1.65, z + 2)
            cam.lookAt(x < 0 ? -16 : 15, 1.59, z)
            cam.updateMatrixWorld()
          }
          for (let i = 0; i < 12; i++) render(1 / 30, 23, true, false, false, false)
          if (key === 'street') {
            const ctx = renderer.getContext(),
              ext = ctx.getExtension('EXT_disjoint_timer_query_webgl2')
            if (ext) {
              const timings = []
              for (let i = 0; i < 8; i++) {
                const q = ctx.createQuery()
                ctx.beginQuery(ext.TIME_ELAPSED_EXT, q)
                const t = performance.now()
                render(1 / 30, 23, true, false, false, false)
                const ms = performance.now() - t
                ctx.endQuery(ext.TIME_ELAPSED_EXT)
                ctx.flush()
                for (
                  let j = 0;
                  j < 60 && !ctx.getQueryParameter(q, ctx.QUERY_RESULT_AVAILABLE);
                  j++
                )
                  await new Promise((r) => setTimeout(r, 10))
                if (
                  ctx.getQueryParameter(q, ctx.QUERY_RESULT_AVAILABLE) &&
                  !ctx.getParameter(ext.GPU_DISJOINT_EXT)
                )
                  timings.push([ms, ctx.getQueryParameter(q, ctx.QUERY_RESULT) / 1e6])
                ctx.deleteQuery(q)
              }
              console.log('IMPORT timings ' + JSON.stringify(timings))
            }
          }
          renderer.info.autoReset = false
          renderer.info.reset()
          const start = performance.now()
          render(1 / 30, 23, true, false, false, false)
          const cpu = performance.now() - start
          renderer.info.autoReset = true
          const gl = renderer.getContext()
          const group = scene.getObjectByName('Kasumi imports')
          console.log(
            'IMPORT ' +
              JSON.stringify([
                cpu,
                renderer.info.render.calls,
                renderer.info.render.triangles,
                !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
                group.children.length,
                [...new Set(group.children.filter((m) => m.visible).map((m) => m.name))],
                scene.environment.image.width,
                renderer.info.memory,
                renderer.getContext().getError(),
              ]),
          )
          out[key] = renderer.domElement.toDataURL('image/jpeg', 0.96).split(',')[1]
          if (key === 'street') {
            if (
              new Set(group.children.filter((m) => m.visible).map((m) => m.name)).size !== 7 ||
              gl.getError()
            )
              throw Error('Missing model or GL error')
            const { ruins } = await import(src('demolition'))
            const check = () => group.children.some((m) => m.visible && m.name === 'arcade')
            ruins.set('-38:38', { kind: 'building', h: 30, x: -38, z: 38, id: '-38:38' })
            render(1 / 30, 23, true, false, false, false)
            if (check()) throw Error('Orphaned arcade')
            ruins.delete('-38:38')
            render(1 / 30, 23, true, false, false, false)
            if (!check()) throw Error('Arcade missing')
            quality.level = 1
            render(1 / 30, 23, true, false, false, false)
            if (group.visible) throw Error('Medium profile regression')
            quality.level = 3
          }
        }
        return out
      })
      for (const [k, v] of Object.entries(photos))
        require('fs').writeFileSync(dir + variant + '-' + k + '.jpg', Buffer.from(v, 'base64'))
      if (errors.length) throw Error(errors.join(' '))
      console.log(variant)
      await p.close()
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
