import { paradise as mode, clearParadise } from './paradise-rules.ts'
import { at, span, unit, highway } from './geography.ts'
import * as T from 'three'

export const titanStart = 210
export const titan = {
  s: 0,
  speed: 0,
  lane: 0,
  plates: 3,
  drones: 3,
  core: 2,
  cycle: 0,
  misses: 0,
  finish: 0,
  position: new T.Vector3(),
  rotation: new T.Quaternion(),
}
const t = titan
export const titanLive = () => mode.active && mode.titan
export const phase = () => (t.plates ? 'Armour' : t.drones ? 'Drone' : t.core ? 'Core' : 'Down')
export const windowOpen = () => t.plates > 0 || (t.drones ? t.cycle >= 1.25 : t.cycle >= 2.2)
export const range = () => (t.plates ? 43 : t.drones ? 68 : 39)
export const deadline = () => (t.drones ? 4.5 : 3.9)
export const escaped = () => t.s >= span - 18
const up = new T.Vector3(0, 1, 0)
function place() {
  const index = Math.floor(t.s / unit),
    a = highway[index],
    b = highway[index + 1]
  const f = t.s / unit - index
  t.rotation.setFromAxisAngle(up, Math.atan2(-(a.dz + (b.dz - a.dz) * f), a.dx + (b.dx - a.dx) * f))
  t.position.copy(at(t.s, t.lane))
}
export function startTitan() {
  clearParadise(true)
  mode.titan = true
  mode.left = 72
  Object.assign(t, {
    s: titanStart + 54,
    speed: 22,
    lane: 2.1,
    plates: 3,
    drones: 3,
    core: 2,
    cycle: 0,
    misses: 0,
    finish: 0,
  })
  place()
}
export function stepTitan(dt: number, distance = 0) {
  if (!titanLive() || !mode.started || !t.core || escaped() || mode.left <= 0) return 0
  t.speed = t.plates ? 22 : t.drones ? 26 : 30
  t.s = Math.min(span - 18, t.s + t.speed * dt)
  t.lane = 2.1 + (t.plates ? 0.45 : 1.6) * Math.sin((72 - mode.left) * 0.74)
  place()
  if (t.plates) return 0
  // Disengage outside counter range so an attack always has an answer.
  if (distance > range()) {
    t.cycle = 0
    return 0
  }
  t.cycle += dt
  if (t.cycle < deadline()) return 0
  t.cycle -= deadline()
  t.misses++
  return t.drones ? 18 : 26
}
export function titanShot(distance: number) {
  if (!titanLive() || !mode.started || mode.left <= 0 || escaped() || !t.core || distance > range())
    return 'Miss'
  const hit = phase()
  if (!windowOpen()) return 'Blocked'
  if (t.plates) t.plates--
  else if (t.drones) t.drones--
  else t.core--
  t.cycle = 0
  return hit
}
export function titanReward() {
  if (!titanLive() || t.core || mode.left <= 0 || mode.busted) return 0
  return 5200 + 40 * Math.floor(mode.left) + (t.misses === 0 ? 1200 : 0)
}
