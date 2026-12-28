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
  735,
)
assert.deepEqual(
  cityJobs.map((j) => j.district),
  [0, 1, 2, 3, 4, 5, 6, 7],
)
assert.deepEqual(ridge(-960), { x: -1440, y: 0 })
assert(Math.abs(ridge(-1920).y) < 0.001)
const route = cityRoute()
const drive = (x, z, speed = 0, green = false, safe = true) =>
  route.visit({ x, z, y: 0 }, false, speed, 0.05, green, safe)
drive(2, 38)
drive(2, 15, 5, false)
assert.equal(drive(2, -19, 7, true), -1)
drive(2, 38)
drive(2, 15, 5, true)
assert.equal(drive(2, -19, 9, true), 0)
drive(646, 446)
drive(646, 360, 18)
assert.equal(drive(646, 288, 9), -1)
drive(646, 446)
drive(646, 360, 14)
assert.equal(drive(646, 288, 14), 2)
for (let i = 0; i < 40; i++) assert.equal(drive(-317, -352), -1)
drive(-317, -352, 4)
assert.equal(Array.from({ length: 62 }, () => drive(-317, -352)).filter((i) => i === 3).length, 1)
drive(-317, -661)
drive(-317, -678, 5, false, false)
assert.equal(drive(-317, -696), -1)
drive(-317, -661)
assert.equal(drive(-317, -696), 7)
route.reset()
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
