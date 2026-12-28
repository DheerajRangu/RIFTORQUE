import assert from 'node:assert/strict'
import { StreetOccupancy, approach, boxGap, collisionMotion } from '../src/road-safety.ts'
const crossing = new StreetOccupancy()
crossing.add(2.55, 3)
assert.equal(crossing.clearance(false, -1, 15, 2.5), 9.55)
assert.equal(crossing.clearance(false, -1, 15, 7.55), Infinity)
assert(Math.abs(crossing.clearance(true, 1, -12, 3) - 12.1) < 1e-6)
crossing.clear()
assert.equal(crossing.clearance(true, 1, -12, 3), Infinity)
assert.equal(boxGap(9, 45, 4.27), 9)
assert.equal(boxGap(9, 45, 2.4), 45)
assert.equal(boxGap(-2, 25, 2.4), 25)
for (const hz of [15, 30, 60, 90, 120])
  for (const rain of [0, 1])
    for (const heavy of [true, false]) {
      let gap = 60,
        v = 15
      for (let tick = 0; tick < hz * 14; tick++) {
        v = approach(v, gap, 15, rain, 1 / hz, heavy)
        gap -= v / hz
        assert(gap >= -1e-6 && v >= 0)
      }
      assert(gap < 0.1 && v < 0.1)
    }
const side = collisionMotion(0, 10, 2, 0, 24, 2.4)
assert(side.spin > 0 && side.z < 0)
assert.equal(side.spin, -collisionMotion(0, 10, -2, 0, 24, 2.4).spin)
assert.equal(collisionMotion(0, 10, 0, 2, 24, 2.4).spin, 0)
assert(collisionMotion(0, 10, 2, 0, 24, 4.27).x < side.x)
console.log(
  'Lane occupancy, blocked junctions, wet and dry stops, impact direction and inertia passed',
)
