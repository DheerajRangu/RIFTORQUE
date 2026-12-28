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
      // test does not intercept resources
      p.on('console', (m) => {
        if (m.text().startsWith('IMPORT')) console.log(m.text())
      })
      await p.addInitScript(() => localStorage.setItem('riftorque.rt017.body', 'concept'))
      await p.addInitScript(() =>
        localStorage.setItem(
          'neon.city.preferences',
          JSON.stringify({ graphics: 3, cinema: true }),
        ),
      )
      await p.goto(TARGET_URL)
      await p.waitForSelector('#displayRig canvas', { timeout: 60000 })
      await p.waitForSelector('#load', { state: 'detached', timeout: 25000 })
      const photos = await p.evaluate(async () => {
        const src = (n) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
            ?.name || '/src/' + n + '.ts'
        const { scene, renderer, cam, render, worldTime } = await import(src('scene'))
        const { reset, drive } = await import(src('drive'))
        const { player } = await import(src('scene'))
        const { repair } = await import(src('drive'))
        const { impactSite, collide } = await import(src('crash'))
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
          ['car', 2.6, 31],
          ['walker', 2.6, 21],
          ['tree', 2.6, 31],
          ['tower', 2.6, 31],
          ['dining', 2.6, 31],
          ['road', 2.6, 31],
          ['inside', 2.6, 31],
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
          const views = {
            inside: [14.55, 6.76, 21.4, 15.55, 6.48, 24.5, 80],
            car: [5.4, 1.42, 35.4, 2.6, 0.72, 31, 43],
            walker: [5, 1.38, 14, 1, 1.2, 8, 37],
            tree: [6, 3, 30, 12.5, 3.6, 24, 53],
            tower: [3, 5, 25, -21, 16, -22, 55],
            dining: [13.7, 6.8, 22, 15.35, 6.65, 23.6, 74],
            road: [5.9, 0.42, 29, 5, 0.05, 24, 47],
          }
          if (views[key]) {
            const [a, b, c, d, e, f, g] = views[key]
            cam.position.set(a, b, c)
            cam.lookAt(d, e, f)
            cam.fov = g
            cam.updateProjectionMatrix()
            cam.updateMatrixWorld()
          }
          for (let i = 0; i < 12; i++) render(1 / 30, 23, true, false, false, false)
          const group = scene.getObjectByName('Kasumi imports')
          console.log(
            'IMPORT ' +
              JSON.stringify([
                player.shell.name,
                scene.children.filter((c) => c.name === 'Kasumi commuter' && c.visible).length,
                [...new Set(group.children.filter((m) => m.visible).map((m) => m.name))],
                scene.environment.image.width,
                renderer.info.memory,
                renderer.getContext().getError(),
              ]),
          )
          out[key] = renderer.domElement.toDataURL('image/jpeg', 0.96).split(',')[1]
        }
        const body = player.shell.children.find((m) => m.material === player.paint)
        const pos = body.geometry.attributes.position,
          orig = pos.array.slice()
        const w = player.wheels[0],
          angle = w.rotation.x
        player.pose(32, 0.7, 1, true, 4, 0.1, true)
        if (
          !player.wings.every((w) => w.visible) ||
          w.rotation.x === angle ||
          !player.thrusters.every((t) => t.visible)
        )
          throw Error('Flight or wheel motion')
        player.pose(32, 0.7, 0, false, 5, 0.1, true)
        if (!w.rotation.y || player.wings.some((w) => w.visible)) throw Error('Steering or folding')
        impactSite.point.copy(player.root.position)
        impactSite.point.z += 2
        impactSite.point.y += 0.7
        impactSite.side = 0
        collide(0, 0, 1, 42)
        if (!orig.some((v, i) => v !== pos.array[i])) throw Error('No deformation')
        repair()
        if (!orig.every((v, i) => v === pos.array[i])) throw Error('Repair failed')
        console.log('IMPORT flight wheels steering crash repair passed')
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
