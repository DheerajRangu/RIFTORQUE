import assert from 'node:assert/strict'
import {
  titan as t,
  startTitan,
  stepTitan,
  phase,
  titanShot,
  titanReward,
  escaped,
} from '../src/titan-rules.ts'
import { paradise as mode, clearParadise, ignite, advanceBlasts } from '../src/paradise-rules.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 120]) {
  const advance = (seconds) => {
    let damage = 0
    for (let i = 0; i < seconds * hz; i++) {
      damage += stepTitan(1 / hz)
      advanceBlasts(1 / hz, noop, noop)
    }
    return damage
  }
  startTitan()
  advance(2)
  assert.equal(mode.left, 72)
  assert.equal(titanShot(10), 'Miss')
  assert(!ignite(0))
  mode.started = true
  assert.equal(titanShot(44), 'Miss')
  for (let i = 0; i < 3; i++) {
    advance(2)
    assert.equal(titanShot(40), 'Armour')
  }
  assert.equal(phase(), 'Drone')
  assert.equal(stepTitan(5, 120), 0)
  assert.equal(t.cycle, 0)
  assert.equal(titanShot(30), 'Blocked')
  assert.equal(advance(5), 18)
  for (let i = 0; i < 3; i++) {
    advance(2)
    assert.equal(titanShot(50), 'Drone')
  }
  assert.equal(phase(), 'Core')
  assert.equal(titanShot(20), 'Blocked')
  assert.equal(advance(4), 26)
  for (let i = 0; i < 2; i++) {
    advance(3)
    assert.equal(titanShot(40), 'Miss')
    assert.equal(titanShot(33), 'Core')
  }
  assert.equal(phase(), 'Down')
  assert.equal(titanReward(), 5200 + 40 * Math.floor(mode.left))
  assert.equal(titanShot(10), 'Miss')
  startTitan()
  assert.equal(t.misses, 0)
  assert.equal(t.plates, 3)
  mode.started = true
  advance(73)
  assert(!titanReward())
  assert.equal(titanShot(12), 'Miss')
  clearParadise()
  assert.equal(stepTitan(1), 0)
  assert(!escaped())
}
console.log('Titan timing, damage, range, timeout and reset OK')
