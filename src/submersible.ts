import * as T from 'three'
import { deepWater, seaLevel, splash } from './overboard'

export const dive = { active: false, rising: false }
let water: T.Group | undefined
function ocean() {
  const group = new T.Group()
  const sphere = new T.SphereGeometry(49, 32, 24)
  const colors = []
  for (let i = 0; i < sphere.attributes.position.count; i++) {
    const h = sphere.attributes.position.getY(i) / 49
    colors.push(
      ...new T.Color('#011227').lerp(new T.Color('#37d7d0'), Math.pow(0.5 + h * 0.5, 2)).toArray(),
    )
  }
  sphere.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  group.add(
    new T.Mesh(sphere, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, fog: false })),
  )
  const particles = new T.BufferGeometry()
  particles.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1200 }, () => Math.random() * 60 - 30),
      3,
    ),
  )
  group.add(
    new T.Points(
      particles,
      new T.PointsMaterial({ size: 0.09, color: 0x8feaff, transparent: true, opacity: 0.52, fog: false }),
    ),
  )
  return group
}
export function endDive() {
  dive.active = dive.rising = false
  if (water) water.visible = false
}
type Pilot = { speed: number; yaw: number; steer: number; climb: number; lift: number; target: number }
export function pilot(scene: T.Scene, p: T.Vector3, s: Pilot, keys: Set<string>, dt: number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  const damp = T.MathUtils.damp
  s.steer = damp(s.steer, axis('KeyA', 'KeyD'), 6, dt)
  s.yaw += s.steer * dt * 1.52
  s.speed = damp(s.speed, axis('KeyW', 'KeyS') * 27, 2, dt)
  const x = p.x - Math.sin(s.yaw) * dt * s.speed,
    z = p.z - Math.cos(s.yaw) * dt * s.speed
  if (deepWater(x, z)) {
    p.x = x
    p.z = z
  } else {
    s.speed = 0
    dive.rising = true
  }
  s.target = dive.rising ? 14 : T.MathUtils.clamp(s.target + axis('KeyE', 'KeyQ') * 12 * dt, -51, -23)
  s.climb = damp(s.climb, T.MathUtils.clamp((s.target - p.y) * 3, -32, 29), 7, dt)
  const before = p.y
  p.y += s.climb * dt
  if ((before - seaLevel) * (p.y - seaLevel) < 0) splash.value.set(x, z, 0, 1)
  s.lift = damp(s.lift, p.y < 0 ? 0.14 : 1, 5, dt)
  if (p.y < -19) {
    if (!water) {
      water = ocean()
      scene.add(water)
    }
    water.visible = true
    water.position.copy(p)
    const points = water.children[1] as T.Points
    const a = points.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      const wrap = (v: number) => ((v + 90) % 60) - 30
      a.setXYZ(
        i,
        wrap(a.getX(i) + Math.sin(s.yaw) * dt * s.speed),
        wrap(a.getY(i) + dt * (2 - s.climb)),
        wrap(a.getZ(i) + Math.cos(s.yaw) * dt * s.speed),
      )
    }
    a.needsUpdate = true
  } else if (water) water.visible = false
  return dive.rising && p.y >= 7
}
