import assert from 'node:assert/strict'
import { blocks, leg, levels, intercept, crossed, prize, rivalSpeed } from '../src/boss-rules.ts'

for (const hz of [15, 30, 60, 90]) {
  for (const [id, level] of levels.entries()) {
    const speed = rivalSpeed(id, 0)
    assert.ok(speed > rivalSpeed(id, 1))
    assert.ok((3 * leg) / speed < level.limit)
    let hits = 0
    for (let d = 0; d < leg * 3; d += speed / hz) {
      for (const { at, side } of blocks) {
        if (!crossed(d, d + speed / hz, at)) continue
        hits++
        assert.ok(intercept(side * 3, side))
        assert.ok(!intercept(-side * 3, side))
        assert.ok(!crossed(at + 1, at - 1, at))
      }
    }
    assert.equal(hits, 5)
    assert.equal(prize(id, true, 5), level.prize + 3000)
    assert.equal(prize(id, false, 0), level.prize)
  }
}
console.log(
  'Boss Pursuits · three tiers, time limits, roadblock crossings and rewards at 15–90 Hz passed',
)
