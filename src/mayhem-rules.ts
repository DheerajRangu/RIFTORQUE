import { clearParadise, paradise as mode } from './paradise-rules.ts'

export const mayhemLive = () => mode.active && mode.mayhem
export const parts = ['Engine', 'Tyres', 'Suspension']
export function upgradeCost(level: number) {
  return level >= 3 ? 0 : 600 * (level + 1)
}
export function purchase(wallet: { credits: number; truckParts: number[] }, i: number) {
  const cost = upgradeCost(wallet.truckParts[i])
  if (!Number.isInteger(i) || i < 0 || i >= parts.length || !cost || wallet.credits < cost) return false
  wallet.credits -= cost
  wallet.truckParts[i]++
  return true
}
export const width = 76,
  length = 136
export const ramps = [
  { x: 0, z: 36, dir: 1 },
  { x: -40, z: -42, dir: -1 },
  { x: 40, z: 4, dir: 1 },
]
export const cars: { x: number; z: number; age: number }[] = []
export const walls: { x: number; z: number; age: number }[] = []
export const cops = [-1, 1].map((side) => ({
  side,
  x: side * 54,
  z: -105,
  yaw: Math.PI,
  down: 0,
  on: false,
  ram: false,
}))
function initial() {
  return {
    x: 0,
    z: 116,
    y: 0,
    yaw: 0,
    v: 0,
    vy: 0,
    steer: 0,
    pitch: 0,
    roll: 0,
    flip: 0,
    air: false,
    boost: false,
    nitro: 100,
    damage: 0,
    crushed: 0,
    flips: 0,
    broken: 0,
    rammed: 0,
    score: 0,
    shock: 0,
    bounce: 0,
    notice: '',
    hold: 0,
    streak: 0,
    chain: 0,
    map: 0,
    engine: 0,
    tyres: 0,
    springs: 0,
    angle: 0,
    inv: 0,
  }
}
export const truck = initial()
export function beginMayhem(map: number, kit: number[]) {
  clearParadise(true)
  mode.mayhem = true
  mode.left = 45
  Object.assign(truck, initial(), { map, engine: kit[0], tyres: kit[1], springs: kit[2] })
  cars.length = walls.length = 0
  for (const lane of [-1, 0, 1]) {
    const x = lane * (map ? 48 : 40)
    ramps[lane + 1].x = x
    ramps[lane + 1].dir = lane === 0 ? 1 : map ? lane : -lane
    ramps[lane + 1].z = lane === 0 ? 36 : lane * (map ? 26 : 12)
    for (const z of [96, 90, 84, 78, 72, -72, -78, -84, -90, -96]) cars.push({ x, z, age: -1 })
    for (const z of [-114, 111]) if (lane || z < 0) walls.push({ x, z, age: -1 })
  }
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) cars.push({ x: s * 21, z: i * 6 + (map ? 42 * s : 0), age: -1 })
    for (const z of [-60, 60]) walls.push({ x: s * 21, z, age: -1 })
  }
  for (const c of cops)
    Object.assign(c, { on: false, x: c.side * 54, z: -105, yaw: Math.PI, down: 0, ram: false })
}
const t = truck
function award(label: string, n: number) {
  t.streak = t.chain > 0 ? Math.min(5, t.streak + 1) : 1
  t.chain = 2.3
  const pay = n + 25 * (t.streak - 1)
  t.score += pay
  t.notice = label + ' +' + pay
  t.hold = 1.1
}
export function flip() {
  if (mayhemLive() && t.air && !t.flip && t.vy > 1) {
    t.flip = 0.001
    return true
  }
  return false
}
function impact(damage: number) {
  if (t.inv <= 0) {
    t.damage = Math.min(100, t.damage + damage)
    t.inv = 0.65
  }
  t.shock = 1
}
export function mayhemStep(dt: number, keys: Set<string>) {
  if (!mayhemLive() || !mode.left || t.damage >= 100) return
  const gas = keys.has('KeyW'),
    brake = keys.has('KeyS'),
    drift = keys.has('Space')
  if (!mode.started && !gas && !brake) return
  mode.started = true
  mode.left = Math.max(0, mode.left - dt)
  t.shock = Math.max(0, t.shock - 4 * dt)
  t.hold -= dt
  t.inv -= dt
  t.chain -= dt
  t.bounce *= Math.exp(-dt * (7 + t.springs))
  t.steer += (+keys.has('KeyA') - +keys.has('KeyD') - t.steer) * (1 - Math.exp(-dt * 9))
  t.boost = !t.air && gas && !brake && keys.has('ShiftLeft') && t.nitro > 1
  t.nitro = Math.min(100, t.nitro + (t.boost ? -32 : 4) * dt)
  const oldZ = t.z,
    oldX = t.x
  if (!t.air) {
    const drive = brake ? (t.v > 0 ? -31 : -12) : gas ? 16 + 2 * t.engine + (t.boost ? 21 : 0) : 0
    t.v += dt * (drive - t.v * (drift ? 1.18 : gas ? 0.445 : 0.76))
    t.v = Math.min(51, Math.max(-14, t.v))
    t.yaw +=
      dt *
      t.steer *
      Math.sign(t.v) *
      Math.min(1, Math.abs(t.v) / 6) *
      (1.45 + t.tyres * 0.17 + (drift ? 0.8 : 0))
  }
  const speed = Math.abs(t.v)
  t.angle += (t.v * dt) / 1.12
  t.x -= Math.sin(t.yaw) * t.v * dt
  t.z -= Math.cos(t.yaw) * t.v * dt
  if (t.air) {
    t.vy -= 17 * dt
    t.y += t.vy * dt
    if (t.flip) t.flip = Math.min(1, t.flip + dt * (0.91 + 0.035 * t.springs))
    t.pitch = 0.02 * t.vy + 2 * Math.PI * t.flip
    if (t.y <= 0) {
      t.air = false
      t.y = t.pitch = t.vy = 0
      t.shock = 0.7
      t.bounce = -0.38
      if (t.flip >= 1) {
        award('Backflip', 1500)
        t.flips++
      } else if (t.flip) {
        impact(28 - 4 * t.springs)
        t.v *= 0.35
        t.notice = 'Bad landing'
        t.hold = 1
      } else award('Big air', 350)
      t.flip = 0
    }
  } else {
    t.y = 0
    t.pitch = 0
    for (const r of ramps) {
      const dist = (t.z - r.z) * r.dir
      if (Math.abs(t.x - r.x) > 6 || dist > 14 || dist < -1) continue
      if (
        ((oldZ - r.z) * r.dir <= 0 && dist > 0) ||
        (dist > 0 && dist < 10 && Math.abs(oldX - r.x) > 6)
      ) {
        t.x = oldX
        t.z = oldZ
        t.v *= -0.32
        impact(5)
        continue
      }
      if (dist <= 0 && (oldZ - r.z) * r.dir > 0 && speed > 11) {
        t.air = true
        t.vy = 13 + speed * 0.075 + t.springs * 0.55
        t.y = 4
        t.pitch = 0.28
      } else if (dist >= 0) {
        t.y = 4 * (1 - dist / 14)
        t.pitch = 0.28 * r.dir * Math.cos(t.yaw)
      }
    }
  }
  t.roll = t.air ? 0 : -t.steer * Math.min(0.13, speed * 0.006)
  for (const c of cars) {
    if (c.age >= 0) {
      c.age += dt
      continue
    }
    if (t.y > 1.2 || Math.abs(t.z - c.z) > 2.6 || Math.abs(t.x - c.x) > 3.8 || speed < 6) continue
    c.age = 0
    t.crushed++
    t.bounce = 0.29
    t.shock = 0.5
    t.v *= 0.94 + t.tyres * 0.012
    award('Crushed', 400)
  }
  for (const w of walls) {
    if (w.age >= 0) {
      w.age += dt
      continue
    }
    if (Math.abs(w.x - t.x) > 7 || Math.abs(w.z - t.z) > 2.6 || t.y > 5) continue
    if (speed < 9) {
      t.z = w.z + Math.sign(oldZ - w.z || 1) * 2.7
      t.v *= -0.4
      continue
    }
    w.age = 0
    t.broken++
    t.shock = 0.88
    t.v *= 0.71
    award('Grandstand', 850)
  }
  for (const c of cops) {
    c.down = Math.max(0, c.down - dt)
    if (mode.left > (c.side === 1 ? 39 : 29) || c.down) continue
    if (!c.on) {
      c.x = c.side * 56
      c.z = t.z > 0 ? Math.max(-110, t.z - 95) : Math.min(110, t.z + 95)
      c.yaw = Math.atan2(c.x - t.x, c.z - t.z)
      c.on = true
      c.ram = false
    }
    const dx = t.x - c.x,
      dz = t.z - c.z,
      d = Math.hypot(dx, dz)
    const a = Math.atan2(-dx + Math.sin(t.yaw) * t.v * 0.33, -dz + Math.cos(t.yaw) * t.v * 0.33)
    c.yaw += Math.max(-2.1 * dt, Math.min(2.1 * dt, Math.atan2(Math.sin(a - c.yaw), Math.cos(a - c.yaw))))
    const pursuitSpeed = Math.min(22, 6 + d * 0.6)
    c.x = Math.max(-width, Math.min(width, c.x - Math.sin(c.yaw) * pursuitSpeed * dt))
    c.z = Math.max(-length, Math.min(length, c.z - Math.cos(c.yaw) * pursuitSpeed * dt))
    if (d < 4.4 && t.y < 2) {
      const closing = (dx * Math.sin(t.yaw) + dz * Math.cos(t.yaw)) * t.v
      if (speed > 12 && (t.boost || (speed > 17 && closing > 0))) {
        c.ram = true
        t.rammed++
        award('Police ram', 950)
        t.shock = 0.9
      } else {
        impact(14 - 2 * t.springs)
        t.v *= 0.55
        t.notice = 'Police hit'
        t.hold = 1
      }
      c.down = 5
      c.on = false
    }
  }
  if (Math.abs(t.x) > width || Math.abs(t.z) > length) {
    t.x = Math.max(-width, Math.min(width, t.x))
    t.z = Math.max(-length, Math.min(length, t.z))
    if (speed > 13) impact(9)
    t.v *= -0.43
    if (speed < 3 && gas) t.yaw += t.steer * dt * 1.5
  }
}
export const won = () => t.crushed >= 8 && t.score >= 5000 && t.damage < 100
export const prize = () => (won() ? 2000 + Math.floor(t.score * 0.4) : 0)
