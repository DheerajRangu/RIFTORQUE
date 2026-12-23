import { clearParadise, paradise as mode } from './paradise-rules.ts'
import { pad, onPad } from './metro-map.ts'

export const shoreStart = { x: 642.55, z: 1240 }
export const sirens = [1030, 810, 550]
export const tide = { gates: 0, submerged: 0, missed: false, collapse: 0 }
export const floodActive = () => mode.active && mode.tsunami
export function beginFlood() {
  clearParadise(true)
  mode.tsunami = true
  mode.left = 55
  Object.assign(tide, { gates: 0, submerged: 0, missed: false, collapse: 0 })
}
export const floodTime = () => 55 - mode.left
export const frontStart = 690,
  frontSlope = 0.166,
  frontSpeed = 10.5
export function shoreline(z: number, time = floodTime()) {
  return (
    frontStart +
    (1240 - z) * frontSlope -
    time * frontSpeed +
    5 * Math.sin(z * 0.031 + time * 0.5) +
    2 * Math.cos(z * 0.09 - time)
  )
}
// Distance inland is negative. The leading bore rises into a crest, then settles.
export function floodHeight(d: number) {
  if (d < 0) return -1
  return 9 * (1 - Math.exp(-d * 0.085)) + 21 * Math.exp(-(((d - 21) / 11) ** 2))
}
type Point = { x: number; y: number; z: number }
export function stepFlood(dt: number, p: Point) {
  if (!floodActive() || !mode.started) return
  const z = sirens[tide.gates]
  if (z !== undefined) {
    if (Math.abs(p.z - z) < 6 && Math.abs(p.x - shoreStart.x) < 9 && p.y < 3) tide.gates++
    else if (p.z < z - 7) tide.missed = true
  }
  const depth = floodHeight(p.x - shoreline(p.z)) - p.y
  tide.submerged = Math.min(1, Math.max(0, tide.submerged + dt * (depth > 0.68 ? 1 : -2)))
  tide.collapse = Math.max(0, tide.collapse - dt)
}
export const readyForFlight = () => tide.gates === sirens.length
export function safeRoof(p: Point) {
  return readyForFlight() && onPad(p.x, p.z) && Math.abs(p.y - pad.y) < 0.2
}
export function evacuationPay() {
  return 4800 + Math.floor(mode.left) * 55
}
