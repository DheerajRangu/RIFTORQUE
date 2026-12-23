const { chromium } = require('playwright')
const TARGET_URL = 'http://localhost:5196/'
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
      deviceScaleFactor: 2,
      viewport: { width: 854, height: 393 },
    })
    const errors = []
    p.setDefaultTimeout(85000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached' })
    await p.waitForTimeout(600)
    await p.tap('#pause')
    const data = await p.evaluate(async () => {
      const src = (name) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + name + '.ts'))
          ?.name || '/src/' + name + '.ts'
      const { player, renderer, cam, render } = await import(src('scene'))
      const { drive, keys, reset, state, pulse } = await import(src('drive'))
      const { gantries } = await import(src('bay'))
      const { destruction } = await import(src('demolition'))
      const q = player.root.position
      const info = renderer.info
      info.autoReset = false
      const data = { start: q.toArray(), beams: gantries.map((g) => g.beams.length) }
      const snap = () => {
        cam.position.set(q.x, q.y + 2.5, q.z + 7)
        cam.lookAt(q.x, q.y + 1, q.z - 4)
        cam.updateMatrixWorld()
        info.reset()
        render(0.033, 18.5, true, false, false, false)
        return [info.render.calls, info.render.triangles]
      }
      data.street = snap()
      function setup() {
        keys.clear()
        reset(false, 247, { x: 686, z: 48 })
        state.flying = true
        state.target = 18
        for (let i = 0; i < 65; i++) drive(1 / 30)
        keys.add('KeyW')
        keys.add('ShiftLeft')
      }
      setup()
      for (let i = 0; i < 100 && gantries[0].age < 0; i++) drive(1 / 30)
      data.impact = [state.damage, gantries[0].age, q.toArray()]
      keys.clear()
      for (let i = 0; i < 128; i++) drive(1 / 30)
      data.fallen = [gantries[0].age, destruction.objects, snap()]
      reset(false, 247, { x: 672, z: -30 })
      drive(0.033)
      data.reset = gantries[0].age
      data.pulse = pulse()
      drive(0.033)
      data.rebroken = gantries[0].age
      return data
    })
    console.log(JSON.stringify({ data, errors }))
    assert.deepEqual(errors, [])
    assert(Math.abs(data.start[0] - 642.55) < 0.1 && Math.abs(data.start[2] - 72) < 0.1)
    assert(data.beams.length === 3 && data.beams.every((count) => count > 0))
    assert(data.impact[0] > 0 && data.impact[1] >= 0 && data.fallen[0] >= 4)
    assert(data.reset === -1 && data.rebroken >= 0)
  } finally {
    await b.close()
  }
})()
