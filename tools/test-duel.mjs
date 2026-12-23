import assert from 'node:assert/strict'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {
  initOpponent,
  gridOpponent,
  opponent as r,
  stopOpponent,
  steerOpponent,
  syncOpponent,
} from '../src/duel.ts'
import { beginWorld, expedition as e, routeFor, worlds } from '../src/league.ts'
import { wakeStep, wakeState } from '../src/slipstream.ts'
await R.init()
const dt = 1 / 90,
  world = new R.World({ x: 0, y: -9.81, z: 0 })
world.timestep = dt
const shape = () =>
  R.ColliderDesc.cuboid(1.07, 0.65, 2.4).setTranslation(0, 0.66, 0).setFriction(0.08).setRestitution(0.15)
initOpponent(world, shape())
const root = new T.Group()
const human = world.createRigidBody(
  R.RigidBodyDesc.dynamic().setGravityScale(0).lockRotations().setCcdEnabled(true),
)
world.createCollider(shape(), human)
const start = new T.Vector3(2.55, 0, 1360)
function grid(map, paid = false) {
  stopOpponent()
  beginWorld(map, map * 2)
  gridOpponent(root, map, paid, map ? routeFor(map) : [start, e.route.at(-1)], e.route)
}
function step() {
  steerOpponent(dt, human.translation(), 0, -human.linvel().z, true)
  world.step()
  syncOpponent(world, human)
}
human.setTranslation({ x: 0, y: 0, z: 1600 }, true)
for (const paid of [false, true]) {
  for (let i = 0; i < worlds.length; i++) {
    grid(i, paid)
    let t = 0
    while (t < 160 && r.progress < 1) {
      step()
      t += dt
    }
    console.log(i, paid, t.toFixed(1), r.nextGate, r.recoveries)
    assert.equal(r.nextGate, e.route.length, worlds[i].name + ' ' + JSON.stringify(root.position))
  }
}
grid(0)
human.setTranslation({ x: -1.05, y: 0, z: 1320 }, true)
for (let i = 0; i < 360; i++) step()
assert.ok(root.position.z < 1320, 'overtake a stopped car')
assert.equal(r.contacts, 0)
grid(0)
human.setTranslation({ x: -1.05, y: 0, z: 1370 }, true)
human.setLinvel({ x: 0, y: 0, z: -35 }, true)
for (let i = 0; i < 30; i++) step()
assert.ok(r.contacts > 0 && human.linvel().z > -32, 'rear impact transfers momentum')
for (let i = 0; i < 2800 && r.progress < 1; i++) step()
assert.equal(r.progress, 1, 'continued after contact')
for (const hz of [15, 30, 60, 90]) {
  const w = wakeState()
  for (let j = 0; j < 1.2 * hz; j++) wakeStep(w, 1 / hz, 14, 0, true, false)
  assert.ok(w.ready > 0)
  wakeStep(w, 1 / hz, 10, 3, true, false)
  assert.ok(w.boost > 1)
  const clipped = { ...w }
  wakeStep(clipped, 1 / hz, 2, 1, true, true)
  wakeStep(clipped, 1 / hz, -6, 3, true, false)
  assert.equal(clipped.boost, 0)
  assert.equal(clipped.clean, false, 'contact cancels the pending pass')
  wakeStep(w, 1 / hz, -6, 3, true, false)
  assert.ok(w.clean)
  wakeStep(w, 1 / hz, 0, 0, true, true)
  assert.equal(w.boost, 0)
}
stopOpponent()
assert.equal(r.active, false)
world.free()
console.log('All routes, stake variants, overtake, collision recovery and draft OK')
