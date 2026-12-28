import assert from 'node:assert/strict'
import {
  alleyX,
  lantern,
  driftStep,
  startLantern,
  alleyStart,
  alleyFinish,
} from '../src/lantern-course.ts'
for (const reverse of [true, false]) {
  const z = reverse ? alleyFinish : alleyStart.z,
    sign = reverse ? 1 : -1
  const step = (n, intensity = 1) =>
    driftStep(0.1, alleyX(z + n * sign), z + n * sign, intensity, false)
  startLantern(reverse)
  assert.equal(step(0), '')
  assert.equal(lantern.elapsed, 0)
  step(10)
  const score = lantern.score
  step(6)
  step(10)
  step(10)
  assert.equal(lantern.score, score)
  assert.equal(step(126), 'Clear')
  startLantern(reverse)
  assert.equal(step(126, 0), 'More drift needed')
  startLantern(reverse)
  assert.equal(step(-7), 'Off course')
  startLantern(reverse)
  assert.equal(driftStep(21, -270, z + sign, 0, false), 'Time up')
  startLantern(reverse)
  assert.equal(driftStep(0.1, -270, z, 1, true), 'Off course')
}
console.log('Both directions, reverse farming, minimum drift, timeout and cancellation passed')
