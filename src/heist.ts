import * as T from 'three'
import { contracts, heistPay, scan, scanners } from './heist-rules'
import { clearHeistPhysics, descend, heistDrive, syncConvoy, takeCar } from './heist-physics'
import { heistView } from './heist-view'
import { cars, garage, earn } from './garage'
import { expedition as e, worlds, routeFor } from './league'
import { player } from './scene'
import { state, keys, cancelPower, setModel, power } from './drive'
import { crime, resetPolice, heat } from './pursuit'
import { wreck } from './overboard'
import { elevation } from './grades'
import { el } from './events'
import './heist.css'

const cr = (n: number) => n.toLocaleString('en-US') + ' CR'
export function blackMarket(
  launch: (map: number, stage: number, hard: boolean, roam: boolean) => void,
  restore: () => void,
  back: () => void,
  ping: (high: boolean) => void,
) {
  const hub = el('heistHub') as HTMLDialogElement
  let session: T.Vector3[] | undefined, view: ReturnType<typeof heistView> | undefined
  let id = 0,
    job = contracts[0],
    report = '',
    result = false,
    travel = 0,
    scans = 0,
    step = 0,
    lastX = 0,
    lastZ = 260
  const active = () => !!session && session === e.route && e.stage === job.map * 2
  function draw() {
    hub.innerHTML = `<header><div><small>RIFTORQUE / ${garage.heistTimes.filter(Boolean).length} OF 3 DELIVERED</small><h2>BLACK MARKET</h2></div><button id="leaveMarket">${result ? 'Free drive' : 'Back'}</button></header>
 ${report ? '<strong role="status" id="heistReport">' + report + '</strong>' : ''}
 <p>Get within 42 m and tap Take. Use your power to escape. Follow the gates to the tunnel. Cross gold scanners for extra credits and deliver to the lit garage.</p>
 <div class="contracts">${contracts
   .map((j, i) => {
     const model = cars[j.car],
       time = garage.heistTimes[i]
     return `<button data-contract="${i}" style="--ink:${model.accent}"><small>${worlds[j.map].name} / ${j.limit}s</small><b>${j.name}</b><span>${model.name} · ${model.power}</span><span>${time ? 'Best ' + time.toFixed(1) + ' s' : j.den}</span><em>Drive · ${cr(heistPay(i, !time, 100, 0))} + bonus</em></button>`
   })
   .join(
     '',
   )}</div><footer>Free entry · Cars are borrowed for the job. Your garage selection stays saved.</footer>`
    hub
      .querySelectorAll<HTMLButtonElement>('[data-contract]')
      .forEach((b, i) => (b.onclick = () => go(i)))
    el('leaveMarket').onclick = close
  }
  function close() {
    hub.close()
    if (result) launch(job.map, -1, false, false)
    else back()
  }
  hub.oncancel = (ev) => {
    ev.preventDefault()
    close()
  }
  function open() {
    result = false
    report = ''
    draw()
    hub.showModal()
  }
  function go(i: number) {
    hub.close()
    job = contracts[(id = i)]
    launch(job.map, job.map * 2, false, false)
    session = e.route
    session.length = 0
    session.push(new T.Vector3())
    view ??= heistView()
    view.prepare(id)
    travel = step = scans = lastX = 0
    lastZ = 260
    convoy()
  }
  function convoy() {
    const line = job.map ? routeFor(job.map) : null
    for (const [i, vehicle] of view!.vehicles.entries()) {
      const distance = travel + 65 + (i ? 14 : 0)
      if (line) {
        const t = distance / line[0].distanceTo(line[1]),
          n = Math.floor(t)
        vehicle.position.lerpVectors(line[n], line[n + 1], t - n)
        vehicle.rotation.y = Math.atan2(line[n].x - line[n + 1].x, line[n].z - line[n + 1].z)
      } else {
        vehicle.position.set(2.55, 0, 1360 - distance)
        vehicle.rotation.y = 0
      }
      if (i) vehicle.translateX(i === 1 ? -4 : 4)
      vehicle.position.y = elevation(job.map, vehicle.position.x)
    }
    syncConvoy(view!.vehicles)
    e.route[0].copy(view!.vehicles[0].position)
  }
  function clear() {
    session = undefined
    if (view) view.root.visible = false
    clearHeistPhysics()
    restore()
  }
  function finish(reason: string) {
    if (!reason) {
      const previous = garage.heistTimes[id]
      const pay = heistPay(id, !previous, state.damage, scans)
      garage.heistTimes[id] = Math.min(previous || Infinity, e.time)
      earn(pay)
      report = job.den + ' · ' + e.time.toFixed(1) + 's · ' + scans + '/3 scans · +' + cr(pay)
    } else report = reason + ' · No delivery bonus'
    resetPolice()
    cancelPower()
    clear()
    e.stage = -1
    e.route = []
    result = true
    draw()
    hub.showModal()
    return true
  }
  function grab() {
    if (!active() || heistDrive.loan >= 0) return false
    if (!e.started || state.damage >= 100 || player.root.position.distanceTo(e.route[0]) > 42) return true
    cancelPower()
    power.cooldown = 0
    takeCar(job.car)
    for (const v of view!.vehicles) v.visible = false
    player.paint.color.set(cars[job.car].color)
    setModel()
    state.fuel = 100
    e.route.length = 0
    if (job.map) {
      for (const k of [31, 48, 66, 85, 103, 120]) e.route.push(routeFor(job.map)[k].clone())
    } else for (const z of [1080, 860, 640, 420, 200, -20]) e.route.push(new T.Vector3(2.55, 0, z))
    crime([140, 235, 365][id], 0)
    heat.jam = 2
    ping(true)
    return true
  }
  function tick(dt: number) {
    if (!active()) {
      if (session) clear()
      return false
    }
    if (e.busted || wreck.active || state.damage >= 100)
      return finish(e.busted ? 'Busted' : 'Vehicle lost')
    if (!e.started) e.started = keys.has('KeyW') || Math.abs(state.speed) > 1
    if (!e.started) return false
    e.time += dt
    if (e.time >= job.limit) return finish('Time expired')
    const p = player.root.position
    if (heistDrive.loan < 0) {
      travel += dt * (10 + id * 1.5)
      if (travel > 107) return finish('Convoy escaped')
      convoy()
    } else if (!heistDrive.below) {
      const goal = e.route[e.index]
      if (Math.hypot(goal.x - p.x, goal.z - p.z) < 13 && Math.abs(p.y - elevation(job.map, p.x)) < 3) {
        ping(true)
        state.fuel = Math.min(100, state.fuel + 12)
        if (++e.index === e.route.length) {
          resetPolice()
          cancelPower()
          state.yaw = state.climb = state.steer = 0
          player.root.rotation.set(0, 0, 0)
          state.speed = T.MathUtils.clamp(state.speed, 18, 49)
          descend(p, state.speed)
          view!.tunnel.visible = true
          e.route.length = 0
          e.index = 0
        }
      }
    } else {
      if (step < scanners.length) {
        const hit = scan(lastX, lastZ, p.x, p.z, scanners[step], job.lanes[step])
        if (hit !== undefined) {
          view!.pads[step++].visible = false
          if (hit) {
            scans++
            state.fuel = Math.min(100, state.fuel + 18)
          }
          ping(hit)
        }
      }
      lastX = p.x
      lastZ = p.z
      if (p.z <= -254) return finish(Math.abs(p.x) <= 5 ? '' : 'Missed garage')
    }
    return false
  }
  function paint() {
    if (!active()) return
    const bar = el('stageInfo'),
      p = player.root.position
    const clock = Math.ceil(job.limit - e.time) + 's'
    if (heistDrive.loan < 0) {
      const distance = p.distanceTo(e.route[0])
      const ready = distance <= 42
      bar.textContent =
        'CONVOY · ' +
        Math.ceil(distance) +
        ' m\n' +
        (ready
          ? 'TAP TAKE / B NOW'
          : 'Close to 42 m • ' + Math.ceil((107 - travel) / (10 + id * 1.5)) + 's')
      el('charge').textContent = ready ? 'TAKE' : 'PULSE'
      el('pulse').classList.toggle('armed', ready)
    } else if (heistDrive.below) {
      bar.textContent =
        job.den +
        ' · ' +
        clock +
        '\n' +
        (step < 3
          ? (job.lanes[step] < 0 ? 'LEFT' : 'RIGHT') +
            ' · ' +
            Math.ceil(p.z - scanners[step]) +
            ' m · ' +
            scans +
            ' scans'
          : 'CENTRE • ' + Math.ceil(p.z + 254) + ' m')
    } else {
      bar.textContent =
        cars[job.car].name +
        ' · ' +
        clock +
        '\n' +
        (e.index === 5 ? 'Tunnel entrance' : 'Gate ' + (e.index + 1) + '/6') +
        ' · ' +
        Math.ceil(p.distanceTo(e.route[e.index])) +
        ' m'
    }
  }
  return { open, hub, active, tick, paint, grab, quit: () => finish('Retired') }
}
