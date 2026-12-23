import assert from 'node:assert/strict'
import {
  beginFlood,
  floodActive,
  tide,
  shoreStart,
  stepFlood,
  shoreline,
  sirens,
  safeRoof,
  evacuationPay,
  floodHeight,
} from '../src/surge-rules.ts'
import { paradise as mode, advanceBlasts, clearParadise, ignite } from '../src/paradise-rules.ts'
import { pad } from '../src/metro-map.ts'
for (const hz of [15, 30, 60, 120]) {
  beginFlood()
  const dt = 1 / hz,
    p = { ...shoreStart, y: 0 }
  function tick() {
    advanceBlasts(
      dt,
      () => {},
      () => {},
    )
    stepFlood(dt, p)
  }
  tick()
  assert.equal(mode.left, 55)
  assert(!ignite(2))
  assert(!safeRoof(pad))
  mode.started = true
  for (let i = 0; i < hz * 9; i++) tick()
  assert(tide.submerged >= 0.72)
  beginFlood()
  mode.started = true
  p.x = 600
  p.z = sirens[0] - 12
  tick()
  assert(tide.missed)
  beginFlood()
  mode.started = true
  p.x = shoreStart.x
  p.z = shoreStart.z
  while (p.z > 535) {
    p.z -= 55 * dt
    tick()
  }
  assert.equal(tide.gates, 3)
  assert(!tide.missed)
  assert.equal(tide.submerged, 0)
  assert(safeRoof(pad))
  assert(!safeRoof({ ...pad, y: 88 }))
  assert(!safeRoof({ ...pad, x: pad.x + 22 }))
  assert(evacuationPay() > 4800)
  clearParadise()
  assert(!floodActive())
}
assert(shoreline(900, 8) < shoreline(900, 1))
assert(floodHeight(21) > 27 && floodHeight(150) > 8 && floodHeight(-3) < 0)
console.log('Surge timing, gates, wave exposure, landing and reset passed')
