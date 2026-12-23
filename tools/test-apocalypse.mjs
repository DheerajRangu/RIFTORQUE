import assert from 'node:assert/strict'
import {
  convoy as c,
  convoyState,
  shelter,
  moveConvoy,
  interceptDrone,
  escortPay,
  pace,
  targetSpeed,
} from '../src/apocalypse-rules.ts'
for (const hz of [15, 30, 60, 90]) {
  for (const defend of [true, false]) {
    Object.assign(c, convoyState())
    let hits = 0
    for (let i = 0; i < 100 * hz && c.distance < shelter && c.health; i++) {
      if (moveConvoy(1 / hz, 14)) hits++
      if (defend && c.lock && c.lock < 2.9) {
        assert.equal(interceptDrone(40), false)
        assert.equal(interceptDrone(39), true)
        assert.equal(interceptDrone(39), false)
      }
    }
    if (defend) {
      assert.equal(c.saves, 6)
      assert.equal(c.health, 100)
      assert.equal(c.distance, shelter)
      assert.equal(escortPay(c.health, c.saves), 8900)
    } else {
      assert.equal(c.health, 0)
      assert.equal(hits, 5)
    }
  }
  Object.assign(c, convoyState())
  moveConvoy(1, 110)
  assert.equal(c.health, 97)
  assert.equal(targetSpeed(12), pace(c.distance))
  assert.equal(targetSpeed(100), 55)
  assert.equal(targetSpeed(-100), 0)
}
console.log(
  'Escort attacks, pulse range, convoy separation, cruise limiter, success and loss passed at 15–90 Hz',
)
