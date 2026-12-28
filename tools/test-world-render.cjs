// Run against the local Vite server with Playwright. Pass --mobile for touch and compact shading.
const { chromium } = require('playwright')
const touch = process.argv.includes('--mobile')

async function test() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: touch, hasTouch: touch,
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
      if (m.text().startsWith('World ')) console.log(m.text())
    })
    await page.goto(process.env.NEON_URL || 'http://127.0.0.1:5196/')
    await page.waitForSelector('#displayRig canvas', { timeout: 60000 })
    await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
    await page.evaluate(async mobile => {
      const src = name => performance.getEntriesByType('resource')
        .find(e => e.name.includes('/src/' + name + '.ts'))?.name || '/src/' + name + '.ts'
      const { scene, renderer, cam, render, player, quality, resize } = await import(src('scene'))
      const { reset, drive, keys, state } = await import(src('drive'))
      const { tickWeather } = await import(src('climate'))
      const { spawnFor } = await import(src('league'))
      const { themeFor } = await import(src('realms'))
      quality.level = mobile ? 1 : 3
      quality.cinema = !mobile
      resize()
      for (let map = 0; map < 15; map++) {
        const start = map ? spawnFor(map) : { x: 2.55, z: 48 }
        const hour = themeFor(map)?.hour ?? 19
        keys.clear()
        reset(false, 247, start, map, -1, false)
        keys.add('KeyW')
        for (let j = 0; j < 6; j++) {
          tickWeather(1 / 30, hour, false)
          drive(1 / 30)
          const c = player.root.position
          cam.position.set(c.x + .3, c.y + 2.1, c.z + 7.2)
          cam.lookAt(c.x, c.y + .88, c.z - 1.6)
          cam.updateMatrixWorld()
          render(1 / 30, hour, true, false, false, false, state.speed)
        }
        const error = renderer.getContext().getError()
        if (error) throw Error('World ' + map + ' WebGL ' + error)
        scene.traverseVisible(o => {
          if (o.isInstancedMesh && o.count > o.instanceMatrix.count)
            throw Error('World ' + map + ' overflow ' + o.geometry.type)
        })
        console.log('World ' + map + ' passed')
      }
    }, touch)
    if (errors.length) throw Error(errors.join('\n'))
  } finally {
    await browser.close()
  }
}
test().catch(e => { console.error(e); process.exitCode = 1 })
