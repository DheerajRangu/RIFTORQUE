import { freightRoad, rimRoad } from './basin-map.ts'
import { paradise as mode, clearParadise } from './paradise-rules.ts'

const path = [...freightRoad, ...rimRoad.filter((p) => p.x > 214 && p.x < 441 && p.z > 400)]
export function roadZ(x: number) {
  const i = path.findIndex((p) => p.x >= x)
  if (i < 0) return 410
  if (!i) return path[0].z
  const a = path[i - 1],
    b = path[i]
  return a.z + ((b.z - a.z) * (x - a.x)) / (b.x - a.x)
}
export const startX = -285,
  finishX = 399,
  limit = 31
export const vents = [-160, 36, 253].map((x) => ({
  x,
  z: roadZ(x),
  age: -1,
  cleared: false,
  struck: false,
}))
export const tunnels = [-76, 126].map((x) => ({ x, z: roadZ(x), age: -1 }))
export const eruption = { heat: 0, hits: 0, clears: 0, buried: false, escaped: false }
export const running = () => mode.active && mode.volcano
export const lavaX = () => startX - 66 + 22 * (limit - mode.left)
export function startVolcano() {
  clearParadise(true)
  mode.volcano = true
  mode.left = limit
  Object.assign(eruption, { heat: 0, hits: 0, clears: 0, buried: false, escaped: false })
  for (const v of vents) Object.assign(v, { age: -1, cleared: false, struck: false })
  for (const t of tunnels) t.age = -1
}
export const inRange = (x: number, z: number) =>
  vents.find((v) => v.age >= 0 && !v.cleared && !v.struck && Math.hypot(v.x - x, v.z - z) <= 64)
export function shatter(x: number, z: number) {
  if (!running() || !mode.started || mode.left <= 0) return
  const v = inRange(x, z)
  if (v) {
    v.cleared = true
    eruption.clears++
  }
  return v
}
export function stepVolcano(dt: number, x: number, z: number) {
  if (!running() || !mode.started || mode.left <= 0) return 0
  let damage = 0
  for (const v of vents) {
    if (v.cleared || v.struck) continue
    if (v.age < 0 && x >= v.x - 104) v.age = 0
    if (v.age < 0) continue
    v.age += dt
    if (v.age >= 1.15 && Math.hypot(x - v.x, z - v.z) < 4.8) {
      v.struck = true
      eruption.hits++
      damage += 36
    }
  }
  for (const t of tunnels) {
    if (t.age < 0 && x >= t.x - 26) t.age = 0
    if (t.age < 0) continue
    t.age += dt
    if (t.age >= 2.55 && x < t.x + 22) eruption.buried = true
  }
  const behind = x - lavaX()
  eruption.heat = Math.max(0, eruption.heat + dt * (behind < 0 ? 1 : -1.7))
  if (x >= finishX && Math.abs(z - 410) < 8) eruption.escaped = true
  return damage
}
export function volcanoPay() {
  if (!running() || !eruption.escaped || eruption.buried || eruption.heat >= 0.55 || mode.left <= 0)
    return 0
  return 3600 + eruption.clears * 650 + Math.floor(mode.left) * 60
}
