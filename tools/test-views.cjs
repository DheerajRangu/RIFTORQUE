const { chromium } = require('playwright'),
  fs = require('fs')
const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/',
  label = process.argv.includes('--before') ? 'before' : 'after',
  ids = [10, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 24, 20, 15, 19, 23, 28]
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
    await p.tap('#pause')
    console.log(
      await p.evaluate(async () => {
        const src = (n) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
            ?.name || '/src/' + n + '.ts'
        const m = (window.m = Object.assign(
          {},
          ...(await Promise.all(
            ['scene', 'drive', 'boroughs', 'climate', 'league', 'realms'].map((n) => import(src(n))),
          )),
        ))
        document.querySelector('#menu').close()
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
    let results = []
    for (const id of ids) {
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
          tickWeather(1 / 30, hour, !!world)
          const p = player.root.position
          cam.position.set(p.x, p.y + 2.96, p.z + 7)
          cam.lookAt(p.x, p.y + 1.02, p.z - 4)
          cam.fov = 51
          cam.updateProjectionMatrix()
          render(1 / 30, hour, false, false, false, false)
        }
        for (let i = 0; i < 6; i++) {
          await frame()
          draw()
        }
        const pos = cam.position.toArray()
        await frame()
        draw()
        return {
          id,
          pos,
          tri: r.info.render.triangles,
          tex: r.info.memory.textures,
          geo: r.info.memory.geometries,
        }
      }, id)
      await p.screenshot({ path: '/tmp/live-' + label + id + '.jpg', quality: 94 })
      results.push(data)
      console.log(JSON.stringify(data))
      fs.writeFileSync('/tmp/neon-' + label + '.json', JSON.stringify(results, null, 2))
      if (errors.length) throw Error('render error')
    }
    if (label === 'after') {
      const baseline = JSON.parse(
        fs.readFileSync(
          require('node:path').resolve(__dirname, '../City-Update/comparison/cameras.json'),
          'utf8',
        ),
      )
      for (const { id, pos } of results) require('node:assert/strict').deepEqual(pos, baseline[id])
      console.log('All 21 cameras matched')
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
