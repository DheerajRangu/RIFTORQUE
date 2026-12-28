import assert from 'node:assert/strict'
import { skyRun, skyStart, limit, gates, raceStep } from '../src/skyport-course.ts'
import { onRunway } from '../src/metro-map.ts'

const start = { ...skyStart, y: skyStart.altitude }
function reset() {
  Object.assign(skyRun, { active: true, index: 0, elapsed: 0 })
}
reset()
assert.equal(raceStep(start, start, 10, false), '')
assert.equal(skyRun.elapsed, 0)
let prev = start
for (const gate of gates) {
  const after = { ...gate, z: gate.z - 1 }
  assert.equal(raceStep(prev, after, 3, false), gate === gates.at(-1) ? 'Finish' : '')
  prev = after
}
assert.ok(skyRun.elapsed < 21 && skyRun.elapsed > 20)
reset()
assert.equal(raceStep(start, { ...gates[0], x: 1100 }, 1, false), 'Gate missed')
reset()
assert.equal(raceStep(start, { ...start, z: -35 }, limit, false), 'Time up')
reset()
assert.equal(raceStep(start, start, 0, true), 'Off course')
reset()
// Crossing at the middle of a simulation step counts even if its endpoint is outside.
assert.equal(
  raceStep({ ...gates[0], x: 1054, z: -104 }, { ...gates[0], x: 1086, z: -108 }, 0.04, false),
  '',
)
assert.equal(skyRun.index, 1)
assert.ok(onRunway(1070, -150))
assert.ok(!onRunway(1070, -355))
assert.ok(!onRunway(1091, -150))
console.log('Skyport start, sweep, finish, miss, timeout, cancellation and runway bounds passed')
