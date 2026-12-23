import { style } from './adrenaline'
import { Group, MathUtils } from 'three'
import { trick } from './overdrive'
import { garage, earn } from './garage'

export const avenue = -480,
  startLine = { x: avenue + 2.55, z: 1690 }
export const runLength = 22,
  deckHeight = 4.2
export const ramps = [
  { lip: 1520, name: 'Barrel roll', color: '#33f5ff', roll: 1, flip: 0, spin: 0 },
  { lip: 1200, name: 'Backflip', color: '#ffaf28', roll: 0, flip: 1, spin: 0 },
  { lip: 880, name: 'Flat spin', color: '#ff4ca5', roll: 0, flip: 0, spin: 1 },
  { lip: 560, name: 'Corkscrew', color: '#95ff62', roll: -1, flip: 1, spin: 0 },
]
export const rampHeight = (t: number) => deckHeight * t * (0.45 + 0.55 * t)
const idle = {
  index: -1,
  elapsed: 0,
  duration: 0,
  extra: false,
  extreme: false,
  trigger: 0,
  held: false,
  vx: 0,
  vz: 0,
  pitch: 0,
  height: 0,
  failed: false,
  landing: false,
  chain: 0,
  last: -1,
  timer: 0,
  text: '',
  display: 0,
  time: 0,
}
export const stunt = { ...idle }
export const pivot = new Group()
export function resetStunt() {
  Object.assign(stunt, idle)
  pivot.rotation.set(0, 0, 0)
}
function banner(text: string, seconds: number) {
  stunt.display = seconds
  stunt.text = text
}

export function trickLabel(x: number, z: number, speed: number) {
  const a = stunt
  if (a.display > 0) return a.text
  if (Math.abs(x - avenue) > 10 || speed < 0) return ''
  const r = ramps.find((r) => z > r.lip && z - r.lip <= 180)
  if (!r) return ''
  if (Math.abs(x - (avenue + 4.85)) > 4.6) return 'Move right  ›  Stunt ramp'
  if (speed < 75 / 3.6) return 'Hold gas  /  Launch at 75 km/h'
  return r.name + '  ·  Hold drift for +360°'
}

// Guide the tyres over the same curve used by the mesh. At the lip, conserve
// horizontal momentum and solve for a ballistic arc clear of the next skytrain.
export function stuntStep(
  x: number,
  y: number,
  z: number,
  vx: number,
  vz: number,
  dt: number,
  drift: boolean,
  enabled: boolean,
  boost = false,
) {
  const a = stunt
  a.display -= dt
  a.timer -= dt
  if (a.time > 0) a.time += dt
  if (a.timer <= 0 || !enabled) a.chain = 0
  if (!enabled && a.index < 0) return
  if (!enabled) a.failed = true
  const next = z + vz * dt
  if (a.index < 0) {
    if (y > 0.15 || vz >= 0 || x < avenue + 1 || x > avenue + 8.8) return
    const i = ramps.findIndex((r) => next <= r.lip + runLength && z >= r.lip + runLength - 1.5)
    if (i < 0) return
    a.index = i
  }
  const r = ramps[a.index]
  if (!a.duration) {
    const t = MathUtils.clamp(1 - (next - r.lip) / runLength, 0, 1)
    if (t <= 0 || a.failed || x < avenue + 0.6 || x > avenue + 9.2) {
      a.failed = true
      a.duration = 0.55
    } else if (t < 1) {
      a.pitch = Math.atan((deckHeight * (0.45 + 1.1 * t)) / runLength) * Math.min(1, t * 6)
      return (rampHeight(t) - y) / dt
    } else {
      a.failed = -vz < 75 / 3.6 || Math.abs(vx) > 8
      a.duration = a.failed ? 0.72 : Math.min(1.93, 1.36 - vz * 0.008, 100 / -vz)
    }
    if (a.index === 0) a.time = dt
    a.height = y
    a.vx = vx
    a.vz = vz
    a.extra = drift
    a.held = boost
    banner(a.failed ? 'Missed launch' : r.name + (drift ? ' + 360°' : ''), a.duration)
  }
  a.elapsed = Math.min(a.duration, a.elapsed + dt)
  const t = a.elapsed / a.duration
  if (!a.failed && !a.extreme) {
    if (t < 0.3) a.text = 'Release nitro  /  Tap at apex'
    else if (t <= 0.58) {
      a.text = 'TAP NITRO  /  EXTRA ROLL'
      if (boost && !a.held) {
        a.extreme = true
        a.trigger = t
        banner('EXTREME  /  +360°', a.duration - a.elapsed)
      }
    } else a.text = r.name
    a.held = boost
  }
  const h = a.height * (1 - t) + (a.failed ? 4 : 14) * a.elapsed * (a.duration - a.elapsed)
  a.landing = t >= 1
  return (h - y) / dt
}

export function contact(impact: number, x: number, y: number, speed: number) {
  const a = stunt
  if (impact > 4) {
    a.chain = 0
    if (a.index >= 0) a.failed = true
  }
  if (!a.landing) return 0
  const i = a.index,
    r = ramps[i]
  const clean = !a.failed && y < 0.18 && speed > 14 && Math.abs(x - avenue) < 10
  const chain = clean ? (a.last === i - 1 ? a.chain : 0) + 1 : 0
  const credits = clean
    ? 25 * chain + (a.extreme ? 125 : 0) + (a.extra ? 30 : 0) + (i === 3 && chain === 4 ? 100 : 0)
    : 0
  if (clean) style(a.extreme ? 80 : a.extra ? 50 : 35)
  if (clean) trick(r.name, a.extra ? 300 : 200)
  const extreme = a.extreme
  const time = a.time
  const distance = Math.round(-a.vz * a.duration)
  resetStunt()
  Object.assign(a, { chain, last: i, timer: 12, time: chain > 0 && chain < 4 ? time : 0 })
  if (clean) {
    const record = chain === 4 && (!garage.mileBest || time < garage.mileBest)
    if (record) garage.mileBest = time
    garage.bonus = Math.max(garage.bonus, credits)
    earn(credits)
    banner(
      (chain === 4
        ? (record ? 'New best' : 'Mile complete') + ' · ' + time.toFixed(2) + ' s'
        : (extreme ? 'Extreme ' : '') + r.name + ' · ' + distance + ' m') +
        '  ×' +
        chain +
        '  +' +
        credits +
        ' CR',
      2.3,
    )
  } else banner('Missed landing  /  Chain lost', 1.7)
  return clean ? (extreme ? 50 : 24) : -1
}

export function poseStunt() {
  const a = stunt
  if (a.index < 0) return
  const r = ramps[a.index],
    t = a.duration ? a.elapsed / a.duration : 0
  const turn = a.failed ? 0 : 2 * Math.PI * (t - Math.sin(t * 2 * Math.PI) * 0.085)
  const roll = a.extreme ? 2 * Math.PI * MathUtils.smoothstep(t, a.trigger, 1) : 0
  pivot.rotation.set(
    a.pitch * (1 - t) + r.flip * turn,
    (r.spin + Number(a.extra)) * turn,
    r.roll * turn + (r.roll < 0 ? -roll : roll),
    'YXZ',
  )
}
