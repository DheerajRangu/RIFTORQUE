import assert from 'node:assert/strict'
import {
  beginOutbreak,
  fire,
  stepOutbreak,
  run as s,
  zone,
  live,
  kits,
  reward,
  lane,
  horde,
  inSight,
} from '../src/outbreak-rules.ts'
import { paradise as mode, clearParadise, advanceBlasts, ignite } from '../src/paradise-rules.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 90, 120]) {
  const dt = 1 / hz
  for (const kit of [0, 1]) {
    const tick = (z, speed = 0, boost = false, x = lane) => {
      advanceBlasts(dt, noop, noop)
      return stepOutbreak(dt, x, z, speed, boost)
    }
    beginOutbreak(kit)
    assert(live() && !ignite(0))
    tick(880)
    assert.equal(s.fuel, 100)
    assert.equal(mode.left, 85)
    assert(!fire(lane, s.bossZ + 20))
    mode.started = true
    let z = 880,
      damage = 0
    while (!s.loss && !s.escaped) {
      const v = inSight(lane, z) ? 16 : 34
      if (inSight(lane, z) && !s.delay) {
        assert(fire(lane, z))
        assert(!fire(lane, z))
      }
      z -= v * dt
      damage += tick(z, v)
    }
    assert.equal(s.saved, 6)
    assert(s.escaped && damage < 100 && reward() >= 6000)
    assert(horde.length === 84)
    beginOutbreak(kit)
    assert(s.kills === 0 && s.ammo === kits[kit].ammo && s.saved === 0)
    mode.started = true
    tick(zone().pickup)
    assert(!s.riders)
    assert(!fire(24, s.bossZ))
    assert(!fire(lane, 2000))
    s.ammo = 0
    assert(!fire(lane, s.bossZ))
    assert(tick(s.bossZ, 24, true) > 0)
    assert.equal(s.bossHP, 0)
    tick(zone().pickup)
    assert(s.riders)
    s.fuel = 10
    tick(zone().home)
    assert(s.fuel > 30 && s.ammo === kits[kit].reload)
    assert.equal(s.wave, 1)
    assert.equal(s.saved, 2)
    assert.equal(horde.filter((m) => m.alive).length, 66)
    s.fuel = 0.001
    tick(0, 30)
    assert.equal(s.loss, 'Out of fuel')
    assert.equal(reward(), 0)
    beginOutbreak(kit)
    mode.started = true
    const target = horde[0]
    for (const m of horde) m.alive = m === target
    target.x = 0
    target.z = 879
    tick(880, 24, false, 0)
    assert(!target.alive && target.down > 0 && target.vz < 0)
    assert(Math.abs(target.x) >= 1.55)
    assert.equal(s.kills, 1)
    for (let i = 0; i < hz * 2; i++) tick(880, 24, false, 0)
    assert.equal(s.kills, 1)
    assert.equal(target.down, 0)
    assert(target.z < 878)
    beginOutbreak(kit)
    mode.started = true
    target.x = s.bossX + 1
    target.z = s.bossZ
    assert(fire(lane, s.bossZ + 25))
    assert(!target.alive && target.vx > 0 && target.down > 0)
    beginOutbreak(kit)
    assert(horde.every((m) => !m.down && !m.vx && !m.vz))
    mode.started = true
    // With the car turned broadside, clearance is measured along world Z.
    for (const m of horde) m.alive = m === target
    target.x = -1
    target.z = 880
    stepOutbreak(dt, 0, 880, 16, false, Math.PI / 2)
    assert(Math.abs(target.z - 880) >= 1.55 && target.down > 0)
    beginOutbreak(kit)
    mode.started = true
    mode.left = 0.001
    tick(880)
    assert(s.loss)
    clearParadise()
    assert(!live() && !fire(lane, s.bossZ))
  }
}
console.log('Both vehicles, waves, rescue gates, ammo, fuel, timeout and resets passed')
