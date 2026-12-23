import * as T from 'three'
import { elevation } from './grades'

// A short burst of falling rock followed by a quiet interval. Preallocate the
// projectiles and their luminous wakes once per visit to the colony.
export function marsShower(parent: T.Group) {
  const rock = new T.IcosahedronGeometry(1, 1)
  const core = new T.MeshStandardMaterial({ color: '#382620', emissive: '#9b2f09', flatShading: true })
  const wake = new T.ConeGeometry(1, 1, 10)
  const flame = new T.MeshBasicMaterial({
    color: '#ff7c24',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const streak = new T.MeshBasicMaterial({
    color: '#ffe7ab',
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  })
  const up = new T.Vector3(0, 1, 0),
    v = new T.Vector3()
  const rocks = Array.from({ length: 7 }, () => {
    const body = new T.Mesh(rock, core),
      tail = new T.Mesh(wake, flame),
      hot = new T.Mesh(wake, streak)
    parent.add(body, tail, hot)
    body.visible = tail.visible = hot.visible = false
    return { body, tail, hot, age: -1, goal: new T.Vector3(), radius: 1, dx: 0 }
  })
  let age = 0,
    index = 0
  return (pos: T.Vector3, dt: number, speed: number, boom?: (point: T.Vector3) => void) => {
    if (!boom) {
      if (age) {
        for (const r of rocks) {
          r.age = -1
          r.body.visible = r.tail.visible = r.hot.visible = false
        }
        age = index = 0
      }
      return
    }
    age += dt
    if (age > 22) {
      age -= 22
      index = 0
    }
    if (index < 16 && age >= 0.25 + index * 0.53) {
      const r = rocks[index % rocks.length],
        side = index % 2 ? 1 : -1
      const x = pos.x + side * (5 + ((index * 7) % 12))
      r.goal.set(
        x,
        elevation(10, x) + 0.8,
        pos.z - Math.min(108, 26 + Math.max(0, speed) * 1.5 + ((index * 5) % 16)),
      )
      r.age = 0
      r.dx = (index % 3 === 0 ? -1 : 1) * 28
      r.radius = 1.1 + (index % 4) * 0.34
      r.body.scale.set(r.radius, r.radius * 0.79, r.radius * 1.13)
      r.body.visible = r.tail.visible = r.hot.visible = true
      index++
    }
    for (const r of rocks) {
      if (r.age < 0) continue
      r.age += dt
      const t = r.age / 1.48
      if (t >= 1) {
        boom(r.goal.clone())
        r.age = -1
        r.body.visible = r.tail.visible = r.hot.visible = false
        continue
      }
      const h = 1 - t
      r.body.position.set(r.goal.x + r.dx * h, r.goal.y + 68 * h - 13 * h * h, r.goal.z - 16 * h)
      r.body.rotation.set(6 * t, 5 * t, 3 * t)
      v.set(r.dx, 68 - 26 * h, -16).normalize()
      for (const mesh of [r.tail, r.hot]) {
        const length = mesh === r.tail ? 22 : 15,
          width = r.radius * (mesh === r.tail ? 1.23 : 0.68)
        mesh.scale.set(width, length, width)
        mesh.quaternion.setFromUnitVectors(up, v)
        mesh.position.copy(r.body.position).addScaledVector(v, length * 0.5)
      }
    }
  }
}
