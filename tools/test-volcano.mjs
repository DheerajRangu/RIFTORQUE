import assert from 'node:assert/strict'
import {
  startVolcano,
  startX,
  finishX,
  roadZ,
  vents,
  tunnels,
  eruption,
  stepVolcano,
  inRange,
  shatter,
  volcanoPay,
} from '../src/volcano-rules.ts'
import { paradise as mode, advanceBlasts, clearParadise, ignite } from '../src/paradise-rules.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 120]) {
  const dt = 1 / hz
  startVolcano()
  function tick(x) {
    advanceBlasts(dt, noop, noop)
    return stepVolcano(dt, x, roadZ(x))
  }
  tick(startX)
  assert.equal(mode.left, 31)
  assert(!ignite(2))
  mode.started = true
  for (let x = startX; x < finishX + 4; x += 34 * dt) {
    tick(x)
    if (inRange(x, roadZ(x))) {
      assert(shatter(x, roadZ(x)))
      assert(!shatter(x, roadZ(x)))
    }
  }
  assert(eruption.escaped)
  assert.equal(eruption.clears, 3)
  assert(!eruption.buried)
  assert(volcanoPay() > 5550)
  startVolcano()
  mode.started = true
  let damage = 0
  for (let j = 0; j < hz * 2; j++) damage += tick(vents[0].x)
  assert.equal(damage, 36)
  for (let j = 0; j < hz * 3; j++) tick(tunnels[0].x)
  assert(eruption.buried)
  assert.equal(volcanoPay(), 0)
  startVolcano()
  mode.started = true
  for (let j = 0; j < hz * 4; j++) tick(startX)
  assert(eruption.heat >= 0.55)
  clearParadise()
  assert(!shatter(vents[0].x, vents[0].z))
}
console.log('Volcano escape, impact, lava, tunnel and reset checks passed')
