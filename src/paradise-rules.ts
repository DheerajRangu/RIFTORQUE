import { unit, at, highway } from './geography.ts'

export const goal = 6000
// Align both ends of each failure with the paired eight-metre guardrail colliders.
export const spans = [320, 488, 652, 1810, 1940, 2110].map((s) => {
  const first = 2 * Math.round(s / unit / 2) - 6
  return { first, end: first + 12, center: (first + 6) * unit, age: -1 }
})
export const targets = [
  ...spans.map(({ center }, i) => [center, i]),
  ...[480, 320, 160].map((x) => [x, -1]),
].flatMap(([center, zone]) =>
  [-16, 0, 16].map((offset, i) => {
    const side = i === 1 ? -5.8 : 2.1
    const s = center + offset
    const position = zone < 0 ? { x: s, y: 0, z: 640 + side } : at(s, side)
    return {
      position,
      zone,
      angle: zone < 0 ? -Math.PI / 2 : highway[Math.round(s / unit)].angle,
      fuse: -1,
      age: -1,
    }
  }),
)
function initial() {
  return {
    active: false,
    escort: false,
    cascade: false,
    skyjack: false,
    titan: false,
    tsunami: false,
    volcano: false,
    blackout: false,
    train: false,
    outbreak: false,
    mayhem: false,
    payloads: 0,
    precision: 0,
    waterfront: 0,
    started: false,
    left: 120,
    points: 0,
    chain: 0,
    window: 0,
    best: 0,
    drops: 0,
    tanks: 0,
    tows: 0,
    busted: false,
  }
}
export const paradise = initial()
export function clearParadise(active = false) {
  Object.assign(paradise, initial(), { active })
  for (const t of targets) t.fuse = t.age = -1
  for (const s of spans) s.age = -1
}
export const extraction = at(774)
export function startCascade() {
  clearParadise(true)
  paradise.cascade = true
  paradise.left = 75
}
export function cascadeReady() {
  return paradise.waterfront === 9 && spans.slice(0, 3).every((b) => b.age >= delay)
}
export function cascadeWon(x: number, z: number) {
  return (
    paradise.active &&
    paradise.cascade &&
    paradise.left > 0 &&
    cascadeReady() &&
    Math.hypot(x - extraction.x, z - extraction.z) < 85
  )
}
export function ignite(index: number) {
  const t = targets[index]
  if (
    !paradise.active ||
    paradise.skyjack ||
    paradise.titan ||
    paradise.tsunami ||
    paradise.volcano ||
    paradise.blackout ||
    paradise.train ||
    paradise.outbreak ||
    t.age >= 0 ||
    (t.fuse >= 0 && !paradise.cascade)
  )
    return false
  t.fuse = 0
  paradise.started = true
  return true
}
export function advanceBlasts(dt: number, blast: (index: number) => void, drop: (zone: number) => void) {
  const c = paradise
  if (!c.active || !c.started) return
  c.left = Math.max(0, c.left - dt)
  c.window = Math.max(0, c.window - dt)
  if (!c.window) c.chain = 0
  for (const [i, t] of targets.entries()) {
    if (t.age >= 0) {
      t.age += dt
      continue
    }
    if (t.fuse < 0) continue
    t.fuse = Math.max(0, t.fuse - dt)
    if (t.fuse) continue
    t.fuse = -1
    t.age = 0
    c.tanks++
    if (t.zone < 0) c.waterfront++
    c.chain++
    c.window = 2.5
    c.best = Math.max(c.best, c.chain)
    c.points += 100 * (1 + Math.min(5, c.chain))
    if (t.zone >= 0 && spans[t.zone].age < 0) spans[t.zone].age = 0
    for (const other of targets) {
      if (other.age >= 0) continue
      const d = Math.hypot(t.position.x - other.position.x, t.position.z - other.position.z)
      // Cascade links only adjacent depots on the same road. A closer
      // secondary blast can shorten a pending long fuse.
      const linked =
        c.cascade &&
        d < 177 &&
        ((t.zone < 0 && other.zone < 0) ||
          (t.zone >= 0 && other.zone >= 0 && t.zone < 3 && other.zone < 3))
      if (d < 23 || linked) {
        const seconds = d / (d < 23 ? 52 : 41)
        if (other.fuse < 0 || (c.cascade && seconds < other.fuse)) other.fuse = seconds
      }
    }
    blast(i)
  }
  for (const [i, s] of spans.entries()) {
    if (s.age < 0) continue
    const old = s.age
    s.age += dt
    if (old < delay && s.age >= delay) {
      c.drops++
      c.points += 1100
      drop(i)
    }
  }
}
export const delay = 2.45
export function gap(s: number, margin = 0) {
  return (
    spans.some((b) => b.age >= delay && s >= b.first * unit - margin && s < b.end * unit + margin)
  )
}
export function score(towers: number, objects: number) {
  return paradise.points + 350 * towers + 15 * objects
}
export const reward = (n: number) => (n >= goal ? 1500 + Math.floor(n / 4) : 0)

// Free-roam failures share deck geometry and collision limits with Paradise,
// but must never advance its timers, objectives or rewards.
export function fractureDeck(s: number) {
  if (paradise.active) return false
  const b = spans.find(b => b.age < 0 && Math.abs(s - b.center) <= 9 * unit)
  if (!b) return false
  b.age = 0
  return true
}
export function advanceDeck(dt: number, crack: (s: number, side: number) => void, drop: (index: number) => void) {
  if (paradise.active) return
  for (let i = 0; i < spans.length; i++) {
    const b = spans[i]
    if (b.age < 0 || b.age >= delay + 3) continue
    const before = b.age
    b.age += dt
    for (let j = 1; j <= 4; j++) {
      const t = delay * j / 5
      if (before < t && b.age >= t) crack(b.center + (j - 2.5) * 3 * unit, j % 2 ? -1 : 1)
    }
    if (before < delay && b.age >= delay) drop(i)
  }
}
export function bridgeClearance(s: number, dir: number) {
  let room = Infinity
  for (const b of spans) {
    if (b.age < 0) continue
    const distance = ((dir > 0 ? b.first : b.end) * unit - s) * dir
    if (distance >= 0) room = Math.min(room, Math.max(0, distance - 7))
  }
  return room
}
