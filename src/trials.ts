import { elevation } from './grades.ts'
import { Vector3 } from 'three'
import { garage, earn } from './garage'
import { routeFor, expedition as e } from './league'
import { discoveries, bounty } from './discoveries'

type Driver = {
  speed: number
  flying: boolean
  folded: boolean
  drift: boolean
  boost: boolean
  damage: number
  fuel: number
  target: number
  climb: number
  shake: number
}
export const surveyed = (id: number) => !!(garage.discoveries & (1 << id))
export const trial = {
  enabled: false,
  sites: [] as { p: Vector3; yaw: number; home: Vector3; active: number }[],
  time: 0,
  hits: 0,
  progress: 0,
  split: 0,
  feedback: '',
  hold: 0,
  wind: 0,
  drag: 0,
  grip: 1,
  charged: false,
}
const t = trial
// The scene, radar and fixed-step car simulation all use these same positions.
export function resetTrial(city = false) {
  const id = e.map
  Object.assign(t, {
    enabled: e.stage < 0 && (!!id || city),
    time: 0,
    hits: 0,
    progress: 0,
    split: 0,
    feedback: '',
    hold: 0,
    wind: 0,
    drag: 0,
    grip: 1,
    charged: false,
  })
  t.sites.length = 0
  function add(p: Vector3, yaw = 0) {
    t.sites.push({ p, home: p.clone(), yaw, active: 0 })
  }
  if (!id) {
    for (const z of [-78, -260]) add(new Vector3(642, 0, z))
    return
  }
  if (id === 2) {
    add(new Vector3())
    return
  }
  const line = routeFor(id)
  const indexes =
    id === 3
      ? [3, 15, 27]
      : id === 5
        ? [7, 21, 35]
        : id === 11
          ? [12, 29]
          : id === 14
            ? [8, 32]
            : id === 12
              ? [14]
              : [13, 125, 245]
  indexes.forEach((k, i) => {
    const p = line[k].clone(),
      dir = line[k + 1].clone().sub(line[k])
    const yaw = Math.atan2(dir.x, dir.z)
    const dx = id === 5 ? (i % 2 ? -5 : 5) : id === 3 ? (i - 1) * 3 : 0
    p.x += Math.cos(yaw) * dx
    p.z -= Math.sin(yaw) * dx
    p.y = elevation(id, p.x)
    if (id === 11 || id === 12) p.y = 42
    add(p, yaw)
  })
}
function tell(text: string, seconds = 1.6) {
  t.feedback = text
  t.hold = seconds
}
function reward(index: number, message: string, done = true) {
  const site = t.sites[index]
  site.active = 4
  t.hits |= 1 << index
  if (done && !surveyed(e.map)) {
    garage.discoveries |= 1 << e.map
    earn(bounty)
    tell(discoveries[e.map][0] + '  +' + bounty + ' CR', 3)
  } else tell(message)
}
export function tuneCrystal(p: Vector3) {
  if (!t.enabled || e.map !== 7 || e.stage >= 0) return
  const k = t.sites.findIndex((site) => site.p.distanceToSquared(p) < 35 ** 2)
  if (k >= 0) {
    reward(k, 'Quartz charged')
    e.dash = 2
  }
}
export function trialStep(dt: number, p: Vector3, s: Driver) {
  t.wind = t.drag = 0
  t.grip = 1
  if (!t.enabled || e.stage >= 0) return
  t.time += dt
  t.hold = Math.max(0, t.hold - dt)
  t.charged = t.time % 6 < 2.5
  if (t.split > 0 && (t.split -= dt) <= 0) {
    t.hits = 0
    tell('Split expired · retry first beam')
  }
  const id = e.map,
    speed = Math.abs(s.speed),
    ground = !s.flying && p.y - elevation(id, p.x) < 1
  for (let i = 0; i < t.sites.length; i++) {
    const site = t.sites[i],
      q = site.p
    site.active = Math.max(0, site.active - dt)
    if (id === 1) q.x = site.home.x + Math.sin(t.time * 0.86 + i) * 7
    if (id === 12) {
      const path = routeFor(id),
        at = (9 + t.time * 2.9) % 360
      q.copy(path[Math.floor(at)]).lerp(path[Math.floor(at) + 1], at % 1)
      q.y = 42 + 3 * Math.sin(t.time)
      const b = path[Math.floor(at) + 1]
      site.yaw = Math.atan2(b.x - q.x, b.z - q.z)
    }
    const dx = p.x - q.x,
      dz = p.z - q.z,
      r2 = dx * dx + dz * dz
    if (r2 > (id === 2 ? 172 : 51) ** 2 || s.damage >= 100) continue
    const inside = r2 < 15 ** 2,
      ready = !site.active,
      fresh = !(t.hits & (1 << i))
    switch (id) {
      case 0:
        if (fresh && ground && inside && speed >= 130 / 3.6)
          reward(i, t.hits ? 'Camera 2 / 2' : 'Camera 1 / 2', !!t.hits)
        break
      case 1:
        if (r2 < 20 ** 2 && ground && speed > 4) {
          t.wind = (dz > 0 ? 1 : -1) * 14 * (1 - r2 / 400)
          if (ready && speed >= 25 && r2 < 9 ** 2) reward(i, 'Vortex cleared')
        }
        break
      case 2:
        if (!ground) break
        t.grip = 0.47
        if (s.drift && speed > 5 && t.progress < 2) {
          t.progress += dt
          if (t.progress >= 2) reward(i, 'Ice drift')
        }
        break
      case 3:
      case 5:
        if (ground && fresh && r2 < (id === 5 ? 4.7 : 6) ** 2) {
          s.fuel = Math.min(100, s.fuel + 24)
          const n = 1 + t.sites.filter((_, j) => t.hits & (1 << j)).length
          reward(i, (id === 3 ? 'Lantern ' : 'Swarm ') + n + ' / 3', n === 3)
        }
        break
      case 4:
        if (ground && r2 < 20 ** 2) {
          t.grip = 0.61
          t.drag = 0.32
          if (ready && !s.boost && speed >= 55 / 3.6 && speed <= 100 / 3.6) reward(i, 'Ford cleared')
        }
        break
      case 6:
        if (ready && inside && s.flying && !s.folded && s.target > 0 && p.y < 60) {
          s.target = Math.max(s.target, p.y + 46)
          s.climb = 32
          reward(i, 'Thermal lift')
        }
        break
      case 8:
        if (ready && inside && ground && t.charged) {
          s.fuel = 100
          e.dash = 1.6
          reward(i, 'Arc charge')
        }
        break
      case 9:
        if (ready && inside && s.folded && p.y > 5 && p.y < 18 && s.climb < -3)
          reward(i, 'Moon drop · reopen wings')
        break
      case 10:
        if (ready && ground && inside && s.boost) {
          reward(i, 'Ignition')
          site.active = 10
          s.shake = Math.max(0.09, s.shake)
        }
        break
      case 11:
        if (fresh && s.flying && q.distanceToSquared(p) < 13 ** 2) {
          e.dash = 1.5
          reward(i, t.hits ? 'Portal 2 / 2' : 'Portal 1 / 2', !!t.hits)
        }
        break
      case 12:
        if (s.flying && !s.folded && p.y >= 30 && p.y <= 54 && r2 < 39 ** 2) {
          s.fuel = Math.min(100, s.fuel + dt * 24)
          if (t.progress < 2 && (t.progress += dt) >= 2) reward(i, 'Shoal current')
        }
        break
      case 13:
        if (ready && ground && speed >= 80 / 3.6 && r2 < 8 ** 2) {
          s.flying = true
          s.target = 42
          s.climb = 39
          reward(i, 'Spring launch')
        }
        break
      case 14:
        if (!ground || !inside) break
        if (!i && !(t.hits & 1)) {
          t.split = 4
          t.hits = 1
          t.hold = 0
        }
        if (i && t.split > 0) {
          reward(i, 'Laser split · ' + (4 - t.split).toFixed(2) + ' s')
          t.split = 0
          t.hits = 0
          e.dash = 1.8
        }
    }
  }
}
export function trialHint(p: Vector3) {
  if (!t.enabled || e.stage >= 0) return ''
  if (t.hold) return t.feedback
  if (!e.map && (Math.abs(p.x - 642) > 80 || p.z > 130 || p.z < -355 || p.y > 5)) return ''
  if (t.split > 0) return 'Next laser · ' + t.split.toFixed(1) + ' s'
  if (surveyed(e.map)) return ''
  const progress = e.map === 2 || e.map === 12
  const phase = e.map === 8 ? (t.charged ? ' · LIVE' : ' · ' + Math.ceil(6 - (t.time % 6)) + ' s') : ''
  return discoveries[e.map][2] + (progress ? ' · ' + t.progress.toFixed(1) + '/2 s' : phase)
}
