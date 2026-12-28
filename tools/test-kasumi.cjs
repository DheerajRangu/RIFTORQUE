// Run against Vite so that this can exercise the live damage and visibility state.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const p = await browser.newPage({
      viewport: { width: 960, height: 540 },
      isMobile: !process.env.DESKTOP,
      hasTouch: !process.env.DESKTOP,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-400))
    })
    await p.goto(process.env.NEON_URL || 'http://127.0.0.1:5196/')
    await p.waitForSelector('#displayRig canvas', { timeout: 90000 })
    const result = await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { cam, render, scene, player } = await import(src('scene'))
      const { drive, reset, keys, state, clearView } = await import(src('drive'))
      const { impactSite } = await import(src('crash'))
      const { brokenWindows } = await import(src('frontage'))
      const { stationTerrace } = await import(src('blocks'))
      const { portStart } = await import(src('geography'))
      const { collapse, lot, ruins } = await import(src('demolition'))
      const { skins } = await import(src('collapse'))
      const { expressX } = await import(src('kasumi-market'))
      const { arcades } = await import(src('kasumi-station'))
      const east = scene.getObjectByName('Kasumi night market')
      const west = scene.getObjectByName('Central concourse')
      const express = scene.getObjectByName('Station express')
      const gardens = scene.getObjectByName('Kasumi street gardens')
      const petals = scene.getObjectByName('Kasumi fallen blossom')
      function draw() {
        cam.position.copy(player.root.position)
        cam.position.z += 6
        cam.position.y += 3
        cam.lookAt(player.root.position)
        render(1 / 30, 18.5, true, false, false, false)
        return [west.visible, east.visible, express.visible, ...arcades.value.toArray()]
      }
      reset(false, 247, { x: 2.55, z: 38 })
      const initial = draw()
      if (!gardens.count || !petals.count) throw Error('Missing near street detail')
      const track = express.position.x
      for (let i = 0; i < 4; i++) draw()
      const delta = (express.position.x - track + 112) % 112
      if (Math.abs(delta - (expressX(4 / 30) - expressX(0))) > 0.001) throw Error('Express timing drift')
      // The station is independent of streamed buildings. A visible train
      // alone can still leave the entire surrounding city empty.
      function checkBlock(x, z) {
        const id = x + ':' + z
        for (let i = 0; i < 16 && !skins.has(id); i++) draw()
        if (!skins.has(id)) throw Error('Missing streamed building at ' + id)
      }
      checkBlock(38, 38)
      collapse(lot(38, 38, 60))
      const hit = draw()
      keys.add('KeyW')
      let maxDistance = 0
      // Allow for traffic delays on the approach to the second junction.
      for (let i = 0; i < 30 * 24; i++) {
        drive(1 / 30)
        if (i % 20 === 0) draw()
        maxDistance = Math.max(maxDistance, 38 - player.root.position.z)
        if (maxDistance > 340) break
      }
      keys.clear()
      const far = draw()
      if (gardens.visible || petals.visible) throw Error('Distant street detail still active')
      checkBlock(38, -282)
      const pos = player.root.position.clone()
      // Revisit the block without resetting its destruction registry.
      player.root.position.set(2.55, 0, 38)
      const back = draw()
      if (!gardens.visible || !petals.visible) throw Error('Missing street detail on return')
      checkBlock(-38, 38)
      const remembered = ruins.has('38:38')
      collapse({ kind: 'span', id: 'rail0:-38', x: 0, z: -38, h: 13, radius: 19 })
      const rail = draw()
      player.root.position.copy(pos)
      reset(false, 247, { x: 2.55, z: 38 })
      const repaired = draw()
      // Approach down the gap between the portal piers on both sides of Central.
      // A misplaced column or an intact pane after a breach blocks the lobby.
      const entrances = []
      for (const side of [-1, 1]) {
        const tower = scene.getObjectByName(side < 0 ? 'Kasumi Grand Hotel' : 'Mirai Exchange')
        const panes = tower.getObjectByName('Entrance glazing')
        const centreWidth = () => panes.instanceMatrix.array[16]
        const rooms = tower.getObjectByName('Room furnishings')
        reset(false, 247, { x: -side * 7, z: -38, yaw: -side * Math.PI / 2 })
        draw()
        const width = centreWidth()
        if (!(width > 0 && rooms.visible)) throw Error('Missing glazing or furniture')
        const hits = []
        keys.add('KeyW')
        for (let i = 0; i < 94 && hits.length < 2; i++) {
          const damage = state.damage
          drive(1 / 30)
          if (state.damage > damage) hits.push(impactSite.kind)
        }
        keys.clear()
        draw()
        const mask = brokenWindows.get(side * 38 + ':-38')?.[side < 0 ? 1 : 3] ?? 0
        if (!(mask & 16) || centreWidth() !== 0) throw Error('Entrance glass out of sync')
        reset(false, 247, { x: side * 38, z: -1, altitude: 19 })
        drive(1 / 30)
        const ray = cam.position.clone().set(side * 38, 19.6, -26)
        clearView(ray)
        const lip = stationTerrace.z + stationTerrace.depth / 2
        if (ray.z < lip || ray.z > lip + 0.4) throw Error('Camera missed the terrace')
        reset(false, 247, { x: 2, z: -350 })
        drive(1 / 30)
        draw()
        if (centreWidth() !== width || rooms.visible) throw Error('Repair or distance culling failed')
        entrances.push(hits)
      }
      // Returning to the quay must also stream the inland street wall.
      // The cranes and water can render even if these blocks are missing.
      reset(false, 247, portStart)
      drive(1 / 30)
      draw()
      checkBlock(602, 38)
      checkBlock(602, 80)
      checkBlock(602, -38)
      return { initial, hit, maxDistance, far, back, remembered, rail, repaired, entrances }
    })
    console.log(result)
    assert.deepEqual(errors, [])
    assert.deepEqual(result.initial, [true, true, true, 1, 1])
    assert.deepEqual(result.hit, [true, false, true, 1, 0])
    assert(result.maxDistance > 320 && !result.far[0] && !result.far[1])
    assert(result.remembered)
    assert.deepEqual(result.back, result.hit)
    assert.equal(result.rail[2], false)
    assert.deepEqual(result.repaired, result.initial)
    for (const hits of result.entrances) assert.deepEqual(hits, ['Glass breach', 'Shop interior'])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
