// Run with Vite on 5196. The browser is isolated and the game is stepped at 30 Hz.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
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
      if (e.type() === 'error') errors.push(e.text().slice(0, 500))
    })
    const offline = process.argv.includes('--offline')
    await p.goto(
      offline
        ? require('node:url').pathToFileURL(
            require('node:path').join(__dirname, '../NEON-VELOCITY.html'),
          ).href
        : 'http://localhost:5196/',
    )
    await p.waitForSelector('#load', { state: 'detached', timeout: 60000 })
    if (offline) {
      p.setDefaultTimeout(60000)
      await p.tap('#map')
      await p.tap('#portTab')
      await p.tap('#ports button:first-child')
      await p.tap('#fly')
      const client = await p.context().newCDPSession(p)
      async function touch(code, id) {
        const box = await p.locator('[data-key="' + code + '"]').boundingBox()
        return { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5, id }
      }
      const gas = await touch('KeyW', 1),
        right = await touch('KeyD', 2)
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gas, right] })
      await p.waitForFunction(() => parseInt(document.querySelector('#altitude').textContent) > 23)
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gas] })
      await p.waitForFunction(() => document.querySelector('#flightLabel').textContent === 'DIVE')
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await p.tap('#fly')
      await p.waitForFunction(() => document.querySelector('#tow').textContent.includes('Sinking'))
      await p.tap('#tow')
      await p.waitForSelector('#tow', { state: 'hidden' })
      assert.equal(await p.innerText('#flightLabel'), 'FLY')
      assert.deepEqual(errors, [])
      console.log('Offline touch takeoff, dive, splash, manual tow and return to free drive passed')
      return
    }
    await p.keyboard.press('Escape')
    const result = await p.evaluate(async () => {
      const src = (name) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + name + '.ts'))
          ?.name || '/src/' + name + '.ts'
      const { reset, drive, keys, state, steering, flight, recover, pulse } = await import(src('drive'))
      const { wreck, brokenRail, splash, deepWater } = await import(src('overboard'))
      const { heat } = await import(src('pursuit'))
      const { player, render } = await import(src('scene'))
      const { hud } = await import(src('hud'))
      const { ruins } = await import(src('demolition'))
      const q = player.root.position
      function run(n, exit = () => false) {
        for (let i = 0; i < n && !exit(); i++) drive(1 / 30)
      }
      function bridge(free) {
        keys.clear()
        reset(true, 247)
        heat.free = free
        steering.assisted = false
        keys.add('KeyW')
        run(65)
        keys.add('KeyD')
        run(65, () => wreck.active)
        keys.clear()
      }
      const info = {}
      bridge(false)
      info.protected = !wreck.active && !brokenRail.size
      bridge(true)
      run(21)
      info.breach = wreck.active && !state.flying && q.y < 0 && brokenRail.size === 3 && !pulse()
      render(0.03, 18.5, true, false, false, false)
      run(85, () => wreck.wet > 0)
      info.impact = wreck.wet > 0 && splash.value.w > 0
      run(105)
      info.flood = q.y < -18 && player.root.rotation.x < -0.25
      run(55)
      info.auto = !wreck.active && q.y === 0 && heat.free && state.damage === 0 && brokenRail.size === 3
      keys.add('KeyW')
      run(14)
      keys.clear()
      info.drives = state.speed > 1 && Math.abs(player.root.rotation.x) < 0.001
      reset(false, 247, { x: 940, z: 420 })
      info.rebuilt = brokenRail.size === 0 && !deepWater(1217, -38)
      render(0.03, 18.5, true, false, false, false)
      flight()
      run(75)
      hud(18.5)
      info.dive = document.querySelector('#flightLabel').textContent
      flight()
      run(260, () => wreck.wet > 0)
      hud(18.5)
      info.hud = document.querySelector('#hud').classList.contains('overboard') && wreck.wet >= 0
      recover()
      run(3)
      info.manual = !wreck.active && q.y === 0 && heat.free
      reset()
      run(2)
      pulse()
      const count = ruins.size
      // Place the car over the bay to verify that rescue keeps an existing pursuit.
      flight()
      q.set(940, 52, 420)
      flight()
      run(4)
      const level = heat.level
      info.persistence = wreck.active && level > 0 && count > 0
      recover()
      info.persistence = info.persistence && ruins.size >= count && heat.level === level
      return info
    })
    console.log(result)
    assert.deepEqual(errors, [])
    for (const [key, value] of Object.entries(result))
      assert.equal(value, key === 'dive' ? 'DIVE' : true, key)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
