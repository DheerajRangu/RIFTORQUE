import assert from 'node:assert/strict'
import { shardFlight } from '../src/shard-flight.ts'

for (const downward of [0, 2.7, 8.1]) {
  const settled = {}
  shardFlight(Infinity, 13, downward, .35, settled)
  assert.ok(Math.abs(settled.height) < 1e-9)
  assert.ok(Number.isFinite(settled.travel))
  for (const hz of [15, 30, 60, 90]) {
    const sample = {}
    let previous = 0, low = false, bounced = false
    for (let i = 0; i <= 5*hz; i++) {
      shardFlight(i/hz, 13, downward, .35, sample)
      assert.ok(sample.height >= 0 && sample.height <= 13)
      assert.ok(sample.travel >= previous)
      previous = sample.travel
      if (sample.height < .3) low = true
      if (low && sample.height > .6) bounced = true
    }
    assert.ok(bounced)
    assert.deepEqual(sample, settled)
  }
}
console.log('Glass fall, rebound, slide and settled positions passed at 15–90 Hz')
