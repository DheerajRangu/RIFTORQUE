import { elevation } from './grades.ts'
import { Vector3, MathUtils } from 'three'

// The run and its payout are independent of World Tour race times and sky rings.
type Phase = 'off' | 'intercept' | 'relay' | 'fork' | 'sky' | 'won' | 'lost'
type Driver = {
  speed: number
  flying: boolean
  folded: boolean
  damage: number
  fuel: number
  yaw: number
  shake: number
}
export type RunSave = { vaultTimes: number[]; vaultClears: number }
export const runPay = (map: number, sky: boolean) => (240 + Math.floor(map / 3) * 30) * (sky ? 2 : 1)
export const routeSlot = (map: number, sky: boolean) => map * 2 + Number(sky)
export const vault = {
  phase: 'off' as Phase,
  map: 0,
  started: false,
  time: 0,
  limit: 65,
  sky: false,
  step: 0,
  target: new Vector3(),
  heading: 0,
  contact: false,
  drone: new Vector3(),
  lock: 0,
  sleep: 0,
  charge: 0,
  packed: false,
  notice: '',
  show: 0,
  reason: '',
  hacks: 0,
  breaks: 0,
  ally: 0,
  shots: 0,
  shotTime: 0,
  shot: new Vector3(),
  path: [] as Vector3[],
}
const v = vault
export const activeRun = () => v.phase !== 'off'
export const carrying = () => v.phase === 'relay' || v.phase === 'fork' || v.phase === 'sky'
export const canSteal = () => v.phase === 'intercept' && v.contact
export const canHack = () => carrying() && v.lock >= 0.75 && v.sleep <= 0
export const driftReady = () => v.charge >= 1
const gates = [26, 69, 91, 117, 151]
const heights = [
  [42, 64, 44],
  [52, 74, 54],
  [42, 30, 55],
  [48, 69, 81],
  [42, 60, 38],
]
const chasePoint = new Vector3()
const droneDelta = new Vector3()
export function clearRun() {
  Object.assign(v, {
    phase: 'off',
    map: 0,
    started: false,
    time: 0,
    limit: 65,
    sky: false,
    step: 0,
    heading: 0,
    contact: false,
    lock: 0,
    sleep: 0,
    charge: 0,
    packed: false,
    notice: '',
    show: 0,
    reason: '',
    hacks: 0,
    breaks: 0,
    ally: 0,
    shots: 0,
    shotTime: 0,
    path: [],
  })
}
export function startRun(map: number, path: Vector3[]) {
  clearRun()
  if (map <= 0 || path.length < 170) return
  v.map = map
  v.path = path
  v.phase = 'intercept'
  v.target.copy(path[10])
  v.target.y = 8
}
function message(line: string, seconds = 1.4) {
  v.notice = line
  v.show = seconds
}
export function loseRun(reason: string) {
  if (!activeRun() || v.phase === 'won' || v.phase === 'lost') return
  v.phase = 'lost'
  v.reason = reason
}
function nextGate() {
  const k = gates[v.step] + (v.step > 1 ? (v.map % 3) * 5 : 0)
  const p = v.path[k],
    next = v.path[k + 1]
  v.target.copy(p)
  v.heading = Math.atan2(next.x - p.x, next.z - p.z)
  v.target.y = v.sky ? heights[Math.floor(v.map / 3)][v.step - 2] : elevation(v.map, p.x)
}
export function chargeDrift(dt: number, intensity: number) {
  if (intensity > 0.16) v.charge = Math.min(1, v.charge + dt * intensity * 0.62)
}
// A charged Pulse clears a wider area, restores nitro and jams the police.
// A normal Pulse also breaks a nearby hunter's lock.
export function runPulse(p: Vector3, driver: Driver) {
  const charged = driftReady()
  v.charge = 0
  if (!activeRun()) return charged

  if (canSteal()) {
    v.phase = 'relay'
    v.contact = false
    v.started = true
    v.drone.copy(p)
    v.drone.y += 13
    v.drone.z += 30
    v.sleep = 3
    nextGate()
    message('Cargo linked · reach the blue arch')
  } else if (carrying() && (charged || v.drone.distanceToSquared(p) < 39 ** 2)) {
    if (v.sleep <= 0) v.breaks++
    if (canHack()) {
      v.hacks++
      v.ally = v.sleep = charged ? 12 : 8
      v.shots = 2
      v.shotTime = 0
      message('Hijacked · drone on your side', 2)
    } else if (!v.ally) {
      v.sleep = charged ? 9 : 5
      message(charged ? 'Overload · drone offline 9 s' : 'Drone offline · 5 s')
    }
    v.lock = 0
  } else if (v.phase === 'intercept') message('Out of range · close in', 1)
  if (charged) driver.fuel = 100
  return charged
}
type Action = 'none' | 'gate' | 'escalate' | 'shock' | 'finish'
export function runFrame(
  dt: number,
  p: Vector3,
  d: Driver,
  trainX: number,
  jammed: boolean,
  guard: boolean,
  clearSight: (a: Vector3, b: Vector3) => boolean,
): Action {
  if (!activeRun() || v.phase === 'lost' || v.phase === 'won') return 'none'
  v.show = Math.max(0, v.show - dt)
  if (d.damage >= 100) {
    loseRun('Wrecked')
    return 'none'
  }
  if (v.started) {
    v.time += dt
    if (v.time >= v.limit) {
      loseRun('Time expired')
      return 'none'
    }
  }
  if (v.phase === 'intercept') {
    if (v.map === 1) {
      // Track a real wagon all the way across the river. The short bore
      // and the portals shield cargo, so the marker stays outside the rock.
      let closest = Infinity,
        target = 0
      for (let i = 0; i < 11; i++) {
        const x = trainX - 10.5 * i
        if (x < -176 || x > 486 || (x >= -140 && x <= -81)) continue
        const range = Math.abs(x - p.x)
        if (range < closest) {
          closest = range
          target = x
        }
      }
      v.packed = Number.isFinite(closest)
      v.target.set(target, 20, 333)
      if (trainX > 591) loseRun('Train escaped')
    } else {
      const k = 11 + Math.sin(v.time * 0.65) * 4
      const a = Math.floor(k)
      v.target.lerpVectors(v.path[a], v.path[a + 1], k - a)
      v.target.x += Math.sin(v.time * 1.37) * 7
      v.target.y = 9 + Math.cos(v.time * 2)
      v.packed = true
    }
    v.contact = v.packed && p.distanceToSquared(v.target) <= 37 ** 2
    return 'none'
  }
  v.sleep = Math.max(0, v.sleep - dt)
  v.ally = Math.max(0, v.ally - dt)
  v.shotTime = Math.max(0, v.shotTime - dt)
  const sin = Math.sin(d.yaw),
    cos = Math.cos(d.yaw),
    side = Math.sin(v.time * 1.4) * 8
  chasePoint.set(p.x + sin * 6 + cos * side, p.y + 8 + Math.sin(v.time * 2), p.z + cos * 6 - sin * side)
  droneDelta.subVectors(chasePoint, v.drone)
  const cap = (v.sky ? 61 : 46) * dt
  v.drone.add(droneDelta.clampLength(0, cap))
  const close = v.drone.distanceToSquared(p) < 29 ** 2
  const locking = v.sleep <= 0 && !jammed && close && clearSight(v.drone, p)
  v.lock = MathUtils.clamp(v.lock + dt * (locking ? (v.sky ? 0.29 : 0.22) : -0.83), 0, 1)
  if (v.lock >= 1) {
    v.lock = 0
    v.sleep = 3
    if (!guard) {
      d.fuel = Math.max(0, d.fuel - 34)
      d.damage = Math.min(100, d.damage + 9)
      d.shake = 0.16
    }
    message(guard ? 'Guard blocked the drone' : 'Drone hit · −9 hull')
    if (d.damage >= 100) loseRun('Wrecked')
    return 'shock'
  }
  const dx = p.x - v.target.x,
    dz = p.z - v.target.z
  const across = Math.cos(v.heading) * dx - Math.sin(v.heading) * dz
  const along = Math.sin(v.heading) * dx + Math.cos(v.heading) * dz
  if (Math.abs(along) > 6 || Math.abs(across) > 13) return 'none'
  if (v.phase === 'relay' && p.y < 10 && !d.flying) {
    v.step = 1
    v.phase = 'fork'
    nextGate()
    d.fuel = 100
    d.damage = Math.max(0, d.damage - 12)
    message('Choose road or fly for double', 1.8)
    return 'gate'
  }
  if (v.phase === 'fork') {
    if (d.flying && !d.folded && Math.hypot(across, p.y - 42) < 13) {
      v.sky = true
      v.step = 2
      v.phase = 'sky'
      v.limit += 45
      v.sleep = Math.max(2, v.ally)
      v.lock = 0
      nextGate()
      d.fuel = 100
      message('Double stakes · five stars')
      return 'escalate'
    }
    if (!d.flying && p.y - elevation(v.map, p.x) < 2) {
      v.phase = 'won'
      return 'finish'
    }
  }
  if (v.phase === 'sky' && d.flying && !d.folded && Math.hypot(across, p.y - v.target.y) < 13) {
    d.fuel = 100
    if (++v.step === 5) {
      v.phase = 'won'
      return 'finish'
    }
    nextGate()
    return 'gate'
  }
  return 'none'
}
// The captured drone has two shots. Only target patrols it can see.
export function droneStrike<T extends { active: boolean; root: { position: Vector3 } }>(
  units: T[],
  sight: (a: Vector3, b: Vector3) => boolean,
) {
  if (!v.ally || !v.shots || v.shotTime > 0) return
  let closest = 85 ** 2,
    victim: T | undefined
  for (const unit of units) {
    if (!unit.active) continue
    const dist = v.drone.distanceToSquared(unit.root.position)
    if (dist < closest && sight(v.drone, unit.root.position)) {
      closest = dist
      victim = unit
    }
  }
  if (victim) {
    v.shot.copy(victim.root.position)
    v.shot.y += 1
    v.shots--
    v.shotTime = 1.45
  }
  return victim
}
export function settleRun(save: RunSave, pay: (n: number) => void) {
  if (v.phase !== 'won') return
  const slot = routeSlot(v.map, v.sky),
    old = save.vaultTimes[slot]
  const best = !old || v.time < old
  if (best) save.vaultTimes[slot] = v.time
  const unlocked =
    v.sky && !save.vaultTimes.some((time, i) => time > 0 && i % 2 === 1 && i !== slot) && !old
  save.vaultClears++
  const reward = runPay(v.map, v.sky)
  v.phase = 'off'
  pay(reward)
  return { reward, best, unlocked }
}
export function runLabel(p: Vector3) {
  const distance = Math.round(v.target.distanceTo(p))
  const left = Math.ceil(v.limit - v.time) + 's'
  const pay = runPay(v.map, v.sky)
  let text = ''
  if (v.phase === 'intercept') {
    const name = v.map === 1 ? 'Train' : 'Courier'
    text = !v.started
      ? 'Hold gas · Pulse within 37 m'
      : canSteal()
        ? 'PULSE NOW · grab cargo'
        : !v.packed
          ? 'Wait under the trestle'
          : name + ' · ' + distance + ' m · Pulse at 37 m'
  } else if (v.phase === 'relay') text = 'Drive through blue · ' + distance + ' m'
  else if (v.phase === 'fork') text = 'Road ' + pay + ' CR  /  Fly at 42 m · 2×'
  else text = 'Ring ' + (v.step - 1) + '/3 · ' + distance + ' m · ALT ' + v.target.y + ' m'
  const alert = canHack()
    ? 'PULSE NOW · hijack ' + Math.floor(100 * v.lock) + '%'
    : v.lock > 0.36
      ? 'Drone lock ' + Math.floor(100 * v.lock) + '% · hack at 75%'
      : v.show
        ? v.notice
        : v.ally
          ? 'Allied drone · ' + Math.ceil(v.ally) + ' s · ' + v.shots + ' shots'
          : ''
  return left + '  /  ' + text + (alert ? '\n' + alert : '')
}
