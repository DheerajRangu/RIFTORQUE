import assert from 'node:assert/strict'
import {
  paradise as c,
  startCascade,
  clearParadise,
  advanceBlasts,
  ignite,
  targets,
  spans,
  extraction,
  cascadeWon,
  gap,
} from '../src/paradise-rules.ts'
for (const fps of [15, 30, 60, 120]) {
  const shots = new Set(),
    drops = new Set()
  const advance = (seconds) => {
    for (let i = 0; i < fps * seconds; i++)
      advanceBlasts(
        1 / fps,
        (k) => {
          assert(!shots.has(k))
          shots.add(k)
        },
        (k) => {
          assert(!drops.has(k))
          drops.add(k)
        },
      )
  }
  startCascade()
  advance(3)
  assert.equal(c.left, 75)
  assert(ignite(24))
  advance(11)
  assert.equal(c.waterfront, 9)
  assert.equal(c.tanks, 9)
  assert.equal(cascadeWon(extraction.x, extraction.z), false)
  assert(ignite(0))
  advance(14)
  assert.equal(c.tanks, 18)
  assert.deepEqual([...drops], [0, 1, 2])
  assert(gap(spans[1].center))
  assert(!gap(spans[3].center))
  assert(cascadeWon(extraction.x, extraction.z))
  assert(!cascadeWon(0, 0))
  advance(55)
  assert(!cascadeWon(extraction.x, extraction.z))
  clearParadise(true)
  shots.clear()
  assert(!c.cascade && targets.every((t) => t.age === -1 && t.fuse === -1))
  assert(!gap(spans[1].center))
  ignite(24)
  advance(12)
  assert.equal(c.tanks, 3)
}
console.log('Cascade chain, extraction, expiry, reset and isolated Paradise OK')
