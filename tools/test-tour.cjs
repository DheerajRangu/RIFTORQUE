// Run against a local Vite server in a clean Playwright context. No user saves touched.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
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
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    p.setDefaultTimeout(60000)
    const offline = process.argv.includes('--offline')
    await p.goto(
      offline
        ? pathToFileURL(path.join(__dirname, '../NEON-VELOCITY.html')).href
        : 'http://localhost:5196/',
    )
    await p.waitForSelector('#load', { state: 'detached' })
    if (offline) {
      await p.tap('#tourButton')
      assert.equal(await p.locator('#tourGrid button').count(), 9)
      await p.tap('#launch')
      const client = await p.context().newCDPSession(p)
      const touch = async (k) => {
        const b = await p.locator('[data-key="' + k + '"]').boundingBox()
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
      }
      const gas = await touch('KeyW'),
        nitro = await touch('ShiftLeft')
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ ...gas, id: 1 }],
      })
      await p.waitForTimeout(1750)
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [
          { ...gas, id: 1 },
          { ...nitro, id: 2 },
        ],
      })
      await p.waitForSelector('#finish[open]')
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      const info = await p.locator('#resultInfo').textContent()
      assert.match(info, /600 CR/)
      await p.tap('#watch')
      await p.waitForSelector('#playback:not([hidden])')
      await p.waitForSelector('#finish[open]')
      assert.equal(await p.locator('#resultInfo').textContent(), info)
      await p.tap('#retry')
      await p.waitForFunction(
        () =>
          document.querySelector('#condition').textContent === '100%' &&
          document.querySelector('#type').textContent.includes('GLASS'),
      )
      await p.tap('#mission')
      await p.reload()
      await p.waitForSelector('#load', { state: 'detached' })
      await p.tap('#tourButton')
      assert.match(await p.locator('#rank').textContent(), /1 of 9/)
      console.log('Offline crash, replay, retry and saved record passed')
    } else {
      await p.keyboard.press('Escape')
      const runs = await p.evaluate(async () => {
        const src = (name) =>
          performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + name + '.ts'))
            ?.name || '/src/' + name + '.ts'
        const { drive, state, keys, track } = await import(src('drive'))
        const { player } = await import(src('scene'))
        const { event, report, update, toggle, end, goal } = await import(src('events'))
        const out = []
        for (const id of [7, 6, 1, 8, 3, 5, 4, 2, 0]) {
          end()
          event.mode = id
          keys.clear()
          toggle()
          const take = (k, ok) => (ok ? keys.add(k) : keys.delete(k))
          let react = 0,
            braking = false,
            lastGate = 0
          for (let i = 0; i < 3300 && event.active; i++) {
            const { x, y, z } = player.root.position
            const e = event
            take('KeyW', true)
            if (id === 1 || id === 2) take('ShiftLeft', id === 1 ? z < -380 : state.speed < 34)
            if (id === 2) {
              let limit = 36
              take('KeyW', state.speed < limit)
              take('KeyS', state.speed > limit + 3)
              // Hold the centre of the avenue between traffic lanes.
              const error = Math.atan2(x, 18) - state.yaw - state.steer * 0.13
              take('KeyA', error > 0.018)
              take('KeyD', error < -0.018)
            }
            if (id === 6) {
              if (e.gate !== lastGate) {
                braking = false
                react = 0
                lastGate = e.gate
              }
              if (document.querySelector('#desc').textContent.includes('Brake now') && ++react >= 4)
                braking = true
              if (document.querySelector('#desc').textContent.startsWith('Go') && !state.stopAssist) {
                braking = false
                react = 0
              }
              take('KeyW', !braking)
              take('KeyS', braking)
            }
            if ([3, 8, 5].includes(id) && state.flying) {
              const h = goal()[2]
              if (h > 0) {
                take('KeyE', y < h - 3.4)
                take('KeyQ', y > h + 3.4)
              } else {
                take('KeyE', false)
                take('KeyQ', false)
              }
            }
            if (id === 4 || id === 5) {
              take('KeyW', state.speed < (id === 4 ? 40 : 30))
              take('KeyS', state.speed > 42)
            }
            if (id === 0) {
              let [a, b] = goal(),
                diff = Math.atan2(x - a, z - b) - state.yaw
              diff = Math.atan2(Math.sin(diff), Math.cos(diff))
              const near = Math.hypot(x - a, z - b)
              let max = near < 22 ? 10 : Math.min(43, Math.sqrt(230 + 25 * Math.max(0, near - 22)))
              if (Math.abs(diff) > 0.42) max = 9
              take('KeyS', state.speed > max + 1)
              take('KeyW', state.speed < max)
              take('KeyA', diff > 0.055)
              take('KeyD', diff < -0.055)
            }
            drive(1 / 30)
            update(1 / 30)
          }
          out.push([
            id,
            event.gate,
            report.headline,
            report.won,
            Math.round(state.damage),
            player.root.position.toArray().map(Math.round),
          ])
        }
        return out
      })
      console.table(runs)
      assert.equal(runs.filter((r) => r[3]).length, 9)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
