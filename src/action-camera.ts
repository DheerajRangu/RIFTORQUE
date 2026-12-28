import { MathUtils, Vector3 } from 'three'

type Shot = 'escape' | 'jump' | 'patrol' | 'traffic' | 'wall' | 'drop'
const smooth = MathUtils.smoothstep
export const director = {
  enabled: true,
  allowed: false,
  kind: 'jump' as Shot,
  strength: 0,
  rate: 1,
  progress: 0,
  side: 1,
  age: 0,
  length: 0,
  cooldown: 0,
  subject: null as Vector3 | null,
}
export function clearShot() {
  Object.assign(director, {
    strength: 0,
    rate: 1,
    progress: 0,
    age: 0,
    length: 0,
    cooldown: 0,
    subject: null,
  })
}
export function beginShot(kind: Shot, side: number, subject: Vector3 | null = null) {
  const d = director
  if (!d.enabled || !d.allowed || d.cooldown > 0 || d.length) return
  d.age = 0
  d.kind = kind
  d.length = kind === 'wall' || kind === 'traffic' ? 1.32 : kind === 'jump' ? 1.13 : kind === 'patrol' ? 1.26 : 1
  d.side = Math.sign(side) || 1
  d.subject = subject
  d.cooldown = kind === 'jump' ? 3.1 : 3.8
}
// Use real frame time for the lens and time ramp. Only the simulation slows.
export function advanceShot(delta: number, allowed: boolean) {
  const d = director
  d.allowed = allowed && d.enabled
  d.cooldown = Math.max(0, d.cooldown - delta)
  if (!d.length) return delta
  if (!d.allowed || (d.age += delta) >= d.length) {
    const lock = d.cooldown
    clearShot()
    d.cooldown = lock
    return delta
  }
  const t = (d.progress = d.age / d.length)
  d.strength = smooth(t, 0, 0.27) * (1 - smooth(t, 0.59, 1))
  const slow = smooth(t, 0, 0.115) * (1 - smooth(t, 0.54, 0.94))
  d.rate = 1 - (d.kind === 'escape' ? 0.24 : d.kind === 'jump' ? 0.63 : 0.83) * slow
  return delta * d.rate
}

const focus = new Vector3()
export function composeShot(position: Vector3, look: Vector3, p: Vector3, yaw: number) {
  const d = director,
    t = d.progress,
    k = d.strength
  if (!k) return
  const air = d.kind === 'jump',
    drop = d.kind === 'drop'
  const impact = d.kind === 'wall' || d.kind === 'traffic'
  // Start broadside and open out towards the chase view during recovery.
  const sweep = impact ? d.side*k*(1.51-.56*smooth(t,.32,.85)) : d.side * k * (d.kind === 'escape' ? 0.48 : air ? 0.65 + 1.23 * t : 0.86 + 1.03 * t)
  const zoom = impact ? (d.subject ? 8.5 : 6.9) + smooth(t,.36,.92)*1.6 : air ? 6.75 : drop ? 10.2 : d.subject ? 9.4 : 8
  const dist = MathUtils.lerp(
    Math.hypot(position.x - p.x, position.z - p.z),
    zoom + (innerWidth < innerHeight ? 3 : 0),
    k,
  )
  const bearing = Math.atan2(position.x - p.x, position.z - p.z) + sweep
  position.x = p.x + dist * Math.sin(bearing)
  position.z = p.z + dist * Math.cos(bearing)
  position.y = MathUtils.lerp(
    position.y,
    p.y +
      (impact ? .96 + 1.72*smooth(t,.33,.92) : d.kind === 'escape' ? 3.5 + 4 * t : air ? 1.6 - t * 2.6 : drop ? 4 + t * 6 : 0.63 + t * 2.1),
    k,
  )
  focus.set(p.x, p.y + 0.78, p.z)
  if (d.subject) {
    const distance = d.subject.distanceTo(p)
    const weight = (1 - smooth(distance, 9, 16)) * Math.min(0.34, 2.2 / Math.max(distance, 0.1))
    focus.lerp(d.subject, weight)
    focus.y += 0.7 * weight
  } else if (!air) {
    focus.x -= Math.sin(yaw) * 0.96
    focus.z -= Math.cos(yaw) * 0.96
  }
  look.lerp(focus, k)
}
