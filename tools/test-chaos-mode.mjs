import assert from 'node:assert/strict'
import { advanceChaos, chaos as c, resetChaos, payout } from '../src/chaos-state.ts'
for (const hz of [15, 30, 60, 90]) {
  resetChaos(true)
  advanceChaos(20, 0, 0)
  assert.equal(c.elapsed, 0)
  const seen = new Set([1])
  let result
  for (let frame = 1; frame < 230 * hz; frame++) {
    result = advanceChaos(1 / hz, 28, 0)
    seen.add(c.level)
    if (result) {
      assert.equal(result, 'Survived')
      assert.ok(Math.abs(frame - 228 * hz) <= 2)
      break
    }
  }
  assert.equal(result, 'Survived')
  assert.equal(c.left, 0)
  assert.equal(seen.size, 7)
}
resetChaos(true)
advanceChaos(24, 20, 10000)
assert.equal(c.level, 7)
advanceChaos(9, 0, 0)
assert.equal(c.left, 180)
assert.equal(advanceChaos(1, 0, 0), 'Stalled')
c.dodged = 1
c.tricks = 2
c.extra = 1
assert.equal(payout(true), 12730)
assert.equal(payout(false), 4230)
resetChaos()
advanceChaos(500, 50, 500)
assert.equal(c.active, false)
assert.equal(c.level, 1)
assert.equal(c.dodged, 0)
console.log('Chaos progression, 180s survival, idle, stall, reset and rewards passed at 15–90 Hz')
