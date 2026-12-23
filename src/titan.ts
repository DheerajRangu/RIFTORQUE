import * as T from 'three'
import { canvas, texture, glow as halo } from './car'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from './vehicle'
import { scene, player } from './scene'
import { combatBurst, state, reset } from './drive'
import { heat } from './pursuit'
import { el } from './events'
import { earn, garage } from './garage'
import { wreck } from './overboard'
import { paradise as mode } from './paradise-rules'
import {
  titan as t,
  titanStart,
  startTitan,
  titanLive,
  phase,
  range,
  deadline,
  windowOpen,
  titanShot,
  titanReward,
  escaped,
} from './titan-rules'

function build() {
  const root = new T.Group(),
    truck = new T.Group(),
    drone = new T.Group()
  const metal = (color: number) => new T.MeshStandardMaterial({ color, metalness: 0.58, roughness: 0.39 })
  const steel = metal(0x667487),
    dark = metal(0x1d2430),
    orange = metal(0xf2761d)
  const rubber = new T.MeshStandardMaterial({ color: 0x12151a, roughness: 0.89 })
  const red = new T.MeshBasicMaterial({ color: 0xff3118 }),
    glow = new T.MeshBasicMaterial({ color: 0x43ffff })
  function box(
    o: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const part = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 1, Math.min(0.18, w * 0.15, h * 0.18, d * 0.2)),
      m,
    )
    part.position.set(x, y, z)
    part.rotation.z = angle
    o.add(part)
  }
  box(truck, dark, 0, 1.12, 0, 3.86, 1, 14.9)
  box(truck, steel, 0, 2.7, -5.36, 4.2, 3.65, 4.1)
  box(truck, dark, 0, 3.5, -6, 4.28, 1.18, 3)
  box(truck, orange, 0, 4.36, -5.36, 4.46, 0.4, 4.4)
  box(truck, dark, 0, 2.9, 2, 4, 3.23, 10.6)
  box(truck, steel, 0, 4.39, 2, 3.76, 0.42, 10.5)
  box(truck, orange, 0, 0.88, 7.43, 4.53, 0.41, 0.36)
  for (let j = -6; j <= 6; j++) box(truck, dark, j * 0.31, 0.88, 7.64, 0.15, 0.42, 0.05, 0.48)
  const wheel = new T.Group()
  for (const [mat, r, w] of [
    [rubber, 0.92, 0.62],
    [steel, 0.6, 0.67],
    [dark, 0.47, 0.69],
    [orange, 0.21, 0.73],
  ] as const) {
    const part = new T.Mesh(new T.CylinderGeometry(r, r, w, 20), mat)
    part.rotation.z = Math.PI / 2
    wheel.add(part)
  }
  for (let i = 0; i < 8; i++)
    box(
      wheel,
      steel,
      0,
      0.32 * Math.sin((i * Math.PI) / 4),
      0.32 * Math.cos((i * Math.PI) / 4),
      0.72,
      0.07,
      0.07,
    )
  batch(wheel)
  const tyres: T.Group[] = []
  for (const s of [-1, 1]) {
    for (const z of [-6, -3.9, -1.45, 1.26, 3.7, 6.14]) {
      const w = wheel.clone()
      w.position.set(s * 2, 0.93, z)
      tyres.push(w)
    }
    box(truck, orange, s * 2.04, 2.07, 0, 0.63, 0.28, 14.25)
    box(truck, steel, s * 2.01, 3.15, -2.73, 0.38, 3.94, 0.52)
    for (let i = 0; i < 5; i++) {
      box(truck, steel, s * 2.04, 3.22, -1.42 + 1.92 * i, 0.34, 1.93, 1.78)
      box(truck, orange, s * 2.19, 3.63, -1.42 + 1.92 * i, 0.07, 0.21, 1.51)
    }
    box(truck, steel, s * 1.92, 2.89, 7.26, 0.54, 3.24, 0.59)
    for (let i = 0; i < 6; i++) box(truck, red, s * 1.93, 1.88 + i * 0.4, 7.6, 0.32, 0.18, 0.075)
    box(truck, red, s * 1.54, 4.63, 6.92, 0.52, 0.19, 0.5)
    box(drone, dark, s * 0.75, 0, 0, 1.46, 0.15, 0.35)
    box(drone, orange, s * 1.16, 0.08, 0, 0.48, 0.42, 0.59)
    box(drone, red, s * 1.16, 0.12, 0.31, 0.34, 0.09, 0.05)
  }
  box(drone, steel, 0, 0, 0, 1.19, 0.67, 1.12)
  box(drone, glow, 0, 0, 0.57, 0.83, 0.22, 0.08)
  const rotor = new T.Group()
  for (const s of [-1, 1]) {
    box(rotor, dark, s * 1.16, 0.36, 0, 1.38, 0.04, 0.13)
    box(rotor, dark, s * 1.16, 0.36, 0, 0.13, 0.04, 1.38)
  }
  batch(drone)
  drone.add(rotor)
  const core = new T.Mesh(new T.TorusGeometry(0.99, 0.13, 8, 40), glow)
  core.position.set(0, 2.85, 7.35)
  truck.add(core)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    box(truck, steel, 0.63 * Math.sin(a), 2.85 + 0.63 * Math.cos(a), 7.32, 0.12, 0.54, 0.12, -a + 0.32)
  }
  box(truck, glow, 0, 2.85, 7.4, 0.74, 0.74, 0.17, 0.785)
  batch(truck)
  truck.add(...tyres)
  const patch = canvas(96, 192)
  patch.filter = 'blur(6px)'
  patch.fillStyle = 'black'
  patch.fillRect(13, 12, 70, 168)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6.6, 17.8),
    new T.MeshBasicMaterial({ map: texture(patch), opacity: 0.84, transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.065
  truck.add(shadow)
  const signal = new T.Sprite(
    new T.SpriteMaterial({ map: halo, depthWrite: false, blending: T.AdditiveBlending }),
  )
  signal.position.set(0, 0, 0.68)
  signal.scale.setScalar(3.4)
  drone.add(signal)
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.035, 0.055, 1, 6),
    new T.MeshBasicMaterial({ color: 0xff4227, transparent: true, opacity: 0.73, depthWrite: false }),
  )
  const hit = new T.Sprite(
    new T.SpriteMaterial({ map: halo, color: 0x46ffff, depthWrite: false, blending: T.AdditiveBlending }),
  )
  root.add(hit, beam)
  const wave = new T.Mesh(
    new T.TorusGeometry(1, 0.028, 6, 40),
    new T.MeshBasicMaterial({ color: 0xb7ffff, transparent: true, depthWrite: false }),
  )
  root.add(wave)
  const panels = Array.from({ length: 3 }, (_, i) => {
    const plate = new T.Group()
    box(plate, steel, 0, 0, 0, 3.26, 0.96, 0.28)
    box(plate, dark, 0, 0, 0.135, 2.95, 0.66, 0.09)
    for (const s of [-1, 1]) {
      box(plate, orange, s * 0.63, 0, 0.196, 1.31, 0.22, 0.08, s * 0.28)
      box(plate, glow, s * 1.32, 0, 0.2, 0.17, 0.43, 0.08)
    }
    batch(plate)
    const mount = new T.Vector3(0, 1.85 + i, 7.72)
    truck.add(plate)
    plate.position.copy(mount)
    return { plate, mount, age: -1 }
  })
  root.add(truck, drone)
  scene.add(root)
  return { root, truck, drone, rotor, panels, tyres, glow, signal, beam, hit, wave, flash: 0, shadow }
}
let model: ReturnType<typeof build> | undefined
const contact = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0)
function distance() {
  return player.root.position.distanceTo(t.position)
}
export function launchTitan() {
  reset(true, titanStart)
  startTitan()
  model ??= build()
  for (const { plate, mount } of model.panels) {
    model.truck.add(plate)
    plate.position.copy(mount)
    plate.rotation.set(0, 0, 0)
    plate.visible = true
  }
  model.panels.forEach((p) => (p.age = -1))
  model.flash = 0
  model.truck.visible = true
}
export function titanPulse() {
  if (!titanLive()) return false
  if (!model || heat.cooldown > 0 || wreck.active || state.damage >= 100) return true
  const hit = titanShot(distance())
  if (hit === 'Miss') return true
  heat.cooldown = hit === 'Blocked' ? 0.7 : 1.45
  if (hit === 'Blocked') return true
  if (hit === 'Armour') {
    const panel = model.panels[t.plates]
    model.root.attach(panel.plate)
    panel.age = 0
  }
  contact.set(0, 2.8, 7.63).applyQuaternion(t.rotation).add(t.position)
  const point = hit === 'Drone' ? model.drone.position : contact
  combatBurst(point)
  model.hit.position.copy(point)
  model.wave.position.copy(point)
  model.wave.quaternion.copy(t.rotation)
  model.flash = 1
  state.shake = Math.max(state.shake, 0.13)
  state.fuel = Math.min(100, state.fuel + 10)
  return true
}
function animate(dt: number) {
  const { root, truck, tyres, glow, panels, drone, rotor } = model!
  root.visible = true
  const v = model!
  v.flash = Math.max(0, v.flash - dt * 2.15)
  v.hit.visible = v.wave.visible = v.flash > 0
  if (v.flash > 0) {
    v.hit.scale.setScalar((t.core ? 11 : 26) * v.flash)
    v.hit.material.opacity = v.flash
    v.wave.scale.setScalar((1 - v.flash) * (t.core ? 4 : 10))
    v.wave.material.opacity = v.flash
  }
  v.shadow.visible = !!t.core
  truck.position.copy(t.position)
  truck.quaternion.copy(t.rotation)
  for (const wheel of tyres) wheel.rotation.x -= (t.speed * dt) / 0.92
  glow.color.set(windowOpen() ? 0x55ffff : 0xff3520)
  for (const [i, p] of panels.entries()) {
    if (p.age < 0 || !p.plate.visible) continue
    p.age += dt
    const a = p.age,
      sign = i === 1 ? -1 : 1

    p.plate.position.addScaledVector(axis, (4.5 - 9.81 * a) * dt)
    p.plate.position.addScaledVector(contact.set(sign * 6, 0, -9).applyQuaternion(t.rotation), dt)
    p.plate.rotateX(dt * 5)
    p.plate.rotateY(dt * sign * 2)
    if (p.plate.position.y < 0.35 || a > 2) p.plate.visible = false
  }
  drone.visible = phase() === 'Drone' && distance() <= range()
  v.beam.visible = drone.visible && windowOpen()
  if (drone.visible) {
    const f = t.cycle / deadline()
    drone.position
      .set((t.drones % 2 ? 1 : -1) * 4 * Math.sin(f * Math.PI), 5.4 + Math.sin(f * Math.PI) * 2, 2)
      .applyQuaternion(t.rotation)
      .add(t.position)
    drone.position.lerp(player.root.position, f * f)
    drone.position.y += 1.3 * f
    v.signal.material.color.copy(glow.color)
    if (v.beam.visible) {
      const end = contact.copy(player.root.position)
      end.y += 1.15
      v.beam.position.lerpVectors(end, drone.position, 0.5)
      v.beam.scale.y = end.distanceTo(drone.position)
      v.beam.quaternion.setFromUnitVectors(axis, end.sub(drone.position).normalize())
    }
    drone.quaternion.copy(t.rotation)
    drone.rotation.z += 0.26 * Math.sin(f * 6)
    for (const blade of rotor.children) blade.rotation.y += dt * 34
  }
  if (!t.core) {
    if (!t.finish) combatBurst(t.position)
    t.finish += dt
    // Preserve forward momentum while the wreck rolls onto its side.
    const f = Math.min(1, t.finish)
    truck.position.add(contact.set(2.6 * f, 0, -t.speed * f * (1 - 0.35 * f)).applyQuaternion(t.rotation))
    truck.position.y += Math.sin(f * Math.PI) * 2.4 + 2.4 * f
    truck.rotateZ(-f * Math.PI * 0.5)
  }
}
export function titanFrame(dt: number, end: HTMLDialogElement) {
  if (!titanLive()) {
    if (model) model.root.visible = false
    return false
  }
  animate(dt)
  const loss = wreck.active
    ? 'Overboard'
    : state.damage >= 100
      ? 'Wrecked'
      : escaped() || mode.left <= 0
        ? 'Titan escaped'
        : ''
  if (loss || t.finish >= 1) {
    const pay = loss ? 0 : titanReward()
    garage.titanBest = Math.max(garage.titanBest, pay)
    earn(pay)
    end.dataset.mode = 'titan'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'TITAN PURSUIT / BEST ' + garage.titanBest + ' CR'
    el('chaosTitle').textContent = loss || 'Titan disabled'
    el('chaosResult').textContent =
      3 - t.plates + ' plates · ' + (3 - t.drones) + ' drones · ' + (2 - t.core) + ' core hits'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Hold gas and Pulse on cyan'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = model!.root.visible = false
    return true
  }
  const d = Math.ceil(distance())
  const count = t.plates || t.drones || t.core
  el('paradiseScore').textContent =
    'TITAN · ' + phase() + ' ' + count + ' · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent = !mode.started
    ? 'Hold gas · Pulse on cyan'
    : !t.core
      ? 'Core breached'
      : d > range()
        ? 'Close to ' + range() + ' m · ' + d + ' m'
        : !windowOpen()
          ? 'Wait · shield active'
          : heat.cooldown > 0
            ? 'Recharging'
            : t.plates
              ? 'PULSE · Break plate'
              : 'PULSE · ' + (deadline() - t.cycle).toFixed(1) + 's'
  return false
}
