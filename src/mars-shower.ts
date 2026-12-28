import {bolide} from './bolide'
import * as T from 'three'
import { elevation } from './grades'

// A short burst of falling rock followed by a quiet interval. Preallocate the
// projectiles and their luminous wakes once per visit to the colony.
export function marsShower(parent: T.Group) {
  const v=new T.Vector3()
  const rocks=Array.from({length:7},()=>{
    const {root:body,animate}=bolide()
    parent.add(body)
    body.visible=false
    return {body,animate,age:-1,goal:new T.Vector3(),radius:1,dx:0}
  })
  let age = 0,
    index = 0
  return (pos: T.Vector3, dt: number, speed: number, boom?: (point: T.Vector3) => void) => {
    if (!boom) {
      if (age) {
        for (const r of rocks) {
          r.age = -1
          r.body.visible = false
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
      r.body.visible = true
      index++
    }
    for (const r of rocks) {
      if (r.age < 0) continue
      r.age += dt
      const t = r.age / 1.48
      if (t >= 1) {
        boom(r.goal.clone())
        r.age = -1
        r.body.visible = false
        continue
      }
      const h = 1 - t
      r.body.position.set(r.goal.x + r.dx * h, r.goal.y + 68 * h - 13 * h * h, r.goal.z - 16 * h)
      v.set(r.dx, 68 - 26 * h, -16).normalize()
      r.animate(t,v,r.radius)
    }
  }
}
