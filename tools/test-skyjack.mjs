import assert from 'node:assert/strict'
import {
  startSkyjack,
  launchPoint,
  cargo,
  cargoRange,
  capture,
  moveCargo,
  approachLimit,
  exitGate,
  skyPay,
} from '../src/skyjack-rules.ts'
import {
  paradise as mode,
  advanceBlasts,
  ignite,
  startCascade,
  clearParadise,
} from '../src/paradise-rules.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 120]) {
  startSkyjack()
  advanceBlasts(1, noop, noop)
  assert.equal(mode.left, 65)
  assert(!ignite(0))
  assert(!capture({ x: 900, y: 128, z: launchPoint.z }))
  assert(!skyPay(exitGate))
  assert.equal(approachLimit(launchPoint.z, Math.PI), Infinity)
  mode.started = true
  const p = { x: 900, y: 128, z: launchPoint.z }
  let v = 0
  for (let i = 0; i < hz * 65; i++) {
    advanceBlasts(1 / hz, noop, noop)
    moveCargo()
    const limit = approachLimit(p.z, 0)
    v = Math.min(76, v + 10 / hz, Math.max(limit, v - 23 / hz))
    p.z -= v / hz
    if (mode.payloads < 3 && cargoRange(p) <= 24) {
      assert(capture(p))
      assert(!capture(p))
    }
    if (skyPay(p)) break
  }
  assert.equal(mode.precision, 3)
  assert.equal(skyPay(p), 5900 + 35 * Math.floor(mode.left))
  assert.equal(approachLimit(p.z, 0), Infinity)
  mode.busted = true
  assert(!skyPay(p))
  startSkyjack()
  assert.equal(mode.precision, 0)
  assert.equal(mode.payloads, 0)
  assert(capture({ ...cargo[0], y: cargo[0].y + 54 }))
  assert.equal(mode.precision, 0)
  mode.left = 0
  assert(!capture(cargo[1]))
  startCascade()
  assert(!capture(cargo[0]))
  clearParadise()
  assert(!mode.skyjack)
}
console.log('Skyjack approach, captures, payout, expiry and isolation passed')
