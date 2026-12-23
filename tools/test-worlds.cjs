const TARGET_URL = 'http://localhost:5196/'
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
    p.on('pageerror', (e) => console.error('page error', e.message))
    p.setDefaultTimeout(18000)
    const snap = async (name) => p.screenshot({ path: '/tmp/after-' + name + '.jpg', quality: 88 })
    const tap = async (id) => p.tap('#' + id)
    await snap('start')
    await tap('worldCard')
    await snap('world')
    assert(await p.isDisabled('#stage1'))
    await tap('world1')
    assert(await p.isDisabled('#travelWorld'))
    await tap('world0')
    await p.evaluate(async () => {
      const src = (n) =>
        performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + n + '.ts'))
          ?.name || '/src/' + n + '.ts'
      const parts = await Promise.all(
        ['main', 'league', 'drive', 'scene', 'outlands', 'garage', 'pursuit'].map((n) => import(src(n))),
      )
      window.test = Object.assign({}, ...parts)
    })
    await tap('stage0')
    await snap('run')
    for (let i = 0; i < 6; i++) {
      if (i > 0) await tap('stage' + i)
      const info = await p.evaluate((i) => {
        const {
          league,
          drive,
          keys,
          player,
          state,
          expedition: e,
          garage,
          heat,
          parkStep,
          cells,
          required,
          pulse,
        } = window.test
        const before = garage.credits
        if (e.stage !== i) throw Error('stage not launched ' + e.stage)
        keys.add('KeyW')
        keys.add('ShiftLeft')
        let end = false
        for (let j = 0; j < (i < 2 ? 2000 : 45) && !end; j++) {
          drive(1 / 30)
          if (i === 1 && j === 16) pulse()
          end = league.tick(1 / 30)
        }
        keys.clear()
        if (i >= 2) {
          if (i % 2)
            for (const cell of cells) {
              if (cell.kit || cell.spent) continue
              parkStep(cell.p, 0.033, 2, { speed: 10, damage: 0, fuel: 80 }, () => {})
              if (e.broken >= required(i)) break
            }
          for (const target of e.route) {
            player.root.position.copy(target)
            end = league.tick(0.5)
          }
        }
        return {
          id: i,
          gates: e.index,
          broken: e.broken,
          heat: heat.level,
          title: document.querySelector('#worlds h2')?.textContent,
          net: garage.credits - before,
          time: garage.times[i],
          end,
        }
      }, i)
      console.log(info)
      if (!info.end || !info.time) {
        await snap('fail')
        throw Error('incomplete')
      }
      if (i === 5) await snap('crown')
      await tap('moreMaps')
      if (i % 2 === 0) {
        // Next race has started, return via the pit stop to inspect the board.
        await tap('pause')
        await tap('worldMenu')
      } else if (i < 5) {
        const id = (i + 1) / 2
        const money = () => p.evaluate(() => window.test.garage.credits)
        const before = await money()
        await tap('travelWorld')
        assert.equal(await money(), before)
        await tap('travelWorld')
        assert.equal(await money(), before - [0, 450, 850][id])
        await tap('travelWorld')
        await p.waitForFunction(() => document.body.classList.contains('away'))
        await p.waitForTimeout(400)
        await snap('map' + id)
        await tap('pause')
        await tap('worldMenu')
      }
    }
    await tap('region0')
    await tap('hardMode')
    await tap('tune')
    for (let j = 0; j < 6; j++) await tap('mod' + j)
    await snap('mods')
    await tap('allWorlds')
    await tap('world0')
    await tap('stage0')
    assert(
      await p.evaluate(() => {
        const { league, expedition: e } = window.test
        e.started = true
        return e.hard && league.tick(40)
      }),
    )
    await tap('again')
    await p.reload()
    await p.waitForSelector('#load', { state: 'detached', timeout: 80000 })
    await tap('worldCard')
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('neon.city.garage.1')))
    assert.deepEqual(saved.worlds, [0, 1, 2])
    assert(saved.mods.every((t) => t === 1))
    assert(saved.times.slice(0, 6).every((t) => t > 0))
    assert.equal(saved.times.length, 30)
    assert.equal(await p.textContent('#worlds h2'), 'World champion')
    assert.deepEqual(errors, [])
    console.log('Worlds OK', saved.credits)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
