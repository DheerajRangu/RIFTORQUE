import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { carPath, sweep, touches, walker, react } from '../src/sidewalk.ts'
const car = carPath()
function pass(x0, z0, x, z, yaw = 0, h = 0, dt = 0.1, enabled = true) {
  car.start.set(x0, h, z0)
  sweep(car, new Vector3(x, h, z), yaw, dt, enabled)
}
pass(0, 4, 0, -4)
assert(touches(car, 0, 0, 1.92))
assert(!touches(car, 1.5, 0, 1.92))
pass(0, -4, 0, 4)
assert(touches(car, 0, 0, 1.92))
pass(-4, 0, 4, 0, Math.PI / 2)
assert(touches(car, 0, 0, 1.92))
assert(!touches(car, 0, 1.6, 1.92))
pass(0, 4, 0, -4, 0, 3)
assert(!touches(car, 0, 0, 1.92))
pass(0, 100, 0, -4)
assert.equal(car.speed, 0)
pass(0, 0, 0, 0)
assert.equal(car.speed, 0)
for (const fps of [15, 30, 60, 90]) {
  for (const sign of [-1, 1]) {
    for (const speed of [5, 63]) {
      const w = walker()
      w.road = 0
      const dt = 1 / fps
      let count = 0,
        dodged = false,
        fell = false
      for (let i = 0; i < 7 * fps; i++) {
        const next = sign * (21 - i * dt * speed)
        pass(13, next + sign * speed * dt, 13, next, 0, 0, dt)
        if (react(w, car, dt, false, 0, 13, 1.9)) count++
        dodged ||= !!w.dodge
        fell ||= w.fallen > 0.75
      }
      assert.equal(count, speed > 8 ? 1 : 0)
      if (speed < 8) assert(dodged)
      assert.equal(fell, speed > 8)
      assert.equal(w.elapsed, Infinity)
      assert.equal(w.fallen, 0)
    }
  }
}
pass(13, 3, 13, 2, 0, 0, 0.1, false)
const w = walker()
w.road = 0
assert.equal(react(w, car, 0.1, false, 0, 13, 1.9), 0)
pass(13, 3, 13, 2.5)
assert(react(w, car, 0.1, false, 0, 13, 1.9))
for (let i = 0; i < 16; i++) assert.equal(react(w, car, 0.1, false, 0, 13, 1.9), 0)
assert.equal(w.elapsed, Infinity)
console.log(
  'Forward, reverse, rotation, glancing clearance, altitude, teleport, slow avoidance, fast collision, recovery and cooldown passed at 15–90 Hz.',
)
