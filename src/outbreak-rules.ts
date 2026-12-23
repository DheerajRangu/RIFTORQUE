import { ImpactRig } from './impact-rig.ts'
import { clearParadise, paradise as mode } from './paradise-rules.ts'
export const live = () => mode.active && mode.outbreak
export const kits = [
  { name: 'Warden', gun: 'Twin cannon', ammo: 12, reload: 5, cool: 0.37, hit: 1, radius: 7, armor: 0.68 },
  {
    name: 'Valkyrie',
    gun: 'Arc launcher',
    ammo: 6,
    reload: 3,
    cool: 0.85,
    hit: 2,
    radius: 15,
    armor: 0.93,
  },
]
export const zones = [
  { pickup: 679, home: 506, name: 'Akari' },
  { pickup: 273, home: 102, name: 'Kasumi' },
  { pickup: -136, home: -312, name: 'North Quay' },
]
export const bosses = ['Breaker', 'Howler', 'Colossus']
export const lane = 2.55
export const abandoned = Array.from({ length: 10 }, (_, i) => ({
  x: i % 2 ? 7.5 : -7.5,
  z: 117 - i * 23,
  hit: false,
  hitAt: 0,
  impact: 0,
}))
export function wreckMotion(w: (typeof abandoned)[number]) {
  if (!w.hit) return 0
  const u = Math.min(1, Math.max(0, (run.time - w.hitAt) / 0.62))
  return w.impact * (1 - (1 - u) ** 3)
}
export const horde = Array.from({ length: 84 }, (_, id) => ({
  id,
  x: 0,
  z: 0,
  alive: false,
  rig: new ImpactRig(),
  down: 0,
  vx: 0,
  vz: 0,
  angle: 0,
  speed: 0,
}))
function initial() {
  return {
    kit: 0,
    wave: 0,
    riders: false,
    saved: 0,
    kills: 0,
    fuel: 100,
    ammo: 0,
    delay: 0,
    flash: 0,
    hitX: 0,
    hitZ: 0,
    hitY: 0,
    fall: 0,
    bossHP: 0,
    bossX: lane,
    bossZ: 0,
    slam: 0,
    warning: 0,
    blastX: 0,
    blastZ: 0,
    ram: 0,
    hitLock: 0,
    time: 0,
    loss: '',
    escaped: false,
  }
}
export const run = initial()
export const zone = () => zones[run.wave]
export const goalZ = () => (run.riders ? zone().home : zone().pickup)
export const maxHP = () => 4 + run.wave * 2
function spawn() {
  for (const wreck of abandoned) wreck.hit = false
  run.fall = 0
  run.bossHP = maxHP()
  run.bossZ = zone().pickup + 31
  run.slam = 1.4
  run.warning = run.ram = 0
  for (const m of horde) {
    m.alive = m.id < 48 + 18 * run.wave
    m.x = -7.4 + ((m.id * 37) % 101) * 0.148
    m.z = zone().pickup + ((m.id * 47) % 181) - 76
    m.speed = 2.1 + run.wave * 0.7 + (m.id % 5) * 0.63
    m.down = m.vx = m.vz = 0
    m.angle = 0
  }
}
export function beginOutbreak(kit: number) {
  clearParadise(true)
  mode.outbreak = true
  mode.left = 85
  Object.assign(run, initial(), { kit, ammo: kits[kit].ammo })
  spawn()
}
export function inSight(x: number, z: number) {
  return run.bossHP > 0 && Math.abs(x) < 10 && Math.hypot(x - run.bossX, z - run.bossZ) <= 63
}
// Keep the body in its original slot while it tumbles. Only live slots can score.
export const fallTime = 1.65
function knockDown(m: (typeof horde)[number], x: number, z: number, impulse: number) {
  m.alive = false
  run.kills++
  m.down = fallTime
  m.rig.launch(m.id, impulse)
  const angle =
    Math.hypot(m.x - x, m.z - z) < 0.01 ? Math.PI + Math.sin(m.id) * 0.4 : Math.atan2(m.x - x, m.z - z)
  m.angle = angle + Math.sin(7 * m.id) * 0.17
  m.vx = Math.sin(m.angle) * impulse
  m.vz = Math.cos(m.angle) * impulse
}
export function fire(x: number, z: number) {
  if (
    !live() ||
    !mode.started ||
    run.loss ||
    run.escaped ||
    !run.ammo ||
    run.delay > 0 ||
    Math.abs(x) > 10
  )
    return false
  const kit = kits[run.kit]
  if (inSight(x, z)) {
    run.hitX = run.bossX
    run.hitZ = run.bossZ
    run.hitY = 4.9 + run.wave * 0.72
    run.bossHP = Math.max(0, run.bossHP - kit.hit)
    if (!run.bossHP) {
      run.warning = 0
      run.fall = 1
    }
  } else {
    let target: (typeof horde)[number] | undefined,
      best = 46
    for (const m of horde)
      if (m.alive) {
        const d = Math.hypot(m.x - x, m.z - z)
        if (d < best) {
          target = m
          best = d
        }
      }
    if (!target) return false
    run.hitX = target.x
    run.hitZ = target.z
    run.hitY = 1
  }
  run.ammo--
  run.delay = kit.cool
  run.flash = 0.17
  for (const m of horde)
    if (m.alive && Math.hypot(m.x - run.hitX, m.z - run.hitZ) < kit.radius) {
      knockDown(m, run.hitX, run.hitZ, 10 + (m.id % 5))
    }
  return true
}
export function stepOutbreak(dt: number, x: number, z: number, speed: number, boost: boolean, yaw = 0) {
  if (!live() || !mode.started || run.loss || run.escaped) return 0
  run.time += dt
  run.fall = Math.max(0, run.fall - dt)
  run.delay = Math.max(0, run.delay - dt)
  run.flash = Math.max(0, run.flash - dt)
  run.hitLock = Math.max(0, run.hitLock - dt)
  run.ram = Math.max(0, run.ram - dt)
  const v = Math.abs(speed)
  run.fuel = Math.max(0, run.fuel - dt * (0.38 + v * (boost ? 0.19 : 0.093)))
  if (!run.fuel || mode.left <= 0) {
    run.loss = !run.fuel ? 'Out of fuel' : 'Time up'
    return 0
  }
  let damage = 0
  for (const wreck of abandoned)
    if (!wreck.hit && Math.abs(x - wreck.x) < 1.94 && Math.abs(z - zone().pickup - wreck.z) < 4.1) {
      wreck.hit = true
      wreck.hitAt = run.time
      wreck.impact = Math.min(1, 0.26 + v / 46)
      damage += v > 14 ? 12 : 4
    }
  const range = Math.hypot(x - run.bossX, z - run.bossZ)
  if (run.bossHP) {
    if (range < 51 && Math.abs(x) < 12) {
      run.slam -= dt
      if (run.slam <= 0) {
        run.warning = 1.15
        run.slam = 3.4 - run.wave * 0.35
        run.blastX = x
        run.blastZ = z - Math.max(-12, Math.min(12, speed * 0.7))
      }
    }
    if (run.warning > 0) {
      run.warning = Math.max(0, run.warning - dt)
      if (!run.warning && Math.hypot(run.blastX - x, run.blastZ - z) < 8) damage += 25
    }
    if (range < 5 && !run.ram) {
      run.ram = 1.3
      if (v > 9) {
        run.bossHP = Math.max(0, run.bossHP - (boost ? 4 : 2))
        damage += 16
      } else damage += 25
      if (!run.bossHP) {
        run.warning = 0
        run.fall = 1
      }
    }
  }
  // Resolve a downed actor against the rotated rescue cage even if the car
  // overtakes the actor during the fall. Keep the displacement for later frames.
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const drag = Math.exp(-3 * dt)
  for (const m of horde)
    if (m.down > 0) {
      m.rig.advance(dt)
      const travel = (1 - drag) / 3
      m.down = Math.max(0, m.down - dt)
      m.x = Math.max(-9, Math.min(9, m.x + travel * m.vx))
      m.z += travel * m.vz
      m.vx *= drag
      m.vz *= drag
    } else if (m.alive) {
      const dx = x - m.x,
        dz = z - m.z,
        d = Math.hypot(dx, dz)
      if (d > 94 || Math.abs(x) > 11) continue
      m.angle = Math.atan2(dx, dz)
      if (d > 1.35) {
        m.x += (dx / d) * m.speed * dt
        m.z += (dz / d) * m.speed * dt
      }
      if (d < 2.18) {
        if (v >= 8) {
          knockDown(m, x, z, Math.min(21, v * 0.78))
        }
        if (!run.hitLock) {
          damage += v >= 8 ? 3 : 12
          run.hitLock = 0.52
        }
      }
    }
  for (const m of horde) {
    if (m.down <= 0) continue
    const side = (m.x - x) * cos - (m.z - z) * sin
    const along = (m.x - x) * sin + (m.z - z) * cos
    if (Math.abs(along) > 2.76 || Math.abs(side) > 1.56) continue
    const sign = Math.sign(side) || (m.id % 2 ? 1 : -1)
    const offset = sign * 1.56 - side
    m.x += offset * cos
    m.z -= offset * sin
    const kick = sign * Math.max(0, 5 - sign * (m.vx * cos - m.vz * sin))
    m.vx += kick * cos
    m.vz -= kick * sin
    m.angle = Math.atan2(m.vx, m.vz)
  }
  if (Math.abs(x - lane) < 8 && Math.abs(z - goalZ()) < 3.5 && !run.bossHP) {
    if (!run.riders) run.riders = true
    else {
      run.riders = false
      run.saved += 2
      run.fuel = Math.min(100, run.fuel + 32)
      run.ammo = Math.min(kits[run.kit].ammo, run.ammo + kits[run.kit].reload)
      if (run.saved === 6) run.escaped = true
      else {
        run.wave++
        spawn()
      }
    }
  }
  return damage * kits[run.kit].armor
}
export function reward() {
  return live() && run.escaped && !run.loss && mode.left > 0
    ? 6000 + run.kills * 15 + Math.floor(mode.left) * 45
    : 0
}
