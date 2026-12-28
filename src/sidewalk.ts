// Crowd reactions run once per presented simulation frame. Sweep the car's
// path in its local frame so a fast car can't skip over a walker on a slow phone.
import { MathUtils as M, Vector3 } from 'three'

export function walker() {
  return {
    block: NaN,
    road: NaN,
    along: 0,
    across: 0,
    dodge: 0,
    warning: 0,
    elapsed: Infinity,
    speed: 0,
    yaw: 0,
    vx: 0,
    vz: 0,
    x: 0,
    z: 0,
    fallen: 0,
    hop: 0,
    flinch: 0,
    cooldown: 0,
    impactX: 0,
    impactZ: 0,
    force: 0,
    side: 0,
    landing: 0,
    grounded: false,
    landed: false,
    injury: 0,
    stainTime: 0,
  }
}
type Walker = ReturnType<typeof walker>

export function carPath() {
  return {
    start: new Vector3(),
    end: new Vector3(),
    dx: 0,
    dz: 0,
    sin: 0,
    cos: 1,
    speed: 0,
    enabled: false,
  }
}
type Path = ReturnType<typeof carPath>
export function sweep(path: Path, end: Vector3, yaw: number, dt: number, enabled: boolean) {
  path.enabled = enabled
  path.end.copy(end)
  path.dx = end.x - path.start.x
  path.dz = end.z - path.start.z
  path.sin = Math.sin(yaw)
  path.cos = Math.cos(yaw)
  const distance = Math.hypot(path.dx, path.dz)
  path.speed = enabled && dt > 0 && distance < 110 * dt + 0.1 ? distance / dt : 0
}

// Clip the segment against the half extents of the car plus a person's radius.
export function touches(car: Path, x: number, z: number, height: number) {
  const { start, end, sin, cos } = car
  const rx = x - start.x,
    rz = z - start.z
  let enter = 0,
    exit = 1
  for (let i = 0; i < 3; i++) {
    const offset = i === 0 ? rx * cos - rz * sin : i === 1 ? rx * sin + rz * cos : height * 0.5 - start.y
    const delta =
      i === 0 ? car.dx * cos - car.dz * sin : i === 1 ? car.dx * sin + car.dz * cos : end.y - start.y
    const half = i === 0 ? 1.3 : i === 1 ? 2.61 : height * 0.5
    if (Math.abs(delta) < 0.00001) {
      if (Math.abs(offset) > half) return false
    } else {
      const a = (offset - half) / delta,
        b = (offset + half) / delta
      enter = Math.max(enter, Math.min(a, b))
      exit = Math.min(exit, Math.max(a, b))
      if (enter > exit) return false
    }
  }
  return true
}

// A hit briefly takes a walker off the footpath. Keep world coordinates
// throughout the fall and recovery, even if the camera crosses a block.
export function react(
  w: Walker,
  car: Path,
  dt: number,
  horizontal: boolean,
  street: number,
  walk: number,
  height: number,
) {
  w.landed = false
  w.cooldown = Math.max(0, w.cooldown - dt)
  w.stainTime = Math.max(0, w.stainTime - dt)
  if (!w.stainTime) w.injury = 0
  let strike = 0
  if (!Number.isFinite(w.elapsed)) {
    w.x = horizontal ? street + w.along : walk + w.across
    w.z = horizontal ? walk + w.across : street + w.along
    const x = w.x - car.end.x,
      z = w.z - car.end.z
    const distanceSq = x * x + z * z
    if (car.enabled && car.speed < 2.6 && distanceSq < 36 && car.end.y < height) {
      // Route a walker around a parked car along the available sidewalk.
      const extent = 1.6 + 1.31 * Math.abs(horizontal ? car.cos : car.sin)
      const side = horizontal ? z : x
      const away = Math.sign(side) || 1
      const room = Math.abs(walk + w.across - w.road + away * (extent - Math.abs(side)))
      if (Math.abs(side) < extent && Math.abs(horizontal ? x : z) < 4.4) {
        const direction = room > 15.8 ? -away : away
        w.across += direction * Math.min(dt * 3.25, extent - Math.abs(side))
        w.dodge = direction
        w.warning = 0.01
      } else w.warning = 0
    } else if (car.speed > 0.2 && distanceSq < 24 * 24 && Math.min(car.start.y, car.end.y) < height) {
      const length = Math.hypot(car.dx, car.dz)
      const fx = car.dx / length,
        fz = car.dz / length
      const ahead = x * fx + z * fz,
        cross = x * fz - z * fx
      if (car.speed >= 2.6 && !w.cooldown && touches(car, w.x, w.z, height)) {
        strike = car.speed
        w.speed = strike
        w.elapsed = 0
        w.impactX = w.x
        w.impactZ = w.z
        w.side = M.clamp(cross / 1.3, -1, 1)
        w.force = M.smoothstep(strike, 5.5, 27) * (1 - 0.48 * Math.abs(w.side))
        w.grounded = false
        w.landing = Math.max(0.39, Math.min(3.15, strike * 0.091) / 4.905)
        w.cooldown = strike > 8 ? 4.6 + w.force * 1.6 : 2.5
        const side = (Math.sign(cross) || 1) * Math.min(3.5, 1.2 + strike * 0.08)
        const carry = Math.min(8.6, strike * 0.34)
        w.vx = fx * carry + fz * side
        w.vz = fz * carry - fx * side
        w.yaw = Math.atan2(w.vx, w.vz)
        w.warning = 0
      } else if (ahead > 0 && ahead < Math.min(19, 3 + car.speed * 0.69) && Math.abs(cross) < 2.24) {
        w.warning += dt
        if (w.warning > 0.16 || car.speed < 3) {
          const lateral = horizontal ? fz : -fx
          const direction = Math.sign(cross) || 1
          w.dodge = Math.sign(direction * lateral) || 1
          w.along += direction * lateral * dt * 4.8
          w.across += direction * (horizontal ? -fx : fz) * dt * 2.95
        }
      } else w.warning = 0
    } else w.warning = 0
    if (!w.warning) w.dodge = 0
    if (!strike) return 0
  }
  const t = (w.elapsed += dt)
  const heavy = w.speed > 8
  const duration = heavy ? 2.85 + w.force * 2.3 : 1.04
  if (heavy && !w.grounded && t >= w.landing) {
    w.landed = true
    w.grounded = true
  }
  const progress = M.smoothstep(t, 0, heavy ? 0.39 : 0.18)
  const rise = M.smoothstep(t, heavy ? duration - 1.2 : 0.48, duration)
  // Split the landing frame at contact so different tick rates integrate
  // the same launch and slide, even when a tick straddles both phases.
  const airTime = heavy ? M.clamp(w.landing - t + dt, 0, dt) : 0
  const airDrag = Math.exp(-airTime * 1.65)
  const friction = heavy ? 7.4 : 5
  const floorDrag = Math.exp(-(dt - airTime) * friction)
  const travel = (1 - airDrag) / 1.65 + (airDrag * (1 - floorDrag)) / friction
  const decay = airDrag * floorDrag
  w.x += w.vx * travel
  w.z += w.vz * travel
  w.vx *= decay
  w.vz *= decay
  // Keep the centre of the body outside the shop's solid rear wall.
  const reach = M.clamp((horizontal ? w.z : w.x) - w.road, -15.86, 15.86)
  if (horizontal) w.z = w.road + reach
  else w.x = w.road + reach
  const lift = Math.min(3.15, w.speed * 0.091)
  w.hop = heavy ? Math.max(0, t * (lift - 4.905 * t)) : 0
  if (w.grounded) {
    const bounce = t - w.landing
    w.hop += w.force * Math.max(0, bounce * (1.21 - 4.905 * bounce))
  }
  w.fallen = progress * (1 - rise) * (heavy ? 1 : 0.31)
  w.flinch = Math.min(1, t * 14) * (1 - rise)
  w.across = (horizontal ? w.z : w.x) - walk
  w.along = (horizontal ? w.x : w.z) - street
  if (t >= duration) w.elapsed = Infinity
  return strike
}
