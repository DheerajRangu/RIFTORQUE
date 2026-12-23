const { chromium } = require('playwright'),
  fs = require('fs')
// Use a local Vite server to access the live simulation modules for camera placement.
const output = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'neon-views-'))
console.log('Gameplay captures in', output)
const TARGET_URL = 'http://127.0.0.1:5237/',
  label = 'horizon',
  ids = Array.from({ length: 15 }, (_, i) => i)
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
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
    await p.waitForSelector('#menu[open]')
    console.log(
      await p.evaluate(async () => {
        const src = (n) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
            ?.name || '/src/' + n + '.ts'
        const m = (window.m = Object.assign(
          {},
          ...(await Promise.all(
            ['scene', 'drive', 'boroughs', 'climate', 'league', 'realms', 'crash'].map(
              (n) => import(src(n)),
            ),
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
          state,
          keys,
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
        if (!id) {
          const geo = player.shell.children.find((o) => o.isMesh).geometry.attributes.position
          m.restore()
          const rest = geo.array.slice()
          m.impactSite.point.copy(player.root.position)
          m.impactSite.point.y += 0.6
          m.impactSite.point.z += 2.1
          for (let k = 0; k < 5; k++) m.collide(0, 0, 1, 48)
          const shift = rest.reduce((a, v, i) => Math.max(a, Math.abs(geo.array[i] - v)), 0)
          m.restore()
          if (!(shift > 0.01 && shift <= 0.8) || rest.some((v, i) => geo.array[i] !== v))
            throw Error('damage failed ' + shift)
          console.log('restoration OK', shift)
        }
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
      await p.screenshot({ path: output + '/live-' + label + id + '.jpg', quality: 94 })
      if ([0, 10, 14, 5].includes(id))
        Object.assign(
          data,
          await p.evaluate(async () => {
            const { renderer: r, cam, render, drive, state, keys, player } = window.m
            const t = performance.now()
            let frames = 0
            keys.add('KeyW')
            while (performance.now() - t < 3000) {
              await new Promise((res) => requestAnimationFrame(res))
              drive(1 / 30)
              const p = player.root.position
              cam.position.set(p.x, p.y + 2.96, p.z + 7)
              cam.lookAt(p.x, p.y + 1.02, p.z - 4)
              render(1 / 30, 15, false, false, false, false)
              frames++
            }
            keys.clear()
            return {
              fps: +((1000 * frames) / (performance.now() - t)).toFixed(1),
              heap: Math.round(performance.memory.usedJSHeapSize / 1048576),
              speed: state.speed,
            }
          }),
        )
      results.push(data)
      console.log(JSON.stringify(data))
      fs.writeFileSync(output + '/neon-' + label + '.json', JSON.stringify(results, null, 2))
      if (errors.length) throw Error('render error')
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
