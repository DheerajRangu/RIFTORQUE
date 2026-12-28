import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { ridge, onRidge } from './metro-map'
import { strata } from './field'

const center = -1395
const rocks: { body: R.RigidBody; mesh: T.Mesh; radius: number; z: number; delay: number }[] = []
let age = -1
export function initSlide(scene: T.Scene, world: R.World) {
  const geo = new T.DodecahedronGeometry(1, 0)
  const material = new T.MeshStandardMaterial({ map: strata, color: 0xaba59c, roughness: 0.93 })
  for (let i = 0; i < 7; i++) {
    const z = center + 3 * (i - 3),
      radius = 0.82 + 0.17 * (i % 4)
    const mesh = new T.Mesh(geo, material)
    mesh.scale.set(radius, radius * 1.08, radius)
    mesh.visible = false
    scene.add(mesh)
    const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    world.createCollider(R.ColliderDesc.ball(radius).setRestitution(0.22), body)
    body.setEnabled(false)
    rocks.push({ body, mesh, radius, z, delay: ((i * 3) % 7) * 0.29 })
  }
}
export function resetRockfall() {
  age = -1
  for (const r of rocks) {
    r.body.setEnabled(false)
    r.mesh.visible = false
  }
}
export function advanceSlide(dt: number, p: T.Vector3, driving: boolean) {
  const distance = Math.abs(p.z - center)
  if (distance > 146 || Math.abs(p.x + 1440) > 260) {
    if (age >= 0) resetRockfall()
    return false
  }
  const trigger = age < 0 && driving && distance < 88 && onRidge(p.x, p.z)
  if (trigger) age = 0
  if (age < 0 || age > 8) return false
  age += dt
  for (const { body, mesh, radius, z, delay } of rocks) {
    const t = age - delay
    if (t < 0) continue
    if (t > 4.9) {
      if (mesh.visible) {
        mesh.visible = false
        body.setEnabled(false)
      }
      continue
    }
    const floor = ridge(z)
    // Release, impact, then two progressively smaller ballistic bounces.
    const bounce = t - 1.6
    const arc =
      bounce < 0
        ? 12.5568 - 4.905 * t * t
        : Math.max(
            0,
            bounce * (5.4 - 4.905 * bounce),
            (bounce - 1.101) * (2.3 - 4.905 * (bounce - 1.101)),
          )
    const x = floor.x - 17 + 7.15 * t
    const sink = Math.max(0, t - 3.9)
    mesh.position.set(x, floor.y + radius + arc - 4.905 * sink * sink, z)
    mesh.rotation.set(t * 0.8, delay, (-7.15 * t) / radius)
    if (!mesh.visible) {
      mesh.visible = true
      body.setTranslation(mesh.position, true)
      body.setEnabled(true)
    }
    if (t > 3.91) {
      if (body.isEnabled()) body.setEnabled(false)
    } else body.setNextKinematicTranslation(mesh.position)
  }
  return trigger
}
