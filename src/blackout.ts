import * as T from 'three'
import { scene, player } from './scene'
import { reset, state } from './drive'
import { serviceTunnel } from './heist-view'
import { descend } from './heist-physics'
import { gridStorm } from './grid-storm'
import { aircraft } from './air-patrol'
import { heat, resetPolice } from './pursuit'
import { el } from './events'
import { earn, garage } from './garage'
import { paradise as mode } from './paradise-rules'
import {
  blackout as run,
  live,
  beginBlackout,
  target,
  activate,
  stepBlackout,
  patrols,
  generators,
  entrance,
  payout,
} from './blackout-rules'

function build() {
  const { tunnel, pads, sign, map, strip } = serviceTunnel()
  const street = new T.Group()
  scene.add(street, tunnel)
  sign.fillStyle = '#07101c'
  sign.fillRect(0, 0, 512, 100)
  sign.font = 'bold 52px sans-serif'
  sign.fillStyle = '#71ffd8'
  sign.textAlign = 'center'
  sign.fillText('GRID CONTROL', 256, 68)
  map.needsUpdate = true
  const cube = new T.BoxGeometry()
  function part(
    g: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(cube, new T.MeshBasicMaterial({ color }))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    g.add(m)
    return m
  }
  const cells = generators.map(({ z }) => {
    const g = new T.Group()
    tunnel.add(g)
    g.position.set(8, 0, z)
    part(g, 0x233549, 0, 1.3, 0, 2, 2.6, 5)
    for (let i = -2; i <= 2; i++) part(g, 0xa7babc, -1, 1, i, 0.1, 1.6, 0.2)
    return part(g, 0xff9224, 0, 2.7, 0, 2.2, 0.26, 5)
  })
  for (const s of [-1, 1]) part(street, 0x33ffda, 8 * s, 3, entrance, 0.45, 6, 0.55)
  part(street, 0x33ffda, 0, 6, entrance, 16, 0.45, 0.55)
  const units = patrols.map((p) => {
    const rig = new T.Group()
    const {hull,rotor,tail}=aircraft()
    street.add(rig)
    rig.add(hull)
    hull.position.y=22
    hull.rotation.y=Math.PI
    const cone = new T.Mesh(
      new T.ConeGeometry(11, 22, 32, 1, true),
      new T.MeshBasicMaterial({
        color: 0x9cdfff,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    )
    cone.position.y = 11
    rig.add(cone)
    rig.position.z = p.z
    return { rig, rotor, tail, cone, p }
  })
  const storm=gridStorm(street)
  return {
    street,
    tunnel,
    draw(dt: number) {
      street.visible = !run.below
      tunnel.visible = run.below
      storm()
      for (const { rig, rotor, tail, cone, p } of units) {
        rig.position.x = p.x
        rotor.rotation.y += dt * 32
        tail.rotation.x += dt * 46
        cone.visible = !p.jammed
      }
      strip.color.set(run.restored >= 2 ? 0x39ffad : 0xff722a)
      cells.forEach((c, i) => {
        c.material.color.set(generators[i].on ? 0x32ffae : 0xff9224)
        pads[i].visible = !generators[i].on
      })
    },
  }
}
let fx: ReturnType<typeof build> | undefined
export function launchBlackout() {
  reset(false, 247, { x: 2.55, z: 850 })
  beginBlackout()
  fx ??= build()
  fx.draw(0)
}
export function blackoutPulse() {
  if (!live()) return false
  const p = player.root.position
  if (heat.cooldown <= 0 && activate(p.x, p.z)) {
    if(!run.below)heat.jam=1.6
    heat.cooldown = 0.85
    state.fuel = Math.min(100, state.fuel + 18)
  }
  return true
}
export function blackoutFrame(dt: number, end: HTMLDialogElement) {
  if (!live()) {
    if (fx) fx.street.visible = fx.tunnel.visible = false
    return false
  }
  const p = player.root.position
  const surface = !run.below
  stepBlackout(dt, p.x, p.z)
  if(surface && mode.started && !run.below){
    heat.mission=run.count
    if(heat.capture>=2)mode.busted=true
  }
  if (surface && run.below) {
    resetPolice()
    state.yaw = state.steer = state.climb = 0
    player.root.rotation.set(0, 0, 0)
    state.speed = T.MathUtils.clamp(state.speed, 18, 49)
    descend(p, state.speed)
  }
  fx!.draw(dt)
  const loss =
    state.damage >= 100
      ? 'Wrecked'
      : mode.busted || run.lock >= 1
        ? 'Police lock-on'
        : mode.left <= 0
          ? 'Time up'
          : run.escaped && run.restored < 2
            ? 'Grid offline'
            : ''
  if (loss || run.escaped) {
    resetPolice()
    const pay = loss ? 0 : payout()
    garage.blackoutBest = Math.max(garage.blackoutBest, pay)
    earn(pay)
    end.dataset.mode = 'blackout'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'BLACKOUT PROTOCOL / BEST ' + garage.blackoutBest + ' CR'
    el('chaosTitle').textContent = loss || 'Grid restored'
    el('chaosResult').textContent =
      run.restored + '/3 generators · ' + Math.ceil(run.lock * 100) + '% detected'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Jam lights · Power 2 generators'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = fx!.street.visible = fx!.tunnel.visible = false
    return true
  }
  el('paradiseScore').textContent =
    (run.below ? 'POWER ' + run.restored + '/3' : 'LOCK ' + Math.ceil(run.lock * 100) + '%') +
    ' · ' +
    Math.ceil(mode.left) +
    's'
  const next = generators.find((g) => !g.on && p.z >= g.z - 5)
  el('paradiseTip').textContent = !mode.started
    ? 'Hold gas · Pulse jams patrols'
    : target(p.x, p.z)
      ? run.below
        ? 'PULSE · Start generator'
        : 'PULSE · Jam helicopter'
      : !run.below
        ? (run.count?'Patrol '+run.count+' · ':'')+'Tunnel · ' + Math.round(Math.hypot(p.z - entrance, p.x)) + ' m'
        : next
          ? 'Power 2 · Next ' + Math.ceil(p.z - next.z) + ' m'
          : 'Control gate · ' + Math.round(Math.hypot(p.z + 254, p.x)) + ' m'
  return false
}
