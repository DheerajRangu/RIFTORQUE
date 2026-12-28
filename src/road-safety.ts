// Published once per crowd frame and read by every fixed physics substep.
// Ignore waiting queues on the pavement. A walker still crossing after the
// light changes has priority over newly released traffic.
export class StreetOccupancy {
  count = 0
  private points = new Float32Array(144 * 2)
  add(x: number, z: number) {
    if (this.count >= this.points.length) return
    this.points[this.count++] = x
    this.points[this.count++] = z
  }
  clear() {
    this.count = 0
  }
  clearance(horizontal: boolean, dir: number, front: number, lane: number) {
    let gap = Infinity
    for (let i = 0; i < this.count; i += 2) {
      const x = this.points[i],
        z = this.points[i + 1]
      if (Math.abs((horizontal ? z : x) - lane) > 1.93) continue
      const d = ((horizontal ? x : z) - front) * dir
      if (d > -0.3 && d < 60) gap = Math.min(gap, Math.max(0, d - 2.45))
    }
    return gap
  }
}

// Hold behind the zebra if the tail of a stationary queue would leave
// any part of this vehicle stranded inside the junction.
export function boxGap(line: number, room: number, halfLength: number) {
  return line >= 0 && room < line + 30 + 2 * halfLength ? Math.min(room, line) : room
}

export function approach(
  speed: number,
  gap: number,
  cruise: number,
  rain: number,
  dt: number,
  heavy: boolean,
) {
  const braking = (heavy ? 3.4 : 4.6) * (1 - 0.28 * rain)
  const reaction = 0.36 + 0.29 * rain + (heavy ? 0.26 : 0)
  // Solve gap = reaction * v + v² / (2b). A hard limit remains for
  // unexpected obstacles, e.g. a player cutting across the bus lane.
  const reserve = braking * reaction
  const safe = Math.sqrt(reserve * reserve + 2 * braking * gap) - reserve
  const target = Math.min(cruise, safe)
  const acceleration = (heavy ? 1.85 : 3.35) * (1 - 0.28 * rain)
  return Math.min(
    gap / dt,
    speed + acceleration * dt,
    Math.max(speed - dt * (heavy ? 7.3 : 9.4), target),
  )
}

export function collisionMotion(
  yaw: number,
  speed: number,
  dx: number,
  dz: number,
  severity: number,
  halfLength: number,
) {
  const distance = Math.hypot(dx, dz)
  const nx = distance > 0.001 ? dx / distance : -Math.sin(yaw)
  const nz = distance > 0.001 ? dz / distance : -Math.cos(yaw)
  const inertia = Math.min(2.5, Math.max(1, halfLength / 2.4))
  const kick = Math.min(29, severity * 0.58) / inertia
  const eccentricity = Math.cos(yaw) * nx - Math.sin(yaw) * nz
  return {
    x: -Math.sin(yaw) * speed * 0.76 + nx * kick,
    z: -Math.cos(yaw) * speed * 0.76 + nz * kick,
    lift: Math.min(6.6, kick * 0.19),
    spin: (eccentricity * kick * 0.29) / inertia,
    roll: -eccentricity * Math.min(0.82, kick * 0.037),
  }
}
