import assert from 'node:assert/strict'
import { roll, startRoll, resetRoll, rollStep, inDodgeWindow } from '../src/air-roll.ts'
for (const hz of [15, 30, 60, 90, 120]) {
  for (const left of [false, true]) {
    resetRoll()
    assert.ok(startRoll(left))
    assert.ok(!startRoll(!left))
    let d = 0
    for (let i = 0; i < 2 * hz; i++) {
      d += rollStep(1 / hz, true) / hz
      if (i === Math.floor(0.4 * hz)) assert.ok(inDodgeWindow())
      if (i === Math.floor(0.9 * hz)) assert.ok(!inDodgeWindow())
    }
    assert.ok(Math.abs(d - (left ? -8.6 : 8.6)) < 1e-6)
    assert.equal(roll.angle, 0)
    assert.ok(!startRoll(left))
    for (let i = 0; i < 2 * hz + 1; i++) rollStep(1 / hz, true)
    assert.ok(startRoll(!left))
    rollStep(0.3, true)
    assert.ok(inDodgeWindow())
    assert.equal(rollStep(1 / hz, false), 0)
    assert.equal(roll.angle, 0)
    assert.ok(!inDodgeWindow())
  }
}
console.log('Air roll direction, distance, timing, cooldown and interruption passed at 15–120 Hz')
