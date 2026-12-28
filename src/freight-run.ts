import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { serviceVehicle, serviceBrake } from './transit'
import { earn } from './garage'

export const freight = {
  active: false,
  started: false,
  scan: 0,
  z: -97,
  speed: 18,
  collapsed: false,
}
let truck: T.Group, rigid: R.RigidBody
const line = document.getElementById('freightLine')!
const point = new T.Vector3()
function place() {
  truck.position.set(647.35, 0, freight.z)
  point.copy(truck.position)
}
export function initFreight(world: R.World, scene: T.Scene) {
  truck = serviceVehicle('delivery')
  const beacon = new T.Mesh(
    new T.BoxGeometry(1.65, 0.13, 0.42),
    new T.MeshBasicMaterial({ color: 0xffa12b }),
  )
  beacon.position.set(0, 2.92, 0)
  truck.add(beacon)
  const tape = new T.Mesh(new T.BoxGeometry(0.91, 0.25, 0.04), beacon.material)
  for (const s of [-1, 1]) {
    const stripe = tape.clone()
    stripe.position.set(0.45 * s, 1.84, 2.71)
    stripe.rotation.z = s * 0.37
    truck.add(stripe)
  }
  truck.traverse((o) => o.layers.enable(5))
  scene.add(truck)
  rigid = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
  world.createCollider(R.ColliderDesc.cuboid(1.16, 1.4, 2.61).setTranslation(0, 1.41, 0), rigid)
  stopFreight()
}
export function stopFreight() {
  freight.active = false
  truck.visible = false
  rigid.setEnabled(false)
  line.hidden = true
}
export function beginFreight() {
  Object.assign(freight, {
    active: true,
    started: false,
    scan: 0,
    z: -97,
    speed: 18,
    collapsed: false,
  })
  place()
  truck.visible = true
  rigid.setTranslation(point, true)
  rigid.setEnabled(true)
  line.hidden = false
  line.textContent = 'Pier 6 · Accelerate and stay beside the orange truck'
}
export function chaseStep(dt: number, p: T.Vector3, speed: number, collapse: () => void) {
  if (!freight.active) {
    if (!truck.visible) return
    freight.z -= dt * freight.speed
    if (Math.abs(p.z - freight.z) > 120 || freight.z < -550) return stopFreight()
    place()
    rigid.setNextKinematicTranslation(point)
    return
  }
  freight.started ||= Math.abs(speed) > 0.2
  if (!freight.started) return
  // Slow under the second crane, then sprint towards the north exit.
  const braking = freight.z < -143 && freight.z > -177
  freight.speed = T.MathUtils.damp(freight.speed, braking ? 13 : freight.z < -177 ? 27 : 18, 2, dt)
  serviceBrake(truck, braking)
  freight.z -= freight.speed * dt
  place()
  rigid.setNextKinematicTranslation(point)
  if (!freight.collapsed && freight.z < -148) {
    freight.collapsed = true
    collapse()
  }
  const side = point.x - p.x
  const tracking = side > 2.3 && side < 7.6 && Math.abs(p.z - point.z) < 9 && p.y < 1.3 && speed > 6
  freight.scan = T.MathUtils.clamp(freight.scan + dt * (tracking ? 1 : -0.6), 0, 1.25)
}
export function reportFreight(p: T.Vector3, invalid: boolean) {
  if (!freight.active) return ''
  const lost = invalid || Math.abs(p.x - 640) > 12 || p.z > -48 || freight.z < -333
  const done = freight.scan >= 1.25
  if (done || lost) {
    freight.active = false
    line.hidden = true
    if (lost) return 'Pier 6 · Truck lost'
    earn(180)
    return 'Pier 6 · Manifest recovered · +180 CR'
  }
  if (freight.started) {
    const gap = p.z - freight.z
    const hint =
      gap > 9
        ? 'Close ' + Math.round(gap) + ' m'
        : gap < -9
          ? 'Brake · Truck behind'
          : 'Match speed on the left'
    const text =
      hint +
      ' · Scan ' +
      Math.floor(80 * freight.scan) +
      '% · ' +
      Math.ceil(333 + freight.z) +
      ' m left'
    if (line.textContent !== text) line.textContent = text
  }
  return ''
}
