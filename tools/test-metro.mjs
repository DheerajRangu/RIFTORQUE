import assert from 'node:assert/strict'
import {
  padApproach,
  metroName,
  districts,
  cityJobs,
  cityRoute,
  ridge,
  pad,
  rushHour,
  mountainLine,
} from '../src/metro-map.ts'
import { resetSignals, advanceSignals, centralLight } from '../src/signals.ts'
assert.equal(districts.length, 8)
districts.forEach(({ x, z }, i) => assert.equal(metroName(x, z), i))
assert.equal(rushHour(17.5), true)
assert.equal(rushHour(23), false)
assert.equal(
  cityJobs.reduce((sum, j) => sum + j.reward, 0),
  400,
)
assert.deepEqual(ridge(-960), { x: -1440, y: 0 })
assert(Math.abs(ridge(-1920).y) < 0.001)
const route = cityRoute()
function at(x, z, y = 0, air = false, speed = 0) {
  return route.visit({ x, y, z }, air, speed)
}
assert.equal(at(-225, 915, 0, false, 5), -1)
assert.equal(at(-225, 915), 1)
assert.equal(at(640, -282), -1)
at(640, -77)
at(640, -157)
at(640, -160, 23, true)
assert.equal(at(640, -282), -1)
at(640, -77)
at(640, -157)
assert.equal(at(640, -282), 4)
assert.equal(at(pad.x, pad.z, pad.y), -1)
at(pad.x, pad.z, pad.y + 3, true)
assert.equal(at(pad.x, pad.z, pad.y), 6)
at(pad.x, pad.z, pad.y + 3, true)
route.reset()
assert.equal(at(pad.x, pad.z, pad.y), -1)
assert.deepEqual(
  mountainLine.map((p) => route.visit(p, false, 15)).filter((i) => i >= 0),
  [5],
)
resetSignals()
for (let second = 5; second < 50; second++) {
  const a = centralLight(true),
    b = centralLight(false)
  if (second % 45 < 21) assert(a === 'red' && b === 'red')
  else assert(a === 'red' || b === 'red')
  advanceSignals(1)
}
console.log('Eight districts, signals, reward gates, ridge and flight passed.')

assert.equal(padApproach({ ...districts[6], y: 87 }), 49)
assert.equal(padApproach(pad), 0)
assert.equal(padApproach({ ...pad, y: 5 }), -1)
assert.equal(padApproach({ x: 740, y: 90, z: -72 }), -1)
