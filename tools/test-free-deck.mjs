import assert from 'node:assert/strict'
import { unit } from '../src/geography.ts'
import {
  spans, paradise, delay, gap, clearParadise, advanceDeck, bridgeClearance, fractureDeck,
} from '../src/paradise-rules.ts'

for (const hz of [15, 30, 60, 90]) {
  clearParadise()
  assert.equal(fractureDeck(80), false)
  for (const [i, b] of spans.entries()) {
    const cracks = [], drops = []
    assert(fractureDeck(b.center))
    assert(!fractureDeck(b.center))
    const left = b.first * unit, right = b.end * unit
    assert(!gap(b.center))
    assert(Math.abs(bridgeClearance(left - 15, 1) - 8) < 1e-6)
    assert(Math.abs(bridgeClearance(right + 15, -1) - 8) < 1e-6)
    for (let n = 1; n <= hz * 6; n++) {
      advanceDeck(1 / hz, (s, side) => {
        assert(s > left && s < right)
        cracks.push(side)
      }, index => drops.push(index))
      if (Math.abs(n / hz - delay) > 1e-6) assert.equal(gap(b.center), n / hz > delay)
    }
    assert.deepEqual(cracks, [-1, 1, -1, 1])
    assert.deepEqual(drops, [i])
    assert(!gap(right + 1))
    assert(!gap(left - 1))
    assert.equal(paradise.points, 0)
  }
}
clearParadise(true)
assert(!fractureDeck(spans[0].center))
assert(spans.every(b => !gap(b.center)))
console.log('All six free-roam spans passed timing, approach, reset and mode isolation checks at 15–90 Hz')
