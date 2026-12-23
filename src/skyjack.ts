import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from './vehicle'
import { scene, player } from './scene'
import { state, pulse } from './drive'
import { heat, crime } from './pursuit'
import { el } from './events'
import { garage, earn } from './garage'
import { wreck } from './overboard'
import { paradise as mode } from './paradise-rules'
import {
  cargo,
  moveCargo,
  capture,
  cargoRange,
  exitGate,
  reach,
  closeRange,
  skyPay,
} from './skyjack-rules'

function airlift() {
  const root = new T.Group(),
    ship = new T.Group()
  const hull = new T.MeshStandardMaterial({ color: 0xaeb9c6, metalness: 0.66, roughness: 0.36 })
  const black = new T.MeshStandardMaterial({ color: 0x172335, metalness: 0.45 })
  const paint = new T.MeshStandardMaterial({ color: 0xe77228, roughness: 0.53 })
  const jet = new T.MeshBasicMaterial({ color: 0x92ffff })
  const amber = new T.MeshBasicMaterial({ color: 0xffb451 })
  function panel(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    bank = 0,
  ) {
    const o = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 1, Math.min(0.34, w * 0.26, h * 0.26, d * 0.26)),
      m,
    )
    o.position.set(x, y, z)
    o.rotation.z = bank
    ship.add(o)
  }
  panel(hull, 0, 0.6, 0, 3.6, 1.6, 10)
  panel(black, 0, 0.8, -4.9, 3.2, 1.1, 2)
  const pod = new T.Group()
  const start = ship.children.length
  panel(paint, 0, -1.1, 1, 3, 1.8, 7)
  panel(black, 0, -1.1, 4.48, 2.6, 1.55, 0.11)
  for (const s of [-1, 1]) {
    panel(paint, s * 0.64, -1.1, 4.56, 1.18, 1.33, 0.08)
    for (let i = 0; i < 6; i++) panel(black, s * (0.2 + i * 0.18), -1.1, 4.61, 0.066, 1.14, 0.045)
    panel(amber, s * 1.35, -1, 4.56, 0.14, 1.48, 0.08)
    panel(hull, s * 0.93, -1.1, 4.68, 0.08, 1.4, 0.06)
  }
  for (let i = -2; i <= 2; i++) panel(black, 0, -1.1, i * 1.5 + 1, 3.12, 1.94, 0.12)
  for (const part of ship.children.slice(start)) pod.add(part)
  batch(pod)
  for (const s of [-1, 1]) {
    panel(hull, s * 4.3, 0.9, 0, 6, 0.42, 2.6, 0.11 * s)
    panel(black, s * 6, 1.18, 0.2, 1.74, 1.7, 5.2)
    panel(paint, s * 6, 1.92, 0.3, 1.82, 0.29, 4)
    panel(hull, s * 2.1, 2, 3.9, 0.33, 3.5, 2, -s * 0.38)
    panel(jet, s * 2.69, 3.62, 4, 0.42, 0.16, 2)
    panel(black, s * 0.96, 0.59, 4.94, 1.45, 1.21, 0.2)
    for (let k = 0; k < 6; k++) panel(hull, s * 0.96, 0.2 + k * 0.16, 5.08, 1.23, 0.055, 0.14)
    panel(amber, s * 1.12, 0.07, 5.11, 0.82, 0.078, 0.1)
    panel(paint, s * 2.52, 3.19, 4.17, 0.37, 0.31, 1.63, -s * 0.38)
    panel(black, s * 4.15, 0.77, 1.1, 3, 0.26, 1.57, 0.11 * s)
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7
      panel(hull, s * 6 + 0.46 * Math.sin(a), 1.19 + 0.46 * Math.cos(a), 3.14, 0.07, 0.55, 0.06, -a + 0.3)
    }
    for (const [m, r, z] of [
      [black, 0.94, 2.9],
      [jet, 0.71, 3.02],
      [black, 0.38, 3.09],
    ] as const) {
      const tube = new T.Mesh(new T.CylinderGeometry(r, r, 0.2, 16), m)
      tube.rotation.x = Math.PI / 2
      tube.position.set(s * 6, 1.19, z)
      ship.add(tube)
    }
  }
  batch(ship)
  const ships = cargo.map(() => {
    const o = ship.clone()
    root.add(o)
    return o
  })
  const pods = cargo.map(() => {
    const o = pod.clone()
    root.add(o)
    return o
  })
  const release = cargo.map(() => -1)
  const ring = new T.Mesh(new T.TorusGeometry(1, 0.026, 6, 64), amber)
  root.add(ring)
  const fins = new T.Group()
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const fin = new T.Mesh(new T.BoxGeometry(0.12, 0.045, 0.045), jet)
    fin.position.set(1.09 * Math.cos(a), 1.09 * Math.sin(a), 0)
    fin.rotation.z = a
    fins.add(fin)
  }
  batch(fins)
  ring.add(fins)
  scene.add(root)
  return { root, ships, pods, release, ring, fins, jet, amber }
}
let fleet: ReturnType<typeof airlift> | undefined
const running = () => mode.active && mode.skyjack
export function hijack() {
  if (!running() || mode.payloads >= 3) return false
  if (!state.flying || state.folded || wreck.active || heat.cooldown > 0) return true
  if (cargoRange(player.root.position) > reach) return false
  if (pulse() && capture(player.root.position)) {
    heat.cooldown = 2.4
    crime(125, 0)
    state.fuel = Math.min(100, state.fuel + 24)
  }
  return true
}
export function skyFrame(end: HTMLDialogElement) {
  if (!running()) {
    if (fleet) fleet.root.visible = false
    return false
  }
  fleet ??= airlift()
  const { root, ships, pods, release, ring, fins, jet, amber } = fleet
  root.visible = true
  moveCargo()
  const p = player.root.position,
    time = 65 - mode.left
  for (const [i, ship] of ships.entries()) {
    if (i >= mode.payloads) release[i] = -1
    else if (release[i] < 0) release[i] = time
    const age = release[i] < 0 ? 0 : time - release[i]
    ship.visible = age < 4
    ship.position.copy(cargo[i])
    const side = i === 1 ? -1 : 1
    ship.rotation.set(0, 0, 0.1 * Math.sin(time * 0.47 + i * 2.2))
    const pod = pods[i]
    pod.visible = age < 0.78
    pod.position.copy(ship.position)
    pod.rotation.copy(ship.rotation)
    pod.scale.setScalar(1)
    if (age > 0) {
      const bank = Math.min(1, age * 1.45)
      ship.position.x += side * age * age * 11
      ship.position.y += age * age * 6
      ship.rotation.set(0.34 * bank, -side * 0.93 * bank, -side * 0.81 * bank)
      if (pod.visible) {
        const t = age / 0.78
        pod.position.lerp(p, t * t)
        pod.position.y -= Math.sin(t * Math.PI) * 2
        pod.scale.setScalar(1 - t * t)
        pod.rotation.y = t * 4
      }
    }
  }
  const goal = cargo[mode.payloads] ?? exitGate
  const distance = cargoRange(p),
    exit = goal === exitGate
  const ready = distance <= reach && !heat.cooldown && !exit
  ring.position.copy(goal)
  ring.scale.setScalar(exit ? 34 : 9)
  ring.material = exit || ready ? jet : amber
  fins.rotation.z = time * 0.48
  const lost = mode.busted
    ? 'Busted'
    : wreck.active
      ? 'Ditched at sea'
      : state.damage >= 100
        ? 'Wrecked'
        : mode.left <= 0
          ? 'Out of time'
          : ''
  const pay = lost || !state.flying || state.folded ? 0 : skyPay(p)
  if (lost || pay) {
    garage.skyBest = Math.max(garage.skyBest, pay)
    earn(pay)
    end.dataset.mode = 'skyjack'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'SKYJACK / BEST ' + garage.skyBest + ' CR'
    el('chaosTitle').textContent = lost || 'Cargo delivered'
    el('chaosResult').textContent = mode.payloads + '/3 payloads · ' + mode.precision + ' close captures'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Pulse each aircraft within 54 m'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = root.visible = false
    return true
  }
  const dir = Math.atan2(p.x - goal.x, p.z - goal.z) - state.yaw
  const arrow = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][Math.round((dir * 4) / Math.PI) & 7]
  const height = goal.y - p.y
  const guide = Math.abs(height) > 20 ? (height > 0 ? 'Climb' : 'Descend') : exit ? 'Exit gate' : 'Cargo'
  el('paradiseScore').textContent = 'SKYJACK ' + mode.payloads + '/3 · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent =
    !state.flying || state.folded
      ? 'Open wings'
      : !mode.started
        ? 'Hold gas · Pulse within 54 m'
        : ready
          ? distance <= closeRange
            ? 'PULSE NOW · +700 CR'
            : 'PULSE · ' + Math.ceil(distance) + ' m'
          : arrow + ' ' + guide + ' · ' + Math.ceil(distance) + ' m'
  return false
}
