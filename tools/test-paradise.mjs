import assert from 'node:assert/strict'
import {
  paradise as c,
  clearParadise,
  ignite,
  advanceBlasts,
  targets,
  spans,
  score,
  reward,
  gap,
  delay,
} from '../src/paradise-rules.ts'
import { unit, at, islandHeight } from '../src/geography.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 90]) {
  clearParadise(true)
  advanceBlasts(3, noop, noop)
  assert.equal(c.left, 120)
  const shots = new Set(),
    drops = new Set()
  const tick = (seconds) => {
    for (let i = 0; i < seconds * hz; i++)
      advanceBlasts(
        1 / hz,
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
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i]
    assert(ignite(3 * i))
    assert(!ignite(3 * i))
    tick(2)
    assert.equal(shots.size, (i + 1) * 3)
    assert(!gap(s.center))
    assert(s.age < delay)
    tick(2)
    assert.equal(drops.size, i + 1)
    assert(gap(s.center))
    assert(!gap(s.center + 32))
    for (let j = s.first; j < s.end; j++) {
      const p = at(j * unit)
      assert(islandHeight(p.x, p.z) < -16)
    }
    assert.equal(score(0, 0), (i + 1) * 2000)
  }
  assert.equal(c.best, 3)
  assert.equal(reward(5999), 0)
  assert.equal(reward(6000), 3000)
  assert.equal(score(1, 2), 12380)
  ignite(19)
  tick(2)
  assert.equal(shots.size, 21)
  assert.equal(c.drops, 6)
  tick(120)
  assert.equal(c.left, 0)
  clearParadise()
  assert(!ignite(1))
  assert(targets.every((t) => t.age === -1 && t.fuse === -1))
  assert(!spans.some((s) => gap(s.center)))
}
console.log(
  'Paradise · six bridge gaps, 27 tanker slots, chains, reset, deadline and rewards at 15–90 Hz passed',
)
