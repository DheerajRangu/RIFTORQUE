const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 854, height: 393 },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500))
    })
    await page.goto('http://localhost:5196/')
    await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
    await page.tap('#pause')
    const report = await page.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const { garage } = await import(src('garage'))
      const { trial, trialStep, resetTrial, tuneCrystal, surveyed } = await import(src('trials'))
      const { beginWorld, worlds, spawnFor, expedition, routeFor } = await import(src('league'))
      const { reset, state, keys, drive } = await import(src('drive'))
      const { portStart } = await import(src('geography'))
      const { player } = await import(src('scene'))
      const { bounty, discoveries } = await import(src('discoveries'))
      const ok = (check, msg) => {
        if (!check) throw Error(msg)
      }
      ok(worlds.length === discoveries.length, 'Missing discovery')
      const before = garage.credits
      for (let pass = 0; pass < 2; pass++)
        for (let id = 0; id < worlds.length; id++) {
          beginWorld(id)
          resetTrial(true)
          const s = {
            speed: 44,
            damage: 0,
            boost: false,
            drift: false,
            folded: false,
            flying: false,
            target: 0,
            climb: 0,
            shake: 0,
            fuel: 0,
          }
          const step = (j = 0, y = 0) => trialStep(1 / 60, trial.sites[j].p.clone().setY(y), s)
          const credits = garage.credits
          if (id === 0) {
            step()
            step()
            ok(!pass ? !surveyed(0) : true, 'duplicate camera')
            step(1)
          }
          if (id === 1) {
            step()
            ok(trial.wind !== 0, 'missing wind')
          }
          if (id === 2) {
            s.drift = true
            for (let i = 0; i < 122; i++) step()
            ok(trial.grip < 0.5, 'lake')
          }
          if (id === 3 || id === 5) {
            step(2)
            step(1)
            step(0)
          }
          if (id === 4) {
            step()
            ok(!trial.hits && trial.drag > 0, 'ford speed')
            s.speed = 21
            step()
          }
          if (id === 6) {
            s.flying = true
            s.target = 42
            step(0, 42)
            ok(s.target > 80, 'thermal')
          }
          if (id === 7) tuneCrystal(trial.sites[1].p)
          if (id === 8) {
            trial.time = 3
            step()
            ok(!trial.hits, 'arc timing')
            trial.time = 6
            step()
            ok(s.fuel === 100, 'arc')
          }
          if (id === 9) {
            s.flying = true
            s.folded = true
            s.climb = -8
            step(0, 12)
          }
          if (id === 10) {
            s.boost = true
            step()
            ok(trial.sites[0].active === 10, 'launch')
          }
          if (id === 11) {
            s.flying = true
            step(0, 42)
            step(1, 42)
            ok(expedition.dash > 0, 'relay')
          }
          if (id === 12) {
            s.flying = true
            for (let i = 0; i < 130; i++) step(0, 42)
            ok(s.fuel > 30, 'shoal')
          }
          if (id === 13) {
            step()
            ok(s.flying && s.climb > 30, 'spring')
          }
          if (id === 14) {
            step()
            for (let i = 0; i < 250; i++) step(1)
            ok(!trial.hits, 'timeout')
            step()
            step(1)
          }
          ok(
            surveyed(id) && garage.credits - credits === (pass ? 0 : bounty),
            'first-clear reward ' + id,
          )
          beginWorld(id, id * 2)
          resetTrial(true)
          step()
          ok(!trial.enabled && !trial.hits && trial.grip === 1, 'race isolation ' + id)
        }
      const total = garage.credits - before
      const runs = []
      for (const id of [0, 3, 8, 10, 13, 14]) {
        reset(false, 247, id ? spawnFor(id) : portStart, id)
        if (id === 8) for (let frame = 0; frame < 115; frame++) drive(1 / 30)
        keys.add('KeyW')
        keys.add('ShiftLeft')
        let peak = 0,
          course = 0
        const road = routeFor(id),
          p = player.root.position
        for (let frame = 0; frame < 240; frame++) {
          if (id) {
            while (
              course < 80 &&
              road[course + 1].distanceToSquared(p) < road[course].distanceToSquared(p)
            )
              course++
            const aim = road[course + 4]
            const a = Math.atan2(p.x - aim.x, p.z - aim.z) - state.yaw
            const delta = Math.atan2(Math.sin(a), Math.cos(a))
            keys.delete('KeyA')
            keys.delete('KeyD')
            if (Math.abs(delta) > 0.035) keys.add(delta > 0 ? 'KeyA' : 'KeyD')
          }
          drive(1 / 30)
          peak = Math.max(p.y, peak)
          if (id === 14 && trial.feedback.startsWith('Laser split')) break
        }
        if (id === 13) ok(peak > 20 && trial.hits, 'spring did not launch, peak ' + peak)
        if (id === 10) ok(trial.hits, 'missing rocket')
        keys.clear()
        runs.push([
          id,
          trial.hits,
          Math.round(state.speed * 3.6),
          Math.round(player.root.position.y),
          trial.feedback,
        ])
      }
      return { total, runs }
    })
    console.log(JSON.stringify(report))
    assert.equal(report.total, 2700)
    await page.reload()
    await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
    const mask = await page.evaluate(async () => (await import('/src/garage.ts')).garage.discoveries)
    assert.equal(mask, 32767)
    assert.deepEqual(errors, [])
    console.log('All 15 rewards, persistence, repeat visits and race isolation passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
