import { paradise as mode, clearParadise } from './paradise-rules.ts'

export const launchPoint = { x: 900, z: 830, altitude: 128 }
export const exitGate = { x: 900, y: 128, z: -1040 }
export const reach = 54
export const closeRange = 25
export const cargo = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0 }))
export function startSkyjack() {
  clearParadise(true)
  mode.skyjack = true
  mode.left = 65
  moveCargo()
}
// Convoy time follows the simulation clock, including slow motion and pause.
export function moveCargo() {
  const time = 65 - mode.left
  for (const [i, p] of cargo.entries()) {
    p.x = 900 + Math.sin(time * 0.47 + i * 2.2) * (6 + i * 4)
    p.y = 128 + Math.sin(time * 0.54 + i * 1.6) * (3 + i * 3)
    p.z = Math.max(-694 - i * 92, 708 - i * 218 - time * (23 + i * 2))
  }
}
type Point = { x: number; y: number; z: number }
export function cargoRange(p: Point) {
  const t = cargo[mode.payloads] ?? exitGate
  return Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z)
}
export function capture(p: Point) {
  if (!mode.active || !mode.skyjack || mode.left <= 0 || mode.payloads >= cargo.length) return false
  const d = cargoRange(p)
  if (d > reach) return false
  if (d <= closeRange) mode.precision++
  mode.payloads++
  return true
}
// Slow down on approach so the mobile player can keep holding the throttle.
// Boost bypasses the limiter. A missed target can be approached from either side.
export function approachLimit(z: number, yaw: number) {
  const next = cargo[mode.payloads]
  if (!next || (z - next.z) * Math.cos(yaw) < 0) return Infinity
  const cruise = next.z <= -694 - mode.payloads * 92 ? 0 : 23 + mode.payloads * 2
  return cruise + Math.max(0, Math.abs(z - next.z) - 16) * 0.44
}
export function skyPay(p: Point) {
  if (
    !mode.active ||
    !mode.skyjack ||
    mode.busted ||
    mode.left <= 0 ||
    mode.payloads !== 3 ||
    cargoRange(p) > 34
  )
    return 0
  return 3800 + 700 * mode.precision + 35 * Math.floor(mode.left)
}
