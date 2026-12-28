import { bayAt } from './night-strip'
import * as T from 'three'
import { venues, walkable, trading, visitCount } from './local-life'
import { districts, metroName, onPad } from './metro-map'
import { buildVenue } from './venues'
import { garage, earn } from './garage'
import './visit.css'

const node = (id: string) => document.getElementById(id)!
const controls = node('visit'),
  label = node('enterVenue'),
  stick = node('walkStick'),
  action = node('service')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export function visiting(
  renderer: T.WebGLRenderer,
  keys: Set<string>,
  callbacks: {
    switchMode: (active: boolean) => void
    hour: () => number
    time: (hour: number) => void
    service: (index: number) => void
    ride: (index: number, u: number) => void
    arrive: () => void
    launch: () => void
    sail: (dt: number, input: number) => { done: boolean; text: string }
    dock: () => void
    lantern: () => void
    sky: () => void
    trail: () => void
    freight: () => void
    clubs: () => void
  },
) {
  const drift=node('launchLantern')
  drift.onclick=()=>{if(room&&at===7){close();callbacks.lantern()}}
  const sky=node('launchSky')
  sky.onclick=()=>{if(room&&at===6){close();callbacks.sky()}}
  const trail=node('launchTrail')
  trail.onclick=()=>{if(room&&at===5){close();callbacks.trail()}}
  const freight = node('launchFreight')
  freight.onclick=()=>{if(room&&at===4){close();callbacks.freight()}}
  const join = node('joinClubs')
  let parked = false
  join.onclick=()=>{ if(room&&at===1){close();callbacks.clubs()} }
  const boat = node('launchBoat')
  let sailing = false,
    finished = false
  boat.onclick = () => {
    if (at !== 2 || !room || (sailing && !finished)) return
    clear()
    sailing = true
    finished = false
    callbacks.launch()
    controls.classList.add('riding', 'sailing')
    node('venueName').textContent = 'Marina slalom'
    action.hidden = boat.hidden = true
    node('helmLeft').hidden = node('helmRight').hidden = false
  }
  let at = -1,
    room: ReturnType<typeof buildVenue> | undefined
  let x = 0,
    z = 0,
    yaw = 0,
    pitch = 0,
    age = 0,
    opening = 0,
    stride = 0,
    ride = -1,
    down = false
  let hint = '',
    timer = 0
  let dx = 0,
    dy = 0,
    finger = -1,
    look = -1,
    px = 0,
    py = 0
  function clear() {
    finger = look = -1
    dx = dy = 0
    keys.clear()
    stick.firstElementChild!.setAttribute('style', '')
  }
  function nearby(pos: T.Vector3, allowed: boolean) {
    at = allowed ? metroName(pos.x, pos.z) : -1
    if (at === 6 && !onPad(pos.x, pos.z)) at = -1
    if (at < 0) {
      label.hidden = true
      return
    }
    parked=at===1&&!!bayAt(pos.x,pos.z)
    const title = parked?'Street races ›':'Visit · ' + venues[at].name
    if (label.textContent !== title) label.textContent = title
    label.hidden = false
  }
  function start() {
    if (at < 0 || room || label.hidden) return
    if(parked)return callbacks.clubs()
    drift.hidden=at!==7
    drift.textContent='Lantern Run · '+(garage.lanternBest[0]?garage.lanternBest[0]+' pts':'220 CR')
    sky.hidden=at!==6
    sky.textContent='Skyport Sprint · '+(garage.sprintTime?garage.sprintTime.toFixed(2)+' s':'300 CR')
    trail.hidden=at!==5
    freight.hidden=at!==4
    join.hidden=at!==1
    clear()
    x = yaw = pitch = age = opening = stride = timer = 0
    z = 5.31
    ride = -1
    boat.hidden = at !== 2
    boat.textContent =
      'Marina slalom' + (garage.marinaBest ? ' · ' + garage.marinaBest.toFixed(1) + ' s' : '  ›')
    room = buildVenue(at)
    callbacks.switchMode(true)
    node('venueName').textContent = venues[at].name
    label.hidden = true
    controls.hidden = false
    controls.classList.remove('riding')
    node('returnCar').textContent = 'Return to car'
    update(0)
  }
  function close() {
    clear()
    if (sailing) callbacks.dock()
    sailing = finished = false
    boat.hidden = node('helmLeft').hidden = node('helmRight').hidden = true
    controls.classList.remove('sailing', 'riding')
    controls.hidden = true
    room?.dispose()
    room = undefined
    callbacks.switchMode(false)
    at = -1
  }
  function use() {
    if (!room) return
    if (ride >= 0) {
      if (at === 3) {
        close()
        callbacks.arrive()
      } else if (ride >= 1) down = true
      return
    }
    const v = venues[at]
    if (!trading(at, callbacks.hour())) {
      callbacks.time(v.opens + 0.01)
      return
    }
    if (z > -1.32 || Math.abs(x) > 3.1) return
    const first = !(garage.visits & (1 << at))
    if (first) {
      garage.visits |= 1 << at
      earn(garage.visits === 255 ? 370 : 50)
    }
    timer = 3
    const bonus = first ? (garage.visits === 255 ? ' · All eight +370 CR' : ' · +50 CR') : ''
    if (at === 0 || at === 3) {
      ride = 0
      down = false
      clear()
      controls.classList.add('riding')
      hint = (at === 0 ? 'Observation lift' : 'Kasumi express') + bonus
    } else {
      callbacks.service(at)
      hint =
        ([
          '',
          '',
          'Sunset check-in',
          '',
          'Hull repaired',
          'Sunrise check-in',
          'Systems restored',
          '',
        ][at] || 'Boost refilled') + bonus
    }
  }
  label.onclick = start
  action.onclick = use
  node('returnCar').onclick = close
  stick.onpointerdown = (e) => {
    if (finger !== -1) return
    finger = e.pointerId
    stick.setPointerCapture(finger)
    move(e)
  }
  function move(e: PointerEvent) {
    if (finger !== e.pointerId) return
    const r = stick.getBoundingClientRect()
    dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.34)
    dy = (e.clientY - r.top - r.height / 2) / (r.height * 0.34)
    const length = Math.max(1, Math.hypot(dx, dy))
    dx /= length
    dy /= length
    ;(stick.firstElementChild as HTMLElement).style.transform =
      'translate(' + dx * r.width * 0.31 + 'px,' + dy * r.height * 0.31 + 'px)'
  }
  stick.onpointermove = move
  stick.onlostpointercapture = (e) => {
    if (finger !== e.pointerId) return
    dx = dy = 0
    finger = -1
    stick.firstElementChild!.setAttribute('style', '')
  }
  controls.onpointerdown = (e) => {
    if (e.target !== controls || look !== -1) return
    look = e.pointerId
    controls.setPointerCapture(look)
    px = e.clientX
    py = e.clientY
  }
  controls.onpointermove = (e) => {
    if (e.pointerId !== look) return
    yaw -= ((e.clientX - px) * 4.7) / innerWidth
    pitch = T.MathUtils.clamp(pitch - ((e.clientY - py) * 2.3) / innerHeight, -1.06, 1.06)
    px = e.clientX
    py = e.clientY
  }
  controls.onlostpointercapture = (e) => {
    if (e.pointerId === look) look = -1
  }
  function key(code: string) {
    if (code === 'Escape') close()
    else if (sailing) {
      if (finished && code === 'Enter') boat.click()
      else keys.add(code)
    } else if (code === 'KeyE' || code === 'Enter') use()
    else keys.add(code)
  }
  function update(dt: number) {
    if (!room) return
    const v = venues[at]
    timer = Math.max(0, timer - dt)
    age += dt
    const open = trading(at, callbacks.hour())
    const status = node('visitStatus')
    const set = (e: HTMLElement, text: string) => {
      if (e.textContent !== text) e.textContent = text
    }
    if (sailing) {
      const result = callbacks.sail(dt, Number(keys.has('KeyD')) - Number(keys.has('KeyA')))
      finished = result.done
      set(status, result.text)
      set(
        node('venueArea'),
        finished ? 'Royal Marina · Finish' : 'Royal Marina · Clear 4 for credits',
      )
      node('helmLeft').hidden = node('helmRight').hidden = finished
      boat.hidden = !finished
      if (finished) set(boat, 'Race again')
      return
    }
    const badge =
      (garage.visits & (1 << at) ? '✓  ' : '') +
      districts[at].name +
      '   /   ' +
      visitCount(garage.visits) +
      ' of 8'
    set(node('venueArea'), badge)
    if (ride >= 0) {
      const speed = reduced.matches ? 4 : at === 3 ? 0.117 : 0.19
      ride = T.MathUtils.clamp(ride + dt * speed * (down ? -1 : 1), 0, 1)
      callbacks.ride(at, ride)
      set(
        status,
        timer > 0
          ? hint
          : at === 0
            ? 'Observation lift   /   ' + Math.round(2 + ride * 162) + ' m'
            : 'Kasumi   /   ' + Math.ceil(320 * (1 - ride)) + ' m',
      )
      action.hidden = at === 0 && (ride < 1 || down)
      set(action, at === 0 ? 'Lobby' : 'Arrive now')
      if (at === 3 && ride >= 1) {
        close()
        callbacks.arrive()
      } else if (down && ride === 0) {
        ride = -1
        controls.classList.remove('riding')
        timer = 0
      }
      return
    }
    const vx = dx + Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
    const vz = dy + Number(keys.has('KeyS')) - Number(keys.has('KeyW'))
    const factor = (dt * 3.27) / Math.max(1, Math.hypot(vx, vz))
    yaw += dt * 1.6 * (Number(keys.has('KeyQ')) - Number(keys.has('KeyR')))
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw)
    const xx = x + factor * (vx * cos + vz * sin),
      zz = z + factor * (vz * cos - vx * sin)
    opening = T.MathUtils.damp(
      opening,
      open && Math.abs(z - 2.7) < 2.35 && Math.abs(x) < 2.15 ? 1 : 0,
      8,
      dt,
    )
    stride += Math.hypot(xx - x, zz - z)
    if (walkable(xx, z, opening, room.solids)) x = xx
    if (walkable(x, zz, opening, room.solids)) z = zz
    const near = z <= -1.32 && Math.abs(x) <= 3.1
    action.hidden = open && !near
    set(action, open ? v.action : 'Wait until ' + String(v.opens).padStart(2, '0') + ':00')
    set(
      status,
      timer > 0
        ? hint
        : !open
          ? 'Closed · ' + v.opens + ':00 – ' + v.closes + ':00'
          : near
            ? 'At the counter' + (garage.visits & (1 << at) ? '' : '   /   First visit +50 CR')
            : 'Walk to the counter   ·   ' + Math.max(1, Math.round(Math.hypot(x, z + 2.4))) + ' m',
    )
    const eye = room.eye
    eye.aspect = innerWidth / innerHeight
    eye.updateProjectionMatrix()
    eye.position.set(x, 1.58 + (reduced.matches ? 0 : 0.022 * Math.sin(stride * 6)), z)
    eye.rotation.set(pitch, yaw, 0, 'YXZ')
    room.draw(renderer, opening, age)
  }
  return {
    nearby,
    start,
    update,
    key,
    close,
    clear,
    get active() {
      return !!room
    },
  }
}
