import * as T from 'three'
import { rescues, phase, pickup, danger, waveFront, payout } from './rescue-rules'
import { rescueView } from './rescue-view'
import { expedition as e, routeFor, worlds } from './league'
import { elevation } from './grades'
import { player } from './scene'
import { state, keys, hazardImpact, windPull } from './drive'
import { garage, earn } from './garage'
import { wreck } from './overboard'
import { el } from './events'
export function evacuation(
  launch: (map: number, stage: number, hard: boolean, roam: boolean) => void,

  back: () => void,
  ping: (high: boolean) => void,
) {
  const hub = el('rescueHub') as HTMLDialogElement
  let session: T.Vector3[] | undefined, view: ReturnType<typeof rescueView> | undefined

  let id = 0,
    job = rescues[0],
    report = '',
    cool = 0
  let boardedUntil = 0
  const center = new T.Vector3()
  const active = () => !!session && session === e.route && e.stage === job.map * 2
  function open() {
    hub.innerHTML = `<header><div><small>EVACUATION / ${garage.rescueTimes.filter(Boolean).length} OF 4</small><h2>Natural Disasters</h2></div><button id="exitRescue">${report ? 'Free drive' : 'Back'}</button></header>
 ${report ? '<strong role="status">' + report + '</strong>' : ''}
 <p>Follow the gates. Slow below 50 km/h at gates 3 and 6 to pick up evacuees. Reach shelter at gate 8.</p>
 <div class="contracts">${rescues.map((j, i) => `<button data-rescue="${i}" style="--ink:${j.ink}"><small>${worlds[j.map].name} / ${j.limit}s</small><b>${j.name}</b><span>${j.tip}</span><em>${garage.rescueTimes[i] ? garage.rescueTimes[i].toFixed(1) + 's · ' : ''}+${payout(i, !garage.rescueTimes[i])} CR</em></button>`).join('')}</div>`
    hub.querySelectorAll<HTMLButtonElement>('[data-rescue]').forEach((b, i) => (b.onclick = () => go(i)))
    el('exitRescue').onclick = close
    hub.showModal()
  }
  function close() {
    hub.close()
    if (report) {
      report = ''
      launch(job.map, -1, false, false)
    } else back()
  }
  hub.oncancel = (ev) => {
    ev.preventDefault()
    close()
  }
  function go(i: number) {
    hub.close()
    report = ''
    job = rescues[(id = i)]
    launch(job.map, job.map * 2, false, false)
    session = e.route
    session.length = 0
    for (let k = 1; k <= 8; k++)
      session.push(job.map ? routeFor(job.map)[16 * k].clone() : new T.Vector3(2.55, 0, 1360 - 180 * k))
    boardedUntil = 0
    cool = 0
    view ??= rescueView()
    tick(0)
  }
  function clear() {
    session = undefined
    if (view) view.root.visible = false
  }
  function finish(reason: string) {
    if (reason) report = reason + ' · Rescue failed'
    else {
      const best = garage.rescueTimes[id],
        pay = payout(id, !best)
      garage.rescueTimes[id] = Math.min(best || Infinity, e.time)
      earn(pay)
      report = 'Both groups safe · ' + e.time.toFixed(1) + 's · +' + pay + ' CR'
    }
    clear()
    e.stage = -1
    e.route = []
    open()
    return true
  }
  function tick(dt: number) {
    if (!active()) {
      if (session) clear()
      return false
    }
    if (wreck.active || state.damage >= 100 || e.busted) return finish('Vehicle lost')
    e.started ||= keys.has('KeyW') || Math.abs(state.speed) > 1
    if (e.started) e.time += dt
    const p = player.root.position
    if (e.time >= job.limit) return finish('Out of time')
    if (!id && p.z >= waveFront(e.time, p.x)) return finish('Caught by the wave')
    let g = e.route[e.index]
    if (
      e.started &&
      Math.hypot(g.x - p.x, g.z - p.z) < (pickup(e.index) ? 10 : 14) &&
      Math.abs(p.y - elevation(job.map, p.x)) < 3 &&
      (!pickup(e.index) || Math.abs(state.speed) * 3.6 < 50)
    ) {
      if (pickup(e.index)) boardedUntil = e.time + 1.3
      ping(true)
      state.fuel = Math.min(100, state.fuel + 15)
      if (++e.index === 8) return finish('')
      g = e.route[e.index]
    }
    center.copy(g)
    if (id) {
      const prev = routeFor(job.map)[16 * (e.index + 1) - 4]
      const yaw = Math.atan2(prev.x - g.x, prev.z - g.z)
      const side = id === 1 ? 8 * Math.sin(e.time * 1.15 + e.index) : e.index % 2 ? 2 : -2
      center.set(prev.x + side * Math.cos(yaw), 0, prev.z - side * Math.sin(yaw))
      center.y = elevation(job.map, center.x)
      const dx = center.x - p.x,
        dz = center.z - p.z,
        d = Math.hypot(dx, dz)
      if (e.started && id === 1 && d < 45) {
        const force = (dt * 18 * (1 - d / 45)) / Math.max(1, d)
        windPull(dx * force, dz * force)
      }
      cool = Math.max(0, cool - dt)
      if (id === 2 && phase(e.time, e.index) >= 1.6 && phase(e.time, e.index) < 1.94)
        state.shake = Math.max(0.09, state.shake)
      if (!cool && e.started && danger(id, phase(e.time, e.index), d)) {
        hazardImpact(0, Math.sign(dx))
        cool = 1.45
        ping(false)
        if (state.damage >= 100) return finish('Vehicle lost')
      }
    }
    view!.update(id, job.map, e.time, e.index, g, center)
    return false
  }
  function paint() {
    if (!active()) return
    const p = player.root.position,
      d = Math.ceil(p.distanceTo(e.route[e.index]))
    const action = pickup(e.index)
      ? d < 65
        ? 'BRAKE < 50'
        : 'PICKUP'
      : e.index === 7
        ? 'SHELTER'
        : 'GATE'
    const warning =
      e.time < boardedUntil
        ? e.index === 3
          ? '1/2 aboard'
          : '2/2 aboard'
        : !id
          ? 'Wave ' + Math.ceil(waveFront(e.time, p.x) - p.z) + ' m'
          : job.name
    el('stageInfo').textContent =
      warning +
      ' · ' +
      Math.ceil(job.limit - e.time) +
      's\n' +
      action +
      ' ' +
      (e.index + 1) +
      '/8 · ' +
      d +
      ' m'
  }
  return { active, open, hub, tick, paint, quit: () => finish('Retired') }
}
