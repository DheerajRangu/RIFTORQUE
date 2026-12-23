import assert from 'node:assert/strict'
import { runState, walls, breach, bounty } from '../src/wanted-rules.ts'

for (const hz of [15, 30, 60, 90]) {
  const run = runState()
  const levels = []
  while (run.gate < walls.length) {
    const wall = walls[run.gate]
    const hit = breach(run, 1 / hz, wall.gold * 5 - 7.5, 0, run.lastZ - 94 / hz)
    if (hit) {
      assert.equal(hit.gold, true)
      assert.equal(hit.won, run.gate === 6)
      levels.push(wall.stars)
    }
  }
  assert.deepEqual(levels, [3, 5, 7, 8, 9, 10])
  assert.equal(run.gold, 6)
  assert.equal(bounty(run, true), 19225)
  assert.equal(bounty(run, false), 7725)
  assert.equal(breach(run, 1, 0, 0, -1760), undefined)
}
assert.equal(breach(runState(), 85, 1, 0, 1550), 'Time expired')
assert.equal(breach(runState(), 1, 26, 0, 1550), 'Left the avenue')
for (const [x, y] of [
  [13, 0],
  [2, 4],
]) {
  const run = runState()
  breach(run, 5, x, y, 1205)
  assert.equal(breach(run, 0.1, x, y, 1198), 'Missed barricade')
}
const red = runState()
breach(red, 5, -2, 0, 1201)
assert.deepEqual(breach(red, 0.1, -2, 0, 1199), { lane: 1, gold: false, won: false })
assert.equal(red.gold, 0)
assert.equal(breach(red, 0.1, -2, 0, 1201), undefined)
console.log('Most Wanted · six gates, swept crossings, misses, time limit and payouts passed at 15–90 Hz')

for (const hz of [15, 30, 60, 90]) {
  const run = runState(8475)
  assert.equal(run.remaining, 70)
  assert.equal(run.course.length, 8)
  assert(run.course.every((wall) => wall.stars === 10))
  for (let frame = 0; frame < hz * 70; frame++) {
    const wall = run.course[run.gate]
    const result = breach(run, 1 / hz, wall.gold * 5 - 7.5, 0, run.lastZ - 65 / hz)
    if (!result) continue
    assert.equal(result.gold, true)
    if (result.won) break
  }
  assert.equal(run.gold, 8)
  assert.equal(bounty(run, false), 16950)
  assert.equal(breach(runState(8475), 70, 0, 0, 1500), 'Time expired')
}
console.log('Overtime · ten stars, eight barriers, deadline and doubled credits passed')
