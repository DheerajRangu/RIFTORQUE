import { clearParadise, paradise as mode } from './paradise-rules.ts'
import { scanners } from './heist-rules.ts'
export const live = () => mode.active && mode.blackout
export const blackout = { below: false, lock: 0, escaped: false, restored: 0, count: 0, flash: 0 }
export const patrols = [680, 460, 240].map((z) => ({ z, x: 0, jammed: false }))
export const generators = scanners.map((z) => ({ z, on: false }))
export const strikes = [{x:-10.7,z:700},{x:10.7,z:500},{x:-10.7,z:260}]
export const entrance = 110
export function beginBlackout() {
  clearParadise(true)
  mode.blackout = true
  mode.left = 40
  Object.assign(blackout, { below: false, lock: 0, escaped: false, restored: 0, count: 0, flash: 0 })
  for (const p of patrols) {
    p.jammed = false
    p.x = 0
  }
  for (const g of generators) g.on = false
}
export function target(x: number, z: number) {
  if (!live() || !mode.started || mode.left <= 0) return
  if (blackout.below) return generators.find((g) => !g.on && z >= g.z - 5 && z - g.z < 76)
  return patrols.find((p) => !p.jammed && Math.hypot(x - p.x, z - p.z) < 85)
}
export function activate(x: number, z: number) {
  const t = target(x, z)
  if (!t) return false
  if ('jammed' in t) t.jammed = true
  else {
    t.on = true
    blackout.restored++
  }
  return true
}
export function stepBlackout(dt: number, x: number, z: number) {
  if (!live() || !mode.started || mode.left <= 0) return
  if (!blackout.below) {
    blackout.flash=Math.max(0,blackout.flash-dt*2.5)
    const site=strikes[blackout.count]
    if(site && z<=site.z+73){
      blackout.count++
      blackout.flash=1
    }
    for (const p of patrols) {
      p.x = 6 * Math.sin((40 - mode.left) * 1.8 + p.z)
      if (!p.jammed && Math.hypot(x - p.x, z - p.z) < 11)
        blackout.lock = Math.min(1, blackout.lock + dt * 0.8)
    }
    if (Math.abs(x) < 8 && Math.abs(z - entrance) < 9 && blackout.lock < 1) blackout.below = true
  } else if (z <= -254 && Math.abs(x) < 6) blackout.escaped = true
}
export function payout() {
  return live() && blackout.escaped && blackout.restored >= 2 && blackout.lock < 1 && mode.left > 0
    ? 4200 + blackout.restored * 800 + Math.floor(mode.left) * 80 + (blackout.lock === 0 ? 1500 : 0)
    : 0
}
