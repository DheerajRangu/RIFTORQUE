import { disaster, beginDisaster, endDisaster, disasterStep } from './disaster'
import * as T from 'three'
import { adrenaline as a, resetCharge, burn, style } from './adrenaline'
import { player, scene } from './scene'
import { keys, state, quake, flight } from './drive'
import { heat, arrestSeconds, resetPolice } from './pursuit'
import { covered } from './blocks'
import { avenue } from './stunts'
import { earn } from './garage'
import { el, notify } from './events'
import { wreck } from './overboard'
import './escape.css'

// Reuse one portal. The airship carries the final ring across the flight lane.
const portal = new T.Group(),
  carrier = new T.Group(),
  arch = new T.Group(),
  sky = new T.Group()
portal.add(arch, sky)
sky.add(carrier)
const guide = new T.MeshBasicMaterial({ color: 0xffad42 })
const metal = new T.MeshStandardMaterial({ color: 0x364358, metalness: 0.54, roughness: 0.32 })
const stripe = new T.MeshBasicMaterial({ color: 0x8aefff })
const cube = new T.BoxGeometry()
function panel(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  m: T.Material,
) {
  const o = new T.Mesh(cube, m)
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  parent.add(o)
  return o
}
for (const side of [-1, 1]) {
  panel(arch, side * 10.7, 4, 0, 0.36, 8, 0.48, guide)
  panel(arch, side * 10.7, 1, 0, 0.85, 2, 1, metal)
  panel(carrier, side * 8, 0, 0, 12, 0.8, 5, metal).rotation.z = side * 0.14
  panel(carrier, side * 10, 0.6, 1, 2.4, 2.4, 8, metal)
  panel(carrier, side * 10, 0.6, 5.05, 1.9, 1.9, 0.15, stripe)
  panel(carrier, side * 10, 2, 0, 0.35, 4, 4, metal).rotation.z = -side * 0.3
}
panel(arch, 0, 8, 0, 21.7, 0.36, 0.5, guide)
panel(arch, 0, 0.075, 0, 21, 0.06, 0.45, guide)
const ring = new T.Mesh(new T.TorusGeometry(11, 0.31, 6, 48), guide)
sky.add(ring)
carrier.position.y = 12
panel(carrier, 0, 0, 0, 6, 3, 18, metal)
panel(carrier, 0, 0.2, 9.05, 5, 0.4, 0.1, stripe)
panel(carrier, 0, 1, -6, 4, 2, 5, metal)
portal.visible = false
const marks = [1325, 690, 103, -705, -1540]
const box = el('escape90'),
  bar = box.querySelector('i')!
let queued = false
// The ascent takes about 0.7 s to clear a 13 m rail deck. Include the wing span.
function runwayClear() {
  const p = player.root.position
  const n = Math.ceil((Math.abs(state.speed) * 0.8 + 7) / 4)
  for (let j = 0; j <= n; j++) {
    if (covered(p.x - 4 * j * Math.sin(state.yaw), p.z - 4 * j * Math.cos(state.yaw))) return false
  }
  return true
}
export function queueFlight() {
  if (!a.active || gate < 3 || state.flying) return false
  if (queued) {
    queued = false
    notify('Takeoff cancelled')
    return true
  }
  if (runwayClear()) return false
  queued = true
  notify('Takeoff queued  /  Clear the rail deck', 1.5)
  return true
}
let left = 90,
  gate = 0,
  started = false,
  beat = 0,
  foldHeight = 0
let pb = 0,
  disasterPB = 0,
  redPB = 0,
  redline = false,
  fuse = 10
const key = 'neon.city.last90.best'
try {
  disasterPB = Number(localStorage.getItem(key + '.disaster')) || 0
  redPB = Number(localStorage.getItem(key + '.red')) || 0
  pb = Number(localStorage.getItem(key)) || 0
} catch {}
if (disasterPB) el('disaster90').textContent = 'Disaster / ' + disasterPB.toFixed(1) + ' s'
function hide() {
  endDisaster()
  portal.visible = false
  box.hidden = true
  el('hud').classList.remove('running90')
}
export function launchEscape(hard = false, hazards = false) {
  beginDisaster(hazards)
  el('retry90').dataset.mode = hazards ? 'disaster' : 'standard'
  el('retry90').textContent = hazards ? 'Retry disaster' : 'Race again'
  redline = hard
  fuse = 10
  el('fuse90').hidden = !hard
  if (!portal.parent) scene.add(portal)
  resetCharge(true)
  queued = false
  left = 90
  gate = beat = foldHeight = 0
  started = false
  heat.level = heat.mission = 1
  el('hud').classList.add('running90')
  box.hidden = false
  if (hazards) notify('Dodge the red lane or Pulse within 180 m', 4)
  else notify('Throttle to start  /  Right lane for stunt ramps', 3)
}
function finish(reason: string) {
  const time = 90 - left
  const first = !pb && !redPB && !disasterPB
  const best = disaster.active ? disasterPB : redline ? redPB : pb
  const reward =
    (disaster.active ? disaster.score * 125 : 0) +
    (first ? 25000 : (redline ? 2 : 1) * (250 + 50 * a.best + Math.floor(left) * 5))
  const record = !best || time < best
  if (!reason) {
    if (record) {
      if (disaster.active) disasterPB = time
      else if (redline) redPB = time
      else pb = time
      try {
        localStorage.setItem(
          disaster.active ? key + '.disaster' : redline ? key + '.red' : key,
          String(time),
        )
      } catch {}
    }
    earn(reward)
  }
  const result = (reason || (record ? 'New record' : 'Extracted')) + '  ·  ' + time.toFixed(1) + ' s'
  el('title90').textContent = result
  if (disaster.active && disasterPB)
    el('disaster90').textContent = 'Disaster / ' + disasterPB.toFixed(1) + ' s'
  el('hard90').textContent =
    'Redline  /  150 km/h' + (redPB ? '  ·  Best ' + redPB.toFixed(1) + ' s' : '  ·  Double replay CR')
  el('stats90').textContent =
    gate +
    '/5 gates   ·   Best chain ×' +
    a.best +
    '   ·   ' +
    (reason ? 'No finish bonus' : '+' + reward + ' CR')
  if (disaster.active)
    el('stats90').textContent +=
      ' · ' + disaster.score + '/5 saves · ' + disaster.trapped + ' patrols trapped'
  resetCharge()
  resetPolice()
  hide()
  heat.banner = 6
  heat.outcome = reason || '+' + reward + ' CR'
  notify('', 0)
  return true
}
export function escapeLabel() {
  return a.active ? 'Restart Last 90' : pb ? 'Last 90  /  ' + pb.toFixed(1) + ' s' : 'Last 90 Seconds'
}
export function escapeStep(dt: number, tone: (high: boolean) => void) {
  if (!a.active || !heat.mission) {
    if (a.active) resetCharge()
    if (!box.hidden) hide()
    return
  }
  const p = player.root.position
  if (!started) started = keys.has('KeyW') || Math.abs(state.speed) > 1 || state.flying
  a.running = started
  if (started) left = Math.max(0, left - dt)
  const power = gate === 1 || gate === 2 ? 0.12 : 1
  a.grid = T.MathUtils.damp(a.grid, power, 3, dt)
  if (!left) return finish('Time expired')
  const slow = state.speed * 3.6 < 150
  if (redline) {
    if (started && left < 84) fuse = Math.max(0, Math.min(10, fuse + dt * (slow ? -1 : 0.35)))
    if (!fuse) return finish('Below redline')
    el('fuse90').textContent =
      '150 KM/H  /  ' +
      (left >= 84
        ? 'ARMING ' + Math.ceil(left - 84) + ' S'
        : (slow ? 'TOO SLOW  ' : 'SAFE  ') + fuse.toFixed(1) + ' S')
  }
  if (heat.capture >= arrestSeconds()) return finish('Busted')
  disasterStep(dt)
  if (wreck.active || state.damage >= 100) return finish('Vehicle lost')
  if (queued && runwayClear()) {
    queued = false
    if (!state.flying) notify(flight())
  }
  if (state.folded) foldHeight = Math.max(foldHeight, p.y)
  else if (foldHeight) {
    if (state.flying && p.y < 18 && foldHeight - p.y > 15) {
      style(60)
      notify('Death dive  /  +60', 1.6)
    }
    foldHeight = 0
  }
  if (burn(dt, keys.has('KeyW') && !keys.has('KeyS'))) {
    notify('Adrenaline  /  8 s boost', 1.5)
    tone(true)
  }
  const air = gate >= 3,
    final = gate === 4
  const x = avenue + (final ? Math.sin(left * 0.38) * 4 : 0)
  const z = marks[gate] - (final ? Math.sin(left * 0.19) * 42 : 0)
  const dz = p.z - z
  portal.visible = true
  portal.position.set(x, air ? 42 : 0, z)
  arch.visible = !air
  sky.visible = air
  carrier.visible = final
  guide.color.set(air ? 0x51faff : 0xffae38)
  if (dz < -9) return finish(air ? 'Missed sky ring' : 'Missed street gate')
  if (
    Math.abs(dz) < 6 &&
    (air
      ? state.flying && !state.folded && Math.hypot(p.x - x, p.y - 42) < 11
      : !state.flying && Math.abs(p.x - x) < 10.6 && p.y < 8)
  ) {
    gate++
    tone(true)
    if (gate === 5) return finish('')
    style(15)
    state.fuel = 100
    if (gate <= 3) quake(gate === 2 ? -1 : 1)
    notify(
      [
        '',
        'Blackout  /  Watch for debris',
        'Lockdown  /  Pulse clears spikes',
        'Lift off now  /  Aim for 42 m',
        'Six stars  /  Catch the carrier',
      ][gate],
      2,
    )
  }
  heat.level = heat.mission =
    gate === 4 ? 6 : Math.max(gate + 1, Math.min(5, 1 + Math.floor((90 - left) / 16)))
  const hot = left < 15 || heat.capture > 0.1 || (redline && left < 84 && slow)
  if (started && (beat -= dt) <= 0) {
    beat = hot ? 0.44 : 1.15 - 0.1 * gate
    tone(false)
  }
  box.classList.toggle('hot', hot)
  el('clock90').textContent = left.toFixed(1)
  const target =
    gate < 3
      ? 'GATE ' + (gate + 1) + '/3'
      : !state.flying
        ? queued
          ? 'LAUNCH QUEUED'
          : 'TAP FLY'
        : p.y < 32
          ? 'CLIMB TO 42 M'
          : p.y > 52
            ? 'DESCEND TO 42 M'
            : gate === 4
              ? 'CARRIER'
              : 'SKY RING'
  const distance = gate === 4 ? p.z - (marks[4] - Math.sin(left * 0.19) * 42) : p.z - marks[gate]
  const dx = p.x - (gate === 4 ? avenue + Math.sin(left * 0.38) * 4 : avenue)
  const steer = Math.abs(dx) > 7 ? (dx > 0 ? '◀ ' : '▶ ') : ''
  el('goal90').textContent = !started
    ? 'GAS TO START'
    : steer + target + ' · ' + Math.max(0, Math.round(distance)) + ' M'
  el('charge90').textContent =
    a.surge > 0
      ? 'BOOST  ' + a.surge.toFixed(1) + ' S'
      : (a.chain ? '×' + a.chain + '  ' : '') + 'ADRENALINE  ' + a.charge + '%'
  if (state.flying)
    el('charge90').textContent = 'ALT ' + Math.round(p.y) + ' M  /  ' + el('charge90').textContent
  bar.style.transform = 'scaleX(' + (a.surge > 0 ? a.surge / 8 : a.charge / 100) + ')'
}
