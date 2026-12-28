import type * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { depth } from './heist-rules'

let physics: R.World, chassis: R.RigidBody
const convoy: R.RigidBody[] = []
let passage: R.RigidBody
export const heistDrive = { below: false, loan: -1 }
export function bindHeist(w: R.World, body: R.RigidBody) {
  physics = w
  chassis = body
}
export function clearHeistPhysics() {
  heistDrive.below = false
  heistDrive.loan = -1
  for (const b of convoy) b.setEnabled(false)
  passage?.setEnabled(false)
}
export function syncConvoy(vehicles: T.Group[]) {
  for (const [i, g] of vehicles.entries()) {
    let b = convoy[i]
    if (!b) {
      b = physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setEnabled(false))
      physics.createCollider(
        R.ColliderDesc.cuboid(i ? 1 : 1.4, i ? 0.7 : 1.38, i ? 2.34 : 4.7).setTranslation(
          0,
          i ? 0.74 : 1.42,
          0,
        ),
        b,
      )
      convoy.push(b)
    }
    if (!b.isEnabled()) {
      b.setTranslation(g.position, true)
      b.setRotation(g.quaternion, true)
      b.setEnabled(true)
    }
    b.setNextKinematicTranslation(g.position)
    b.setNextKinematicRotation(g.quaternion)
  }
}
export function takeCar(id: number) {
  for (const b of convoy) b.setEnabled(false)
  heistDrive.loan = id
}
export function descend(pos: T.Vector3, speed: number, z=260) {
  if (!passage) {
    passage = physics.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, depth, 0))
    for (const s of [-1, 1]) {
      physics.createCollider(
        R.ColliderDesc.cuboid(0.5, 6, 320)
          .setTranslation(10.5 * s, 5, 0)
          .setFriction(0.06),
        passage,
      )
      physics.createCollider(R.ColliderDesc.cuboid(11, 5, 0.5).setTranslation(0, 5, 318 * s), passage)
    }
  }
  passage.setEnabled(true)
  heistDrive.below = true
  pos.set(0, depth, z)
  chassis.setTranslation(pos, true)
  chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true)
  chassis.setLinvel({ x: 0, y: 0, z: -speed }, true)
}
