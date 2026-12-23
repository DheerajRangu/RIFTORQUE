import * as T from 'three'
import { convoy, convoyState, shelter, moveConvoy, interceptDrone, escortPay } from './apocalypse-rules'
import { paradise as mode, ignite, spans, delay } from './paradise-rules'
import { at, unit, highway, nearest, shore } from './geography'
import { scene, player } from './scene'
import { serviceVehicle } from './transit'
import { state, quake, combatBurst } from './drive'
import { heat } from './pursuit'
import { wreck } from './overboard'
import { el } from './events'
import { garage, earn } from './garage'
import { destruction } from './demolition'
const running = () => mode.active && mode.escort
function routeDistance(p: T.Vector3) {
  return p.x < shore ? p.x : shore + nearest(p.x, p.z).s
}
function place(o: T.Object3D, d: number, lane: number) {
  if (d <= shore) {
    o.position.set(d, 0, 640 + lane)
    o.rotation.y = -Math.PI / 2
  } else {
    o.position.copy(at(d - shore, lane))
    o.rotation.y = highway[Math.round((d - shore) / unit)].angle
  }
}
function vehicles() {
  const root = new T.Group()
  const units = [serviceVehicle('rescue'), serviceVehicle('bus'), serviceVehicle('rescue')]
  const amber = new T.MeshBasicMaterial({ color: 0xff461e })
  const blue = new T.MeshBasicMaterial({ color: 0x50ffff })
  const lamps = units.map((u, i) => {
    const lamp = new T.Mesh(new T.BoxGeometry(1.6, 0.16, 0.38), blue)
    lamp.position.y = 2.91
    u.add(lamp)
    return lamp
  })
  const drone = new T.Group()
  const hull = new T.Mesh(new T.OctahedronGeometry(1), new T.MeshStandardMaterial({ color: 0x202537 }))
  hull.scale.set(1.9, 0.7, 1)
  drone.add(hull)
  for (const s of [-1, 1]) {
    const fan = new T.Mesh(new T.TorusGeometry(0.7, 0.12, 6, 16), amber)
    fan.rotation.x = Math.PI / 2
    fan.position.x = s * 1.7
    drone.add(fan)
  }
  const beam = new T.Mesh(new T.CylinderGeometry(0.06, 0.2, 1, 7), amber)
  const point = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0)
  const gate = new T.Mesh(new T.TorusGeometry(10, 0.29, 8, 40), blue)
  place(gate, shelter, 0)
  root.add(...units, drone, beam, gate)
  scene.add(root)
  function paint() {
    root.visible = running()
    if (!root.visible) return
    const t = 100 - mode.left
    units.forEach((u, i) => {
      place(u, convoy.distance + 18 * i, -2)
      lamps[i].material = Math.floor(t * 5 + i) % 2 ? blue : amber
    })
    drone.visible = beam.visible = !!convoy.lock
    if (!drone.visible) return
    place(drone, convoy.distance + 10, 4 + Math.cos(t * 3) * 2)
    drone.position.y = 6 + Math.sin(t * 4)
    const target = units[0].position
    beam.position.lerpVectors(target, drone.position, 0.5)
    point.subVectors(drone.position, target)
    beam.scale.y = point.length()
    beam.quaternion.setFromUnitVectors(axis, point.normalize())
  }
  return { root, drone, units, paint }
}
let models: ReturnType<typeof vehicles> | undefined
export function startEscort() {
  mode.escort = true
  mode.left = 100
  Object.assign(convoy, convoyState())
  models ??= vehicles()
  models.paint()
}
export function escortPulse() {
  if (!running() || !convoy.lock) return false
  if (heat.cooldown > 0 || wreck.active || !models) return true
  if (interceptDrone(player.root.position.distanceTo(models.drone.position))) {
    combatBurst(models.drone.position)
    heat.cooldown = 2.5
    state.fuel = Math.min(100, state.fuel + 18)
  }
  return true
}
export function escortFrame(dt: number, end: HTMLDialogElement) {
  if (!running()) {
    if (models) models.root.visible = false
    return false
  }
  const v = models!,
    p = player.root.position,
    c = convoy
  const gap = p.distanceTo(v.units[0].position)
  if (mode.started) {
    if (moveConvoy(dt, gap)) {
      combatBurst(v.units[0].position)
      state.shake = Math.max(0.12, state.shake)
    }
    if (c.shock < 8 && c.distance >= -415 + c.shock * 123) {
      quake(c.shock % 2 ? 1 : -1)
      c.shock++
    }
    for (const [i, x] of [480, 320, 160].entries()) if (c.distance > x + 26) ignite(18 + i * 3)
    for (let i = 0; i < 3; i++) if (c.distance > shore + spans[i].center + 30) ignite(i * 3)
  }
  v.paint()
  const lost = mode.busted
    ? 'Busted'
    : state.damage >= 100
      ? 'Wrecked'
      : !c.health
        ? 'Convoy lost'
        : mode.left <= 0
          ? 'Time expired'
          : ''
  if (lost || (c.distance >= shelter && gap < 50 && !wreck.active)) {
    const pay = lost ? 0 : escortPay(c.health, c.saves)
    if (pay) garage.escortBest = Math.max(garage.escortBest, pay)
    earn(pay)
    end.dataset.mode = 'apocalypse'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'PROJECT APOCALYPSE / BEST ' + garage.escortBest + ' CR'
    el('chaosTitle').textContent = lost || 'Convoy evacuated'
    el('chaosResult').textContent =
      c.saves +
      ' drones stopped · ' +
      destruction.towers +
      ' towers · ' +
      mode.tanks +
      ' tankers · ' +
      mode.drops +
      ' spans down'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Stay close and Pulse the drones'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = false
    v.root.visible = false
    return true
  }
  const bar = el('paradiseBar')
  const d = convoy.lock ? p.distanceTo(v.drone.position) : gap
  const falling = spans.find((b) => b.age >= 0 && b.age < delay)
  bar.classList.toggle('warning', !!c.lock || gap > 105 || !!falling)
  el('paradiseScore').textContent = 'ESCORT ' + Math.ceil(c.health) + '% · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent = !mode.started
    ? 'Hold gas to follow · Pulse drones'
    : c.lock
      ? (d <= 39 ? 'PULSE NOW' : 'Close to 39 m · ' + Math.ceil(d) + ' m') +
        ' / ' +
        c.lock.toFixed(1) +
        's'
      : c.cover
        ? 'Drone down · ' + c.saves + '/6'
        : gap > 70
          ? (routeDistance(p) > c.distance ? 'Wait for convoy' : 'Catch up') +
            ' · ' +
            Math.ceil(gap) +
            ' m'
          : falling
            ? 'Bridge collapsing · keep moving'
            : Math.ceil(shelter - c.distance) + ' m to shelter · ' + c.saves + '/6 drones'
  return false
}
