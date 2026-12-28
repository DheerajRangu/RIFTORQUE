const TARGET_URL = process.env.NEON_URL || 'http://127.0.0.1:5196/'
const { chromium } = require('playwright')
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
      deviceScaleFactor: 1.3,
      viewport: { width: 854, height: 393 },
    })
    const errors = []
    p.setDefaultTimeout(80000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 900))
    })
    await p.goto(TARGET_URL)
    await p.waitForSelector('#load', { state: 'detached' })
    // The launch deck already pauses the simulation. Wait until loading is
    // complete before stepping the physics directly inside the page.
    await p.waitForSelector('#displayRig canvas')
    await p.evaluate(() => {
      document.querySelector('#menu').style.display = 'none'
    })
    const result = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'

      const { looseDebris } = await import(src('debris'))
      const entry = performance.getEntriesByType('resource').find((e) => e.name.includes('rapier3d'))
      const { default: R } = await import(entry.name)
      const { scene, player } = await import(src('scene'))
      const group = scene.clone(false)
      const debris = looseDebris(group)
      const point = player.root.position.clone().set(0, 14, 0)
      const world = new R.World({ x: 0, y: -9.81, z: 0 })
      // Raised surface ensures contact is detected above the old height cutoff.
      world.createCollider(R.ColliderDesc.cuboid(40, 0.1, 40).setTranslation(0, 5.9, 0))
      let contacts = 0
      const stages = []
      for (const axis of ['x', 'z']) {
        debris.launch(world, point, 1, 0, 2)
        const bodies = []
        world.forEachRigidBody((b) => bodies.push(b))
        const slab = bodies.find((b) => b.mass() > 1)
        const bar = bodies.find((b) => b !== slab)
        bar.setTranslation({ x: 20, y: 7, z: 0 }, true)
        slab.setTranslation({ x: 0, y: 14, z: 0 }, true)
        slab.setLinvel({ x: 0, y: -15, z: 0 }, true)
        slab.setAngvel({ x: 0, y: 0, z: 0 }, true)
        const theta = 0.31
        slab.setRotation({ x: 0, y: 0, z: 0, w: Math.cos(theta), [axis]: Math.sin(theta) }, true)
        const total = slab.mass()
        for (let i = 0; i < 120 && world.bodies.len() === 2; i++) {
          world.step()
          debris.update(1 / 60, point, () => contacts++)
        }
        const children = []
        world.forEachRigidBody((b) => {
          if (b.handle !== bar.handle) children.push(b)
        })
        if (children.length !== 2) throw Error('expected two fragments')
        const mass = children.reduce((sum, b) => sum + b.mass(), 0)
        const v = children.map((b) => b.translation())
        stages.push({
          axis,
          massError: Math.abs(total - mass),
          difference: Math.abs(children[0].mass() - children[1].mass()),
          spanX: Math.abs(v[1].x - v[0].x),
          spanZ: Math.abs(v[1].z - v[0].z),
        })
        debris.clear()
      }
      const left = world.bodies.len()
      world.free()
      return { contacts, left, stages }
    })
    console.log(result)
    assert.deepEqual(errors, [])
    assert.equal(result.contacts, 2)
    assert.equal(result.left, 0)
    for (const step of result.stages) {
      assert.ok(step.massError < 0.0001)
      assert.ok(step.difference > 0.1)
      assert.ok(step.axis === 'x' ? step.spanZ > step.spanX : step.spanX > step.spanZ)
    }
  } finally {
    await b.close()
  }
})()
