// Node 24. Check the same Catmull-Rom paths and rail clocks as the simulation.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import {
  bridges,
  riverX,
  rimWidth,
  inGorge,
  trainX,
  stormX,
  sideRoads,
  districtName,
  passSites,
  railZ,
  trestles,
  cabins,
} from '../src/basin-map.ts'
registerHooks({
  resolve(id, c, next) {
    return next(
      id.startsWith('./') && !id.endsWith('.ts') && c.parentURL?.includes('/src/') ? id + '.ts' : id,
      c,
    )
  },
})
const { routeFor } = await import('../src/league.ts')
const network = [routeFor(1), ...sideRoads]
const { circuit, lengthM, basinEntry, guide, locate, resetGuide, sights } = await import(
  '../src/basin-loop.ts'
)
console.log(
  'Circuit',
  lengthM,
  circuit.length,
  sights.map((s) => [s.index, s.name]),
  'max gap',
  Math.max(...circuit.map((p, i) => p.distanceTo(circuit[(i + 1) % circuit.length]))),
)
assert.deepEqual(
  sights.map((s) => s.name),
  ['Sandstorm', 'Canyon Valley', 'Rockfall Pass'],
)
resetGuide(true)
assert.equal(districtName(basinEntry.x, basinEntry.z), 'Sandstorm')
assert.equal(guide.next, 0)
for (const [i, p] of circuit.entries()) {
  const b = circuit[(i + 1) % circuit.length]
  assert.ok(p.distanceTo(b) < 12, 'route gap ' + i)
  for (const t of [0, 0.25, 0.5, 0.75]) {
    const sample = p.clone().lerp(b, t)
    assert.ok(!inGorge(sample.x, sample.z))
  }
  locate(p, 1 / 3)
  assert.equal(guide.index, i)
  assert.ok(guide.remaining > 0 && guide.remaining < lengthM)
}
assert.deepEqual([...guide.visited], [0, 1, 2])
assert.equal(guide.next, 0)
locate(sideRoads[2][38], 1)
assert.ok(guide.offset > 25)
locate(basinEntry, 1)
assert.equal(guide.offset, 0)
assert.equal(guide.visited.size, 3)
resetGuide(false)
assert.equal(guide.visited.size, 0)
assert.equal(passSites.length, 4)
let length = 0
const crossings = new Set()
for (const road of sideRoads) {
  for (const q of [road[0], road.at(-1)])
    assert.ok(network.some((line) => line !== road && line.some((p) => q.distanceTo(p) < 8)))
  road.forEach((p, i) => {
    if (i) length += p.distanceTo(road[i - 1])
    assert.ok(!inGorge(p.x, p.z))
    if (Math.abs(p.x - riverX(p.z)) < rimWidth(p.z))
      crossings.add(bridges.find((b) => Math.abs(p.z - b) < 1))
    if (Math.abs(p.z - railZ) < 4) assert.ok(trestles.every((x) => Math.abs(x - p.x) > 5))
    for (const { x, z } of cabins) assert.ok(Math.abs(p.x - x) > 10 || Math.abs(p.z - z) > 8)
  })
}
assert.deepEqual([...crossings], bridges)
const storm = basinEntry
const headStart = trainX(storm.time) - stormX(storm.weather)
assert.ok(headStart > 105)
assert.ok(basinEntry.x - stormX(storm.weather) > 300)
assert.ok(trainX(storm.time + 26) < stormX(storm.weather + 26))
console.log(
  'Loop connected, both crossings passable, freight overtaken. Added roads',
  Math.round(length),
  'm',
)
