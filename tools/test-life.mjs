import assert from 'node:assert/strict'
import { venues, visitCount, streetActivity, trading, commute, walkable } from '../src/local-life.ts'
import { districts } from '../src/metro-map.ts'
assert.equal(venues.length, districts.length)
for (let h = 0; h < 24; h++) {
  assert.equal(trading(0, h), true)
  assert.equal(trading(1, h), h >= 16 || h < 3)
  assert.equal(trading(7, h), h >= 6 && h < 20)
}
assert.equal(visitCount(255), 8)
assert.equal(visitCount(128), 1)
assert.equal(visitCount(5), 2)
assert.equal(streetActivity(6, 7, 0), 'jog')
assert.equal(streetActivity(1, 13, 0), 'eat')
assert.equal(streetActivity(5, 16, 0.2), 'shop')
assert.equal(streetActivity(5, 16, 0.94), 'shelter')
assert.equal(streetActivity(5, 23, 0), 'walk')
for (let j = 0; j < 264; j++) {
  const d = commute(j)
  assert(d >= 0 && d <= 116)
  assert(Math.abs(commute((j + 1) % 264) - d) <= 1)
}
const obstacles = [{ x: 0, z: -3.65, w: 5.7, d: 1.02 }]
assert(!walkable(0, 2.7, 0, obstacles))
assert(walkable(0, 2.7, 1, obstacles))
assert(!walkable(1.2, 2.7, 1, obstacles))
assert(!walkable(0, -3, 1, obstacles))
assert(!walkable(5.8, 0, 1, obstacles))
assert(walkable(0, -2.55, 1, obstacles))
console.log('Venue hours, visits, doors, furniture, weather and daily routines passed')
