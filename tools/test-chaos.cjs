const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 884, height: 414 },
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 180))
    })
    const offline = process.argv.includes('--offline')
    await p.goto(
      offline
        ? pathToFileURL(path.join(__dirname, '../NEON-VELOCITY.html')).href
        : 'http://localhost:5196/',
    )
    await p.waitForSelector('#load', { state: 'detached', timeout: 60000 })
    if (offline) {
      await p.tap('#pulse')
      await p.waitForSelector('#wanted')
      await p.waitForFunction(
        () => document.querySelector('#stars').textContent.includes('Busted'),
        null,
        { timeout: 65000 },
      )
      await p.tap('#map')
      await p.tap('#portTab')
      assert.equal(await p.locator('#ports button').count(), 9)
      await p.tap('#ports button:nth-child(5)')
      await p.waitForFunction(() => document.querySelector('#district').textContent.includes('FOUNDRY'))
      await p.tap('#tourButton')
      await p.tap('#launch')
      await p.waitForSelector('#pulse', { state: 'hidden' })
      console.log('Touch pulse, arrest, district travel and career isolation passed')
    } else {
      await p.keyboard.press('Escape')
      const data = await p.evaluate(async () => {
        const src = (name) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + name + '.ts'))
            ?.name || '/src/' + name + '.ts'
        const { drive, state, steering, keys, reset, pulse, flight } = await import(src('drive'))
        const { heat, units, crime } = await import(src('pursuit'))
        const { garage } = await import(src('garage'))
        const { player, render } = await import(src('scene'))
        const { destruction, ruins } = await import(src('demolition'))
        const { toggle, event, end } = await import(src('events'))
        const run = (n) => {
          for (let i = 0; i < n; i++) drive(1 / 30)
        }
        const p = player.root.position
        const fresh = () => {
          keys.clear()
          reset()
          run(1)
          render(0.01, 18, false, false, false, false)
        }
        const data = {}
        fresh()
        const blast = pulse(),
          spam = pulse()
        run(4)
        const { failures } = await import(src('collapse'))
        data.durations = Array.from(failures.values(), (f) => f.duration)
        run(12)
        render(0.01, 18, false, false, false, false)
        data.blast = {
          blast,
          spam,
          towers: destruction.towers,
          objects: destruction.objects,
          stars: heat.level,
          police: heat.active,
        }
        run(220)
        data.bust = heat.outcome
        // Unload the block, rebuild it, and confirm a camera ray still passes through the gap.
        const { clearView } = await import(src('drive'))
        const initial = p.clone()
        const sight = () => {
          const point = initial.clone()
          point.x = 44
          point.y = 1.08
          clearView(point)
          return point.x
        }
        for (const position of [initial.clone().set(-850, 0, 700), initial]) {
          p.copy(position)
          drive(0)
          render(0.01, 18, false, false, false, false)
        }
        run(2)
        const clear = sight()
        const heap = initial.clone().set(44, 1.08, 44)
        clearView(heap)
        data.heap = heap.x
        fresh()
        data.returnTrip = { clear, restored: sight() }

        reset(false, 247, { x: 2.55, z: -38 })
        run(1)
        render(0.01, 18, false, false, false, false)
        const before = flight()
        pulse()
        const after = flight()
        run(76)
        data.rail = { before, after, alt: p.y, flight: units.some((u) => u.active && u.wings.visible) }

        fresh()
        steering.circuit = true
        keys.add('KeyW')
        run(150)
        keys.add('KeyD')
        run(39)
        const { brokenWindows } = await import(src('frontage'))
        data.ram = {
          broken: brokenWindows.size,
          towers: destruction.towers,
          damage: state.damage,
          x: p.x,
          z: p.z,
          stars: heat.level,
        }
        fresh()
        crime(400)
        run(2)
        data.max = { stars: heat.level, police: heat.active }
        keys.add('KeyW')
        steering.circuit = true
        run(74)
        data.roadblock = units.slice(5).filter((u) => u.active).length
        fresh()
        steering.circuit = true
        const balance = garage.credits
        pulse()
        keys.add('KeyW')
        keys.add('ShiftLeft')
        run(570)
        data.escape = {
          stars: heat.level,
          credits: garage.credits - balance,
          position: p.z,
          best: heat.best,
          search: heat.search,
          ruins: ruins.size,
        }
        event.mode = 7
        toggle()
        run(2)
        data.isolation = {
          pulse: pulse(),
          level: heat.level,
          ruins: ruins.size,
          visible: units.some((u) => u.root.visible),
        }
        end('Event canceled')
        return data
      })
      console.log(JSON.stringify(data))
      assert(
        data.blast.blast &&
          !data.blast.spam &&
          data.blast.towers >= 2 &&
          data.blast.objects >= 4 &&
          data.blast.police >= 1,
      )
      assert.match(data.bust, /Busted/)
      assert(data.durations.length >= 2 && Math.max(...data.durations) > Math.min(...data.durations))
      assert(data.heap > 19 && data.heap < 28)
      assert(data.returnTrip.clear > 43 && data.returnTrip.restored < 17)
      assert(data.rail.before.includes('overpass') && data.rail.alt > 35 && data.rail.flight)
      // The first hit should break the display and stop at the structure.
      assert(
        data.ram.broken === 1 &&
          data.ram.towers === 0 &&
          data.ram.damage > 0 &&
          data.ram.x > 14.3 &&
          data.ram.x < 17,
      )
      assert(data.ram.stars > 0)
      assert.deepEqual(data.max, { stars: 5, police: 5 })
      assert.equal(data.roadblock, 2)
      assert(data.escape.stars === 0 && data.escape.credits > 0 && data.escape.ruins > 0)
      assert.deepEqual(data.isolation, { pulse: false, level: 0, ruins: 0, visible: false })
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
