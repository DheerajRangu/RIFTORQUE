const { chromium } = require('playwright')
const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 100,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  })
  try {
    const p = await b.newPage({
      viewport: { width: 960, height: 540 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1.25,
    })
    const errors = []
    p.on('pageerror', (e) => {
      console.log(e.message)
      errors.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(-800))
        errors.push(m.text())
      }
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached', timeout: 90000 })
    await p.waitForSelector('#displayRig canvas')
    console.log(
      await p.evaluate(async () => {
        const src = (n) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
            ?.name || '/src/' + n + '.ts'
        const m = (window.m = Object.assign(
          {},
          ...(await Promise.all(
            ['scene', 'drive', 'boroughs', 'climate', 'league', 'realms', 'signals', 'frontage', 'forecast'].map(
              (n) => import(src(n)),
            ),
          )),
        ))
        document.querySelector('#menu').style.display='none'
        document.querySelector('#hud').style.display = 'none'
        const gl = m.renderer.getContext(),
          ext = gl.getExtension('WEBGL_debug_renderer_info')
        return [
          gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
          m.renderer.domElement.width,
          m.renderer.domElement.height,
        ]
      }),
    )

    console.log(
      await p.evaluate(() => {
        const { reset, drive, traffic, centralLight, lightFor } = window.m
        reset(false, 247, { x: 2.55, z: 70 }, 0)
        let moved = new Set(),
          stopped = new Set(),
          departed = new Set()
        for (let i = 0; i < 900; i++) {
          drive(1 / 30)
          traffic.forEach((a, id) => {
            if (!a.root.visible) return
            const p = a.root.position,
              h = a.horizontal
            const ax = h ? p.z : p.x
            if (
              Math.min(
                Math.abs(Math.abs(ax - a.street) - 7.55),
                Math.abs(Math.abs(ax - a.street) - 2.5),
              ) > 0.01
            )
              throw Error('lane drift')
            if (a.speed > 3) moved.add(id)
            const k = (h ? p.x : p.z) * a.dir
            const signal = a.street === 0 && k < 0 && k >= -160 ? centralLight(h) : lightFor(h)
            if (signal === 'red' && a.speed < 0.1 && a.root.userData.braking) stopped.add(id)
            if (stopped.has(id) && a.speed > 3 && signal === 'green') departed.add(id)
          })
        }
        if (!(moved.size && stopped.size && departed.size))
          throw Error([moved.size, stopped.size, departed.size].join(','))
        return { moved: moved.size, stopped: stopped.size, departed: departed.size }
      }),
    )
    console.log(
      await p.evaluate(() => {
        const { reset, drive, clearView, player, brakingDistance, air, weather } = window.m
        reset(false, 247, { x: 80, z: -9 })
        drive(1 / 30)
        const probe = player.root.position.clone()
        probe.set(80, 2, -19)
        clearView(probe)
        const wall = probe.z
        probe.set(80, 2, -1)
        clearView(probe)
        // The intact shop at (80, -38) projects front metres toward the street.
        const clearance = wall - (-38 + window.m.front)
        if (!(clearance > 0.25 && clearance < 0.32) || probe.z !== -1)
          throw Error('Camera clearance ' + wall + ' / ' + probe.z)
        weather.physics = 2
        Object.assign(air, { wet: 0, standing: 0, locked: false, map: 0, cover: false })
        const dry = brakingDistance(30)
        air.wet = 1
        const rain = brakingDistance(30)
        if (!(rain > dry && dry > 0)) throw Error('No wet grip penalty')
        return { wall, open: probe.z, dry, rain }
      }),
    )
    if (errors.length) throw Error('traffic error')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
