const { chromium } = require('playwright')
const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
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
    await p.waitForSelector('#displayRig canvas')
    const data = await p.evaluate(async () => {
      const src = (name) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + name + '.ts'))
          ?.name || '/src/' + name + '.ts'
      const { player, scene, renderer, cam, render } = await import(src('scene'))
      const { drive, keys, reset, state, pulse, traffic } = await import(src('drive'))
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
      const load = scene.getObjectByName('Quay load 0')
      const gate = scene.getObjectByName('Tideway customs')
      drive(1 / 30)
      data.street = snap()
      data.gate = gate.visible
      const bus = traffic[6]
      data.outerLane = [bus.root.visible, bus.root.position.x]
      const first = load.position.x
      for (let i = 0; i < 5; i++) snap()
      data.travel = load.position.x - first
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
      snap()
      data.dropStart = load.position.y
      for (let i = 0; i < 128; i++) {
        drive(1 / 30)
        if (i === 15) {
          snap()
          data.dropping = load.position.y
        }
      }
      data.fallen = [gantries[0].age, destruction.objects, snap()]
      data.floor = [load.visible, load.position.y]
      reset(false, 247, { x: 672, z: -30 })
      drive(0.033)
      snap()
      data.reloaded = load.position.y
      data.reset = gantries[0].age
      data.pulse = pulse()
      drive(0.033)
      data.rebroken = gantries[0].age
      // Put the outer-lane bus on the approach to the failed gantry.
      bus.root.position.z = -3
      bus.speed = 5
      drive(1 / 30)
      data.hazards = bus.root.userData.hazards
      for (let i = 0; i < 86; i++) drive(1 / 30)
      data.stopped = [bus.root.position.z, bus.speed]
      for (let i = 0; i < 127; i++) drive(1 / 30)
      data.cleared = !bus.root.userData.hazards && bus.speed > 0.5
      const { impactSite } = await import(src('crash'))
      reset(false, 247, { x: 697, z: 48 })
      state.flying = true
      state.target = 11
      for (let i = 0; i < 65; i++) drive(1 / 30)
      keys.add('KeyW')
      keys.add('ShiftLeft')
      for (let i = 0; i < 110 && !state.damage; i++) drive(1 / 30)
      data.cargo = [impactSite.kind, state.damage, q.toArray(), gantries[0].age]
      keys.clear()
      return data
    })
    console.log(JSON.stringify({ data, errors }))
    assert.deepEqual(errors, [])
    assert(Math.abs(data.start[0] - 642.55) < 0.1 && Math.abs(data.start[2] - 72) < 0.1)
    assert(data.beams.length === 3 && data.beams.every((count) => count > 0))
    assert(data.impact[0] > 0 && data.impact[1] >= 0 && data.fallen[0] >= 4)
    assert(data.gate && data.outerLane[0] && Math.abs(data.outerLane[1] - 647.55) < 0.01)
    assert(Math.abs(data.travel) > 0.01)
    assert(data.floor[0] && data.dropStart > data.dropping && data.dropping > data.floor[1])
    assert(Math.abs(data.floor[1] - 1.57) < 0.01 && data.reloaded > 5)
    assert(data.stopped[0] >= -6.74 && data.stopped[1] < 0.3)
    assert(data.hazards && data.cleared)
    assert(data.cargo[0] === 'Freight' && data.cargo[1] > 0 && data.cargo[3] >= 0)
    assert(data.reset === -1 && data.rebroken >= 0)
  } finally {
    await b.close()
  }
})()
