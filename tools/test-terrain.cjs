// Run against a Vite dev server via NEON_URL. Exercise the actual world generator,
// link roads and compiled WebGL materials, including alternate quality settings.
const { chromium } = require('playwright')
const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/',
  ids = [10, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 24, 20, 15, 19, 23, 28]
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 10,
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
            [
              'scene',
              'drive',
              'boroughs',
              'climate',
              'league',
              'realms',
              'outlands',
              'mars-rail',
              'climate-detail',
            ].map((n) => import(src(n))),
          )),
        ))
        document.querySelector('#menu').style.display = 'none'
        m.quality.level = Number(new URL(location.href).searchParams.get('q') || 1)
        m.resize()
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
    for (const [index, id] of [...ids, 0, 1, 10].entries()) {
      const extra = index - ids.length
      if (extra >= 0)
        await p.evaluate((level) => {
          m.quality.level = level
          m.resize()
        }, [0, 2, 3][extra])
      const data = await p.evaluate(async (id) => {
        const {
          renderer: r,
          cam,
          render,
          drive,
          tickWeather,
          reset,
          themeFor,
          spawnFor,
          player,
          boroughs,
        } = window.m
        const world = id > 14 ? 0 : id,
          spawn = id > 14 ? boroughs[id - 15].spawn : world ? spawnFor(world) : { x: 2.55, z: 70 }
        const hour = themeFor(world)?.hour ?? (world ? 15 : 18.5)
        reset(false, 247, spawn, world)
        const frame = () => new Promise((res) => requestAnimationFrame(res))
        function draw() {
          drive(1 / 30)
          tickWeather(1 / 30, hour, !!world, world)
          const p = player.root.position
          cam.position.set(p.x, p.y + 2.96, p.z + 7)
          cam.lookAt(p.x, p.y + 1.02, p.z - 4)
          cam.fov = 51
          cam.updateProjectionMatrix()
          render(1 / 30, hour, false, false, false, false)
        }
        for (let i = 0; i < 15; i++) {
          await frame()
          draw()
        }
        if (world) {
          for (const layer of [0, 1]) {
            const seam = m.ridgeHeight(world, 0, layer) - m.ridgeHeight(world, Math.PI * 2, layer)
            if (!(Math.abs(seam) < 1e-6)) throw Error('Open horizon seam ' + world)
          }
        }
        let clearance = {}
        if (world > 1) {
          const sites = m.obstacles.filter((o) => o.waystation)
          const path = m.routeFor(world),
            link = m.linkFor(world)
          function gap(o, pts) {
            let d = Infinity
            for (let i = 1; i < pts.length; i++) {
              const a = pts[i - 1],
                b = pts[i],
                dx = b.x - a.x,
                dz = b.z - a.z
              const t = Math.min(
                1,
                Math.max(0, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz)),
              )
              d = Math.min(d, Math.hypot(o.x - a.x - t * dx, o.z - a.z - t * dz) - o.r)
            }
            return d
          }
          const min = Math.min(...sites.map((o) => Math.min(gap(o, path), gap(o, link))))
          if (
            !sites.length ||
            !(min > 14) ||
            (world === 10 && sites.some((o) => Math.abs(o.z - m.railZ) < 12))
          )
            throw Error('Bad waystations ' + world + ' ' + min)
          clearance = { sites: sites.length, min }
        }
        const pos = cam.position.toArray()
        await frame()
        draw()
        return {
          id,
          ...clearance,
          pos,
          heap: performance.memory.usedJSHeapSize,

          tex: r.info.memory.textures,
          geo: r.info.memory.geometries,
        }
      }, id)
      console.log(JSON.stringify(data))
      if (errors.length) throw Error('render error')
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
