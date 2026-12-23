import assert from 'node:assert/strict'
import { boroughs, boroughAt, nearGate, crossGate, stampCount, stampMask } from '../src/boroughs.ts'
import {
  cityStops,
  distance,
  gps,
  guideCar,
  pathTo,
  setGoal,
  startCruise,
  passStop,
} from '../src/city-gps.ts'
import { specialBlock, inHills, onRidge } from '../src/metro-map.ts'
assert.deepEqual(
  cityStops.map((a) => a.length),
  [8, 9, 14],
)
assert.equal(cityStops[1][3].x, 0)
const roads = cityStops.flat().filter((d) => !d.air)
assert.equal(roads.length, 30)
for (const dest of roads) {
  const directions = pathTo(dest)
  for (const start of roads) {
    const path = directions(start)
    assert.equal(path.at(-1), dest)
    let prev = start
    for (const point of path) {
      assert(distance(prev, point) < 41, start.name + ' to ' + dest.name)
      assert(!inHills(point.x, point.z) || onRidge(point.x, point.z))
      prev = point
    }
  }
}
for (const [i, b] of boroughs.entries()) {
  assert.equal(b.id, i + 1)
  for (const x of [b.x - 80, b.x + 80])
    for (const z of [b.z - 80, b.z + 80]) {
      assert.equal(boroughAt(x, z), b)
      assert(specialBlock(x, z))
    }
  assert.equal(nearGate(b.spawn.x, b.spawn.z), b)
  assert.equal(crossGate(b.x, 0, b.gate.z, 0, 1), undefined)
  assert.equal(crossGate(b.x, 90, b.gate.z, 32, 1), undefined)
  assert.equal(crossGate(b.x + 14, 0, b.gate.z, 32, 1), undefined)
  assert.equal(crossGate(b.x, 0, b.gate.z, 32, 1), b)
  assert.equal(crossGate(b.x, 0, b.gate.z, 32, 1), undefined)
  if (b.gate.y) assert.equal(crossGate(b.x, b.gate.y, b.gate.z, 30, 21), b)
}
let stamps = 0
startCruise(stamps)
for (let i = 0; i < 14; i++) {
  const stop = gps.goal
  const b = boroughs.find((b) => b.name === stop.name)
  guideCar(b.spawn, 0, false, 0.25)
  assert.equal(gps.turn, 'Straight')
  assert(gps.remaining > 65 && gps.remaining < 78)
  guideCar(stop, 0, false, 0.25)
  assert.equal(gps.goal, stop)
  stamps |= 1 << (b.id - 1)
  assert.equal(stampCount(stamps), i + 1)
  assert.equal(passStop(b.id), i === 13)
  if (i === 7) startCruise(stamps)
}
assert.equal(stamps, stampMask)
assert.equal(gps.goal, null)
startCruise(stamps)
assert.equal(gps.goal.name, 'Halo Station')
setGoal(cityStops[0][6])
guideCar(roads[0], 0, false, 0.2)
assert.equal(gps.turn, 'Fly')
assert.equal(gps.route.length, 1)
assert.equal(guideCar(gps.goal, 0, true, 0.2), 'Skyport International')
assert.equal(gps.goal, null)
console.log(
  'Neon City · 900 road routes, aerial guidance, 14 neighborhoods, checkpoint limits, resume and replay passed',
)
