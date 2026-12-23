import { breach, runState, bounty, wantedRun as run } from './wanted-rules'
import { clearWall, animateWall, showWall, smash } from './barricade'
import { hazardImpact } from './drive'
import { roll, inDodgeWindow } from './air-roll'
import * as T from 'three'
import { chaos as c, resetChaos, advanceChaos, payout } from './chaos-state'
import { player, scene } from './scene'
import { state, quake, power, sight, rollAvailable } from './drive'
import { heat, arrestSeconds, resetPolice, units, disableUnit } from './pursuit'
import { garage, earn } from './garage'
import { wreck } from './overboard'
import { stunt } from './stunts'
import { el } from './events'
import { batch } from './vehicle'
import './chaos.css'

const names = [
  '',
  'Patrol',
  'Interceptors',
  'Air support',
  'EMP squad',
  'Lockdown',
  'Siege',
  'Apocalypse',
]
const banner = el('chaosBar')
const spot = new T.Vector3()
const radius = 7
// The aircraft and the targeting marker are reused across all attempts.
export function airSupport() {
  const group = new T.Group(),
    heli = new T.Group(),
    rotor = new T.Group(),
    drone = new T.Group()
  const dark = new T.MeshStandardMaterial({ color: 0x283547, metalness: 0.55, roughness: 0.38 })
  const shell = new T.MeshStandardMaterial({ color: 0x929ca4 })
  const glass = new T.MeshStandardMaterial({ color: 0x112438, metalness: 0.77, roughness: 0.16 })
  const amber = new T.MeshBasicMaterial({ color: 0xff632b }),
    blue = new T.MeshBasicMaterial({ color: 0x56ddff })
  const cube = new T.BoxGeometry()
  function part(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = cube,
  ) {
    const mesh = new T.Mesh(g, m)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  const orb = new T.SphereGeometry(1, 16, 10)
  part(heli, dark, 0, 0, 0, 1.45, 1.46, 3.4, orb)
  part(heli, glass, 0, 0.18, -1.6, 1.38, 1.23, 2, orb)
  part(heli, shell, 0, 0.3, 4, 0.52, 0.55, 6).rotation.x = -0.12
  part(heli, dark, 0, 1.55, 6.7, 0.24, 2.4, 1.2).rotation.x = 0.3
  part(heli, amber, 0, 2.7, 7, 0.26, 0.21, 0.43)
  part(heli, dark, 0, 1.46, 0, 0.25, 1.1, 0.25)
  part(rotor, dark, 0, 0, 0, 13, 0.09, 0.25)
  part(rotor, dark, 0, 0, 0, 0.25, 0.09, 13)
  for (const s of [-1, 1]) {
    part(heli, shell, s * 0.99, -1.62, 0, 0.16, 0.17, 4.5)
    for (const z of [-1, 1]) part(heli, dark, s * 0.99, -1.14, z, 0.13, 1, 0.14)
    part(heli, s > 0 ? amber : blue, s * 1.33, 0, 0, 0.26, 0.24, 1.66)
    part(drone, dark, s * 0.82, 0, 0, 1.85, 0.24, 0.45)
    part(drone, amber, s * 1.56, 0, 0, 0.55, 0.18, 0.55, new T.CylinderGeometry(1, 1, 1, 12))
  }
  part(drone, dark, 0, 0, 0, 0.83, 0.51, 1.21, orb)
  part(drone, amber, 0, -0.22, 0.84, 0.53, 0.21, 0.52)
  batch(heli)
  batch(drone)
  batch(rotor)
  rotor.position.y = 2
  heli.add(rotor)
  const beam = new T.Mesh(
    new T.ConeGeometry(4, 1, 18, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffefbd,
      transparent: true,
      opacity: 0.105,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  const marker = new T.Mesh(new T.TorusGeometry(radius, 0.19, 5, 48), amber)
  marker.rotation.x = Math.PI / 2
  const lock = new T.Mesh(new T.TorusGeometry(radius, 0.09, 5, 48), blue)
  lock.rotation.x = Math.PI / 2
  const escort = heli.clone()
  const escortRotor = escort.children[heli.children.indexOf(rotor)]
  group.add(heli, beam, marker, lock, drone, escort)
  scene.add(group)
  return { group, heli, escort, escortRotor, beam, marker, lock, rotor, drone }
}
let assets: ReturnType<typeof airSupport> | undefined
let clock = 0
const up = new T.Vector3(0, 1, 0),
  dir = new T.Vector3()
function aircraft(dt: number) {
  if (c.level < 3) return
  const a = (assets ??= airSupport()),
    p = player.root.position
  a.group.visible = true
  clock += dt
  const side = 3.5 * Math.sin(clock * 0.57),
    sin = Math.sin(state.yaw),
    cos = Math.cos(state.yaw)
  const distance = Math.max(43, Math.abs(state.speed) * 0.62)
  a.heli.position.set(
    p.x - distance * sin + side * cos,
    p.y + 8.6 + Math.sin(clock),
    p.z - distance * cos - side * sin,
  )
  a.heli.rotation.set(
    0.08,
    state.yaw + Math.PI + 0.35 * Math.sin(clock * 0.57),
    -0.16 * Math.cos(clock * 0.57),
  )
  a.rotor.rotation.y += dt * 26
  a.heli.visible = sight(p, a.heli.position)
  a.escort.visible = c.wanted && c.level === 10
  if (a.escort.visible) {
    a.escort.position.set(p.x - 66 * sin - 6 * cos, p.y + 10, p.z - 66 * cos + 6 * sin)
    a.escort.rotation.set(0.1, state.yaw + Math.PI + 0.25, 0.14)
    a.escortRotor.rotation.y -= dt * 29
    a.escort.visible = sight(p, a.escort.position)
  }
  c.lit = a.beam.visible = a.heli.visible && heat.jam <= 0
  if (a.escort.visible && !heat.jam) c.lit = true
  dir.subVectors(a.heli.position, p)
  a.beam.scale.y = dir.length()
  a.beam.position.copy(p).addScaledVector(dir, 0.5)
  a.beam.quaternion.setFromUnitVectors(up, dir.normalize())
  a.drone.visible = c.level >= 4
  a.drone.position.set(p.x - 12 * sin - 6 * cos, p.y + 4.3, p.z - 12 * cos + 6 * sin)
  a.drone.rotation.y = state.yaw
  if (a.drone.visible) a.drone.visible = sight(p, a.drone.position)
  a.marker.visible = a.lock.visible = c.warning > 0
  if (c.warning) {
    a.marker.position.copy(spot)
    a.lock.position.copy(spot)
    a.lock.scale.setScalar(c.warning / 1.65)
  }
}
function message(text: string) {
  c.notice = text
  c.noticeTime = 1.5
}
export function counterEMP() {
  if (!c.active || !c.warning) return
  c.warning = 0
  c.dodged++
  message(c.wanted ? 'EMP DEFLECTED' : 'EMP DEFLECTED  /  +80 CR IF CLEAR')
}
// Only the just-earned bounty can be offered. Banking or retrying closes the offer.
let offer = 0
export function takeOffer() {
  if (!offer || garage.credits < offer) return 0
  const amount = offer
  offer = 0
  earn(-amount)
  return amount
}
export function bankOffer() {
  offer = 0
}
const money = (value: number) => value.toLocaleString('en-US') + ' CR'
let cleared = 0
export function beginChaos(wanted = false, stake = 0) {
  bankOffer()
  el('overtimeOffer').hidden = true
  el('chaosExit').textContent = 'Free drive'
  el('chaosRetry').textContent = stake ? 'Standard run' : 'Retry'
  resetChaos(true)
  clearWall()
  c.wanted = wanted
  el('chaosEnd').dataset.mode = wanted ? 'wanted' : 'chaos'
  el('chaseLabel').textContent = stake
    ? 'RIFTORQUE / OVERTIME'
    : wanted
      ? 'RIFTORQUE / MOST WANTED'
      : 'RIFTORQUE / CHAOS MODE'
  el('hud').classList.toggle('mostWanted', wanted)
  if (wanted) {
    Object.assign(run, runState(stake))
    cleared = 0
    c.level = run.course[0].stars
    showWall(0)
  }
  heat.level = c.level
  clock = 0
  if (assets) assets.group.visible = false
  banner.hidden = false
  el('hud').classList.add('survival')
}
function hide() {
  clearWall()
  el('hud').classList.remove('mostWanted')
  if (assets) assets.group.visible = false
  banner.hidden = true
  el('hud').classList.remove('survival')
}
function finish(reason: string) {
  if (c.wanted) {
    const won = reason === 'Escaped'
    const reward = won ? bounty(run, !garage.wantedWins) : 0
    if (won) {
      if (run.stake) {
        garage.overtimeWins++
        garage.overtimeBest = Math.min(garage.overtimeBest || Infinity, run.elapsed)
      } else {
        garage.wantedWins++
        garage.wantedBest = Math.min(garage.wantedBest || Infinity, run.elapsed)
        offer = reward
        el('overtimeOffer').hidden = false
        el('overtimeStart').textContent = 'Stake ' + money(offer) + ' → Win ' + money(offer * 2)
        el('chaosExit').textContent = 'Keep bounty'
      }
      earn(reward)
    }
    el('chaosTitle').textContent = won ? (run.stake ? 'Bounty doubled' : '10★ Escaped') : reason
    el('chaosResult').textContent =
      run.gate +
      '/' +
      run.course.length +
      ' barriers · ' +
      run.gold +
      ' gold · ' +
      run.elapsed.toFixed(1) +
      ' s'
    el('chaosPrize').textContent = won
      ? '+' +
        money(reward) +
        ' · Best ' +
        (run.stake ? garage.overtimeBest : garage.wantedBest).toFixed(1) +
        ' s'
      : run.stake
        ? 'Lost ' + money(run.stake) + ' · Original escape saved'
        : 'No bounty · Stay on the road and smash every barrier'
    resetChaos()
    resetPolice()
    hide()
    return true
  }
  const won = reason === 'Survived',
    first = garage.chaosWins === 0
  const reward = won ? payout(first) : 0
  garage.chaosBest = Math.max(garage.chaosBest, 180 - c.left)
  if (won) garage.chaosWins++
  earn(reward)
  el('chaosTitle').textContent = won ? 'City escaped' : reason
  el('chaosResult').textContent =
    'Level ' +
    c.level +
    ' · ' +
    Math.floor(180 - c.left) +
    '/180 s · ' +
    c.tricks +
    ' landings · ' +
    c.dodged +
    ' EMP evaded · ' +
    c.counters +
    ' perfect rolls'
  el('chaosPrize').textContent = won
    ? '+' + reward + ' CR' + (first ? ' · Turbo cell unlocked · +1 nitro/s' : '')
    : 'Best survival · ' + Math.floor(garage.chaosBest) + ' s'
  resetChaos()
  resetPolice()
  hide()
  return true
}
function wantedStep(dt: number, tone: (high: boolean) => void) {
  if (!c.started && Math.abs(state.speed) > 1) c.started = true
  if (!c.started) return
  animateWall(dt, run.gate)
  if (cleared > 0) {
    cleared -= dt
    if (cleared <= 0) return 'Escaped'
    return
  }
  c.emp = Math.max(0, c.emp - dt)
  c.noticeTime = Math.max(0, c.noticeTime - dt)
  const p = player.root.position
  // Sweep the front bumper so the panel breaks before it clips through the hood.
  const hit = breach(run, dt, p.x - 2.25 * Math.sin(state.yaw), p.y, p.z - 2.25 * Math.cos(state.yaw))
  if (!hit) return
  if (typeof hit === 'string') return hit
  smash(hit.lane)
  if (hit.gold) {
    state.shake = Math.max(0.09, state.shake)
    heat.jam = Math.max(1.6, heat.jam)
    state.fuel = Math.min(100, state.fuel + 25)
    message('Gold breach • +25 nitro • Radar jammed')
  } else {
    hazardImpact(0, 0)
    if (state.damage >= 100) return 'Vehicle lost'
    message('Armoured panel • −10 hull')
  }
  if (hit.won) {
    cleared = 0.65
    c.warning = 0
    heat.jam = 2
    return
  }
  c.level = run.course[run.gate].stars
  if (c.level === 7) message('Viper joined • Watch your rear')
  if (c.level === 10 && !run.stake) message('Spectre joined • Final blockade')
  tone(hit.gold)
}
export function chaosStep(dt: number, tone: (high: boolean) => void) {
  if (!c.active) {
    if (!banner.hidden) hide()
    return false
  }
  if (c.wanted && cleared > 0) {
    if (wantedStep(dt, tone)) return finish('Escaped')
    el('chaosTip').textContent = 'Blockade breached'
    return false
  }
  if (wreck.active || state.damage >= 100) return finish('Vehicle lost')
  if (heat.capture >= arrestSeconds()) return finish('Busted')
  const old = c.level
  const result = c.wanted
    ? wantedStep(dt, tone)
    : advanceChaos(dt, state.speed, Math.max(0, heat.points - heat.pedestrianHeat))
  if (result) return finish(result)
  heat.level = c.level
  if (c.level !== old && !c.wanted) tone(true)
  if (!c.wanted && c.level >= 6 && (c.collapse -= dt) <= 0) {
    const side = Math.sin(clock) > 0.0 ? 1 : -1
    if (quake(side) || quake(-side)) message('TOWER FALLING AHEAD')
    c.collapse = c.level === 7 ? 6 : 9
  }
  if (c.level >= 4 && !cleared) {
    if (c.warning > 0) {
      if (heat.jam > 0) counterEMP()
      else if ((c.warning -= dt) <= 0) {
        c.warning = 0
        if (rollAvailable() && inDodgeWindow()) {
          c.dodged++
          c.counters++
          state.fuel = Math.min(100, state.fuel + 25)
          let closest = 75 * 75,
            target
          for (const u of units) {
            if (!u.active || !u.wings.visible) continue
            const d = u.root.position.distanceToSquared(player.root.position)
            if (d < closest && sight(player.root.position, u.root.position)) {
              closest = d
              target = u
            }
          }
          if (target) disableUnit(target, player.root.position)
          heat.jam = Math.max(heat.jam, 1.5)
          message(c.wanted ? 'PERFECT ROLL • +25 NITRO' : 'PERFECT ROLL • +25 NITRO • +300 CR IF CLEAR')
          tone(true)
        } else if (
          player.root.position.distanceTo(spot) < radius &&
          !(power.left > 0 && (garage.selected === 2 || garage.selected === 5 || garage.selected === 13))
        ) {
          c.emp = 2.4
          state.fuel = Math.max(0, state.fuel - 32)
          state.shake = 0.2
          heat.noise = 0.7
        } else {
          c.dodged++
          message(c.wanted ? 'EMP EVADED' : 'EMP EVADED  /  +80 CR IF CLEAR')
        }
      }
    } else if (!heat.jam && (c.next -= dt) <= 0) {
      c.warning = 1.65
      c.shots++
      c.next = c.level >= 7 ? 4.8 : 7
      const dist = state.speed * c.warning
      spot.copy(player.root.position)
      spot.x -= Math.sin(state.yaw) * dist
      spot.z -= Math.cos(state.yaw) * dist
      spot.y += 0.22
      tone(false)
    }
  }
  aircraft(dt)
  const text = c.level === 7 ? Math.ceil(c.left) + ' s' : c.level + ' / 7'
  const wall = run.course[run.gate]
  const timer = c.wanted
    ? (run.gate >= run.course.length - 1
        ? 'FINAL'
        : (run.stake ? 'OT ' : 'WALL ') + (run.gate + 1) + '/' + run.course.length) +
      ' · ' +
      Math.ceil(run.remaining) +
      ' s'
    : names[c.level] + '  ·  ' + text
  const tip = !c.started
    ? c.wanted
      ? run.stake
        ? 'Overtime • ' + money(run.stake) + ' at risk'
        : 'Smash gold • Red costs 10 hull'
      : 'Accelerate • Survive level 7 for 180s'
    : c.stall > 2
      ? 'Speed up • Stalled in ' + Math.ceil(10 - c.stall) + 's'
      : c.warning > 0
        ? rollAvailable() &&
          state.speed >= 12 &&
          player.root.position.y >= 12 &&
          state.lift >= 0.9 &&
          !roll.cooldown &&
          state.target &&
          c.warning >= 0.24 &&
          c.warning <= 0.8
          ? 'ROLL NOW • TAP OR PRESS SPACE'
          : 'EMP ' + Math.max(0.1, c.warning).toFixed(1) + 's • Turn, brake or Pulse'
        : c.emp
          ? 'Nitro offline • ' + c.emp.toFixed(1) + 's'
          : stunt.index >= 0 && stunt.duration
            ? stunt.text
            : c.noticeTime
              ? c.notice
              : c.wanted
                ? wall
                  ? ['Far left', 'Inner left', 'Inner right', 'Far right'][wall.gold] +
                    ' • ' +
                    Math.max(0, Math.round(player.root.position.z - wall.z)) +
                    ' m'
                  : 'Blockade breached'
                : c.level === 7
                  ? 'Stay above 29 km/h • ' + c.dodged + ' dodges'
                  : rollAvailable()
                    ? 'Steer + Roll • Dodge at the gold cue'
                    : c.level < 3
                      ? 'Right lane • Tap nitro at the apex'
                      : 'Survive the pursuit • No quick repairs'
  if (el('chaosTimer').textContent !== timer) el('chaosTimer').textContent = timer
  if (el('chaosTip').textContent !== tip) el('chaosTip').textContent = tip
  banner.classList.toggle('alert', !!c.warning || c.stall > 2)
  return false
}
