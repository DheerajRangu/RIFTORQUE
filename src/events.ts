import { mobile } from './mobile'
import { activeRun, vault } from './vault'
import { heat, resetPolice } from './pursuit'
import { climate } from './climate'
import { at, span, nearest } from './geography'
import { earn } from './garage'
import * as T from 'three'
import { scene, player, worldTime } from './scene'
import { car, basic } from './car'
import { setGoal } from './city-gps'

import {
  steering,
  startLab,
  leaveLab,
  track,
  reset,
  state,
  flight,
  brakingDistance,
  keys,
} from './drive'

export const el = (id: string) => document.getElementById(id)!
import { challenges, faster, progress } from './career'
import { labX, labZ, panes } from './impact-lab'
export const modes = challenges.map((c) => c.name)
export const report = {
  pending: false,
  delay: 0,
  won: false,
  score: 0,
  reward: 0,
  best: false,
  headline: '',
  unlock: false,
}
const skybreak = [
  [2.55, -245, 0],
  [2.55, -481, 42],
  [2.55, -782, 66],
  [2.55, -1080, 42],
  [2.55, -1380, 42],
]
const delivery = [
  { s: 306, h: 0 },
  { s: 658, h: 128 },
  { s: 901, h: 95 },
  { s: 1180, h: 95 },
  { s: 1490, h: 128 },
  { s: span - 80, h: 0 },
]
const course = [360, 550, 735, 910, 1080, 1270, 1470, span - 550, span - 340, span - 66].filter(
  (s, i, r) => !i || s > r[i - 1] + 35,
)
const route = [
  [2.55, -320],
  [480, -320],
  [480, 0],
  [2.55, 0],
  [2.55, 57],
]
const skyRoute = [
  [2.55, -140, 42],
  [2.55, -350, 42],
  [2.55, -570, 66],
  [2.55, -780, 66],
  [2.55, -1000, 42],
  [2.55, -1220, 42],
]
const gate = new T.Group()
for (const [radius, width, color] of [
  [10, 0.39, '#031723'],
  [9.7, 0.24, '#25faff'],
  [10.4, 0.11, '#fc61dc'],
] as const) {
  gate.add(new T.Mesh(new T.TorusGeometry(radius, width, 10, 72), basic(color)))
}
gate.visible = false
scene.add(gate)
const saveKey = 'neon.city.medals'
export const records: number[] = modes.map(() => 0)
try {
  const data = JSON.parse(localStorage.getItem(saveKey) || '[]')
  for (let i = 0; i < modes.length; i++)
    if (Number.isFinite(data[i]) && data[i] > 0) records[i] = data[i]
} catch {}
function win(message: string, score: number) {
  const i = event.mode,
    first = !records[i],
    better = first || (faster(i) ? score > records[i] : score < records[i])
  if (better) {
    records[i] = score
    try {
      localStorage.setItem(saveKey, JSON.stringify(records))
    } catch {}
  }
  const unlock = first && progress(records).wins === modes.length
  const reward = (better ? 600 : 350) + (unlock ? 1500 : 0)
  earn(reward)
  end(message)
  Object.assign(report, { won: true, score, reward, best: better, unlock })
}
const trap = [2.55, -743]
export const event = { active: false, mode: 7, gate: 0, time: 0, police: 0, ai: 0, departure: 0 }
const rival = car('#793aff').root
export const opponent = () => rival
const start = new T.Vector3()
const marker = new T.Group()
for (const s of [-1, 1]) {
  const beacon = new T.Mesh(new T.BoxGeometry(0.28, 8, 0.28), basic('#ff7622'))
  beacon.position.set(s * 9, 4, 0)
  marker.add(beacon)
  const chevron = new T.Mesh(new T.BoxGeometry(2, 0.44, 0.32), basic('#ffba4b'))
  chevron.position.set(s * 0.83, 5.5, 0)
  chevron.rotation.z = 0.52 * s
  marker.add(chevron)
}
scene.add(rival, marker)
let remaining = 0
export function notify(message: string, duration = 2) {
  if (message && activeRun()) {
    vault.notice = message
    vault.show = duration
    return
  }
  el('notice').textContent = message
  remaining = duration
}
const taxiRank = [14, 57] as const,
  skyRailEntrance = [-337, -338] as const,
  zone = 16
const stopZone = new T.Group()
const boundary = basic('#59fff3')
for (const side of [-1, 1]) {
  const line = new T.Mesh(new T.BoxGeometry(0.18, 0.048, zone * 2), boundary)
  line.position.set(9.7 * side, 0.052, 0)
  const edge = new T.Mesh(new T.BoxGeometry(19.4, 0.048, 0.28), boundary)
  edge.position.set(0, 0.052, zone * side)
  stopZone.add(line, edge)
}
scene.add(stopZone)
let dwell = 0,
  approaching = false
export function goal() {
  if (event.mode === 7) return [labX, panes[track.broken] ?? labZ]
  if (event.mode === 8) return skybreak[event.gate]
  if (event.mode === 6) return event.gate === 0 ? taxiRank : skyRailEntrance
  if (event.mode === 5) {
    const stop = delivery[event.gate]
    const p = at(stop.s, 2.1)
    return [p.x, p.z, stop.h]
  }
  if (event.mode === 4) {
    const p = at(course[event.gate])
    return [p.x, p.z]
  }
  return event.mode === 3 ? skyRoute[event.gate] : event.mode === 1 ? trap : route[event.gate]
}
export function end(message = '') {
  const wasLastExpress = event.mode === 6
  const finished = event.active && !!message && message !== 'Event canceled'
  Object.assign(report, {
    pending: finished,
    delay: state.impact ? 1.4 : 0.55,
    won: false,
    score: 0,
    reward: 0,
    best: false,
    headline: message,
    unlock: false,
  })
  if (track.active && !finished) leaveLab()
  gate.visible = false
  gate.rotation.y = 0
  gate.scale.setScalar(1)
  el('mission').classList.remove('warning')
  stopZone.visible = false
  state.stopAssist = false
  state.pickupDistance = Infinity
  dwell = 0
  approaching = false
  event.departure = 0
  state.guide = 0
  steering.reserveLane = steering.circuit = steering.baySprint = false
  heat.free = !finished
  event.active = false
  if (wasLastExpress) setGoal(null)
  if (heat.mission) resetPolice()
  rival.visible = marker.visible = false
  if (message) notify(message, 4)
  panel()
}
export function panel() {
  el('type').textContent = challenges[event.mode].type.toUpperCase()
  el('name').textContent = modes[event.mode]
  el('desc').innerHTML = mobile
    ? 'Tap to start'
    : '<kbd>ENTER</kbd> &nbsp; Start event'
}
export function toggle() {
  if (event.active) {
    end('Event canceled')
    return
  }
  report.pending = false
  if (event.mode === 7) startLab()
  else reset(event.mode === 4 || event.mode === 5)
  heat.free = false
  steering.reserveLane = [1, 6, 8].includes(event.mode)
  steering.circuit = event.mode === 0
  steering.baySprint = event.mode === 4
  stopZone.visible = event.mode === 6
  if (event.mode === 6) {
    const phase = ((worldTime.value % 20) + 20) % 20
    let delay = (11 - phase + 20) % 20
    while (delay < 42) delay += 20
    event.departure = worldTime.value + delay
    stopZone.position.set(taxiRank[0], 0, taxiRank[1])
    stopZone.rotation.y = 0
    setGoal({ x: taxiRank[0], z: taxiRank[1], name: 'Kasumi Taxi Rank' })
  }
  Object.assign(event, { active: true, gate: 0, time: 0, ai: 0, police: 0 })
  rival.visible = event.mode === 0
  if (event.mode === 2) heat.mission = 1
  marker.visible = event.mode < 2 || (event.mode >= 4 && event.mode !== 7)
  if (event.mode === 5) state.guide = 1
  if (event.mode === 3) {
    flight()
    gate.visible = true
    gate.position.set(2.55, 42, -140)
  }
  rival.position.set(7.5, 0, 57)

  notify(
    [
      'GO  /  Beat the violet coupe',
      'Pass the gate at 240 km/h',
      'Stay clear for 45 s   /   Turn to evade',
      'Fly through six gates  /  60 s',
      'Beat the tide  /  95 seconds',
      'Pick up the parcel on the bridge',
      'Pick up the passenger  /  reach SkyRail before the express leaves',
      'Shatter 3 gates   /   Hit the tower at 190+ km/h',
      'Launch at 150+ km/h   /   50 seconds',
    ][event.mode],
    2.5,
  )
}
function move(o: T.Group, x: number, z: number, speed: number, dt: number) {
  const p = o.position
  start.set(x, 0, z).sub(p)
  o.rotation.y = Math.atan2(-start.x, -start.z)
  p.addScaledVector(start.normalize(), Math.min(speed * dt, Math.hypot(x - p.x, z - p.z)))
  return Math.hypot(x - p.x, z - p.z) < 0.8
}
export function update(dt: number) {
  if ((remaining -= dt) < 0) el('notice').textContent = ''
  const e = event
  if (!e.active) return
  e.time += dt
  const { x, z } = player.root.position
  if (e.mode === 7) {
    if (track.hit) {
      if (track.broken === 3 && track.kmh >= 190)
        win('Tower hit   /   ' + track.kmh + ' km/h', track.kmh)
      else end(track.broken < 3 ? 'Missed a glass gate' : 'Impact too slow   /   ' + track.kmh + ' km/h')
      return
    }
    el('type').textContent = 'GLASS   ' + track.broken + ' / 3'
    el('desc').textContent =
      Math.max(0, Math.round(z - labZ)) + ' m · 190+ km/h · ' + Math.ceil(24 - e.time) + 's'
    if (e.time >= 24 || Math.abs(x - labX) > 12 || z > 75 || z < labZ - 5 || state.damage >= 100)
      end('Test run ended')
    return
  }
  if (state.damage >= 100) {
    end('Wrecked  /  Repair to continue')
    return
  }
  if (e.mode === 8) {
    const [a, b, h] = skybreak[e.gate],
      last = e.gate === skybreak.length - 1
    const dy = h - player.root.position.y
    const remaining = Math.hypot(a - x, z - b, dy)
    const kmh = Math.round(state.speed * 3.6)
    const required = last ? 210 : h ? 0 : 150
    marker.visible = !h
    marker.position.set(a, 0, b)
    marker.rotation.y = 0
    gate.visible = !!h
    gate.position.set(a, h, b)
    gate.scale.setScalar(1.25)
    gate.rotation.z += dt * 0.45
    el('type').textContent = 'SKYBREAK   ' + (e.gate + 1) + ' / 5'
    const command = !h
      ? 'Launch 150+'
      : last
        ? 'Finish 210+'
        : Math.abs(dy) < 4
          ? 'Hold ' + h + ' m'
          : dy > 0
            ? 'Climb to ' + h + ' m'
            : 'Drop to ' + h + ' m'
    el('desc').textContent =
      command + ' · ' + Math.round(remaining) + ' m · ' + Math.ceil(50 - e.time) + 's'
    if (e.time >= 50 || z < b - 14) {
      end(e.time >= 50 ? 'Time expired' : 'Missed ring')
      return
    }
    if (remaining < 12) {
      if (kmh < required) {
        end('Too slow   /   ' + kmh + ' km/h')
        return
      }
      if (last) {
        win('Skybreak   /   ' + e.time.toFixed(2) + ' s', e.time)
        return
      }
      e.gate++
      state.fuel = 100
      if (!h) {
        flight()
        notify('Auto launch   /   Aim for 42 m')
      } else
        notify(
          e.gate === 2 ? 'Climb to 66 m' : e.gate === 3 ? 'Drop to 42 m' : 'Boost through the finish',
        )
    }
    return
  }
  if (e.mode === 6) {
    if (worldTime.value >= e.departure) {
      end('Last express departed  /  Retry')
      return
    }
    const [targetX, targetZ] = goal()
    const remaining = Math.hypot(targetX - x, targetZ - z)
    marker.position.set(targetX, 0, targetZ)
    marker.rotation.y = 0
    stopZone.position.set(targetX, 0, targetZ)
    const inside = remaining <= (e.gate === 0 ? 8.4 : 10.5)
    state.stopAssist = inside
    const speed = Math.abs(state.speed)
    const stopping = brakingDistance(speed) + speed * 0.14
    approaching = !inside && remaining < stopping + (e.gate === 0 ? 19 : 24) && keys.has('KeyS')
    state.pickupDistance = approaching ? remaining : Infinity
    const action = inside
      ? 'Hold brake'
      : approaching && speed > 2
        ? 'Keep braking'
        : remaining < stopping + 5
          ? 'Brake now'
          : 'Go'
    if (inside && speed < 1.2) dwell += dt
    else dwell = 0
    boundary.color.set(inside && speed < 1.2 ? '#b5ff4f' : '#59fff3')
    const untilDeparture = Math.ceil(e.departure - worldTime.value)
    el('desc').textContent =
      (e.gate === 0 ? 'PICK UP' : 'SKYRAIL') + ' · ' + action + ' · ' + Math.round(remaining) + ' m · EXPRESS ' + untilDeparture + 's'
    el('type').textContent = e.gate === 0 ? 'LAST EXPRESS  ·  PICKUP' : 'LAST EXPRESS  ·  TRANSFER'
    el('mission').classList.toggle('warning', action === 'Brake now' || action === 'Keep braking')
    if (dwell > 0.56) {
      dwell = 0
      state.stopAssist = false
      state.pickupDistance = Infinity
      approaching = false
      state.fuel = 100
      if (e.gate === 0) {
        e.gate = 1
        stopZone.position.set(skyRailEntrance[0], 0, skyRailEntrance[1])
        setGoal({ x: skyRailEntrance[0], z: skyRailEntrance[1], name: 'SkyRail Central' })
        notify('Passenger aboard  /  SkyRail before departure', 2.2)
      } else win('Transfer complete  /  ' + e.time.toFixed(1) + ' s', e.time)
    }
    return
  }
  if (e.mode === 5) {
    const [a, b, h] = goal(),
      path = nearest(x, z)
    const dest = nearest(a, b)
    const dist = Math.hypot(a - x, b - z, player.root.position.y - h)
    if (e.time >= 105) {
      end('Delivery expired')
      return
    }
    marker.visible = h === 0
    marker.position.set(a, 0, b)
    marker.rotation.y = dest.angle
    gate.visible = h > 0
    gate.position.set(a, h, b)
    gate.rotation.y = dest.angle
    gate.scale.setScalar(1.72)
    if (h > 0)
      el('altTarget').textContent =
        (h > player.root.position.y + 6 ? '↑ ' : h < player.root.position.y - 6 ? '↓ ' : '◆ ') + h + ' M'
    const command = h === 0 ? (e.gate === 0 ? 'Pickup' : 'Deliver') : 'Aim ' + h + ' m'
    el('desc').textContent = command + ' · ' + Math.round(dist) + ' m · ' + Math.ceil(105 - e.time) + 's'
    if (h && path.s > dest.s + 26) {
      end('Missed air gate  /  Retry')
      return
    }
    if (dist < (h ? 17 : 12) && (!h ? !state.flying : state.flying)) {
      e.gate++
      state.fuel = 100
      if (e.gate === delivery.length) {
        win('Delivered  /  ' + e.time.toFixed(1) + ' s', e.time)
        return
      }
      if (e.gate === 1) {
        flight()
        notify('Wings out  /  Hold 128 m', 2)
      } else if (e.gate === 5) {
        state.manual = false
        state.target = 0
        el('altTarget').textContent = 'LAND'
        notify('Auto landing  /  Deliver on road', 2)
      } else notify('Next gate  /  ' + delivery[e.gate].h + ' m', 1.4)
    }
    return
  }
  if (e.mode === 4) {
    const [a, b] = goal()
    const path = nearest(x, z),
      dist = Math.hypot(a - x, b - z)
    const dest = nearest(a, b)
    marker.position.set(a, 0, b)
    marker.rotation.y = dest.angle
    el('desc').textContent =
      e.gate +
      1 +
      ' / ' +
      course.length +
      ' · ' +
      Math.round(dist) +
      ' m · ' +
      Math.ceil(95 - e.time) +
      's'
    if (e.time >= 95) {
      end('Time expired')
      return
    }
    if (dist < 13 && Math.abs(path.s - course[e.gate]) < 17) {
      state.fuel = Math.min(100, state.fuel + 23)
      if (++e.gate === course.length) win('Beacon Run  /  ' + e.time.toFixed(1) + ' s', e.time)
      else notify('Checkpoint   ' + e.gate + ' / ' + course.length, 0.87)
    }
    return
  }
  if (e.mode === 3) {
    const [a, b, h] = skyRoute[e.gate]
    const dy = h - player.root.position.y
    const distance = Math.hypot(a - x, b - z, dy)
    gate.position.set(a, h, b)
    gate.rotation.z += dt * 0.3
    el('desc').textContent =
      e.gate + 1 + '/6 · ' + Math.round(distance) + ' m · ' + Math.ceil(60 - e.time) + 's'
    el('altTarget').textContent = (dy > 3 ? '↑ ' : dy < -3 ? '↓ ' : '◆ ') + h + ' M'
    if (e.time >= 60) {
      end('Time expired')
      return
    }
    if (distance < 10.1) {
      e.gate++
      state.fuel = 100
      if (e.gate === skyRoute.length) win('Relay clear  /  ' + e.time.toFixed(2) + ' s', e.time)
      else notify('Gate ' + e.gate + '  /  Nitro full', 0.8)
    }
    return
  }
  if (e.mode === 2) {
    heat.mission = 1 + Math.min(2, Math.floor(e.time / 15))
    e.police = heat.capture
    el('desc').textContent =
      Math.ceil(45 - e.time) +
      's  /  ' +
      (e.police > 0
        ? 'Break free'
        : heat.seen
          ? Math.round(heat.closest) + ' m · ' + heat.active + ' units'
          : 'Searching')
    if (e.police > 1.6) end('Busted')
    else if (e.time >= 45) win('Escaped', 45)
    return
  }
  const [gx, gz] = goal(),
    distance = Math.hypot(x - gx, z - gz)
  marker.position.set(gx, 0, gz)
  marker.rotation.y = e.gate === 1 || e.gate === 3 ? Math.PI / 2 : 0
  if (e.mode === 1) {
    el('desc').textContent = Math.round(distance) + ' m  /  Target 240 km/h'
    if (distance < 11) {
      const kmh = state.speed * 3.6
      if (kmh >= 240) win('Cleared  /  ' + Math.round(kmh) + ' km/h', kmh)
      else end('Missed  /  ' + Math.round(kmh) + ' km/h')
    }
    return
  }
  const [ax, az] = route[e.ai]
  if (move(rival, ax, az, Math.min(24, 4 + e.time * 7), dt) && ++e.ai === route.length) {
    end('Rival wins  /  ' + e.time.toFixed(1) + ' s')
    return
  }
  const braking =
    distance < brakingDistance(Math.max(0, state.speed)) + 12 && state.speed > 15 && e.gate < 4
  el('mission').classList.toggle('warning', braking)
  const turns = ['Turn right', 'Turn right', 'Turn right', 'Turn left', 'Finish']
  el('desc').textContent =
    (braking ? 'Brake · ' : '') +
    turns[e.gate] +
    ' in ' +
    Math.round(distance) +
    ' m  /  ' +
    e.time.toFixed(1) +
    ' s'
  if (distance < 13 && ++e.gate === route.length) win('Victory  /  ' + e.time.toFixed(2) + ' s', e.time)
}
end()
