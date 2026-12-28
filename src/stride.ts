// Phase is distance in cycles, rather than an animation clock. A planted
// foot travels backwards in model space as fast as its owner moves forward.
export function stride(seed: number) {
  return { x: NaN, z: NaN, phase: seed % 1, yaw: 0, weight: 0, length: 1.32, stance: 0.53 }
}
type Stride = ReturnType<typeof stride>
export function advance(
  g: Stride,
  dt: number,
  x: number,
  z: number,
  height: number,
  target: number,
  run: boolean,
  hit: boolean,
) {
  const dx = x - g.x,
    dz = z - g.z,
    d = Math.hypot(dx, dz)
  g.x = x
  g.z = z
  if (!(d < 2) || hit) {
    g.yaw = target
    g.weight = 0
    return
  }
  if (dt <= 0) return
  const speed = d / dt
  const heading = speed > 0.18 ? Math.atan2(dx, dz) : target
  const delta = heading - g.yaw
  g.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-14 * dt))
  g.weight += (Math.min(1, speed / 0.65) - g.weight) * (1 - Math.exp(-19 * dt))
  const blend = 1 - Math.exp(-10 * dt)
  g.length += ((run ? 2.02 : 1.32) - g.length) * blend
  g.stance += ((run ? 0.37 : 0.53) - g.stance) * blend
  g.phase = (g.phase + d / (g.length * height)) % 1
}
export function foot(g: Stride, side: number) {
  const phase = (g.phase + (side < 0 ? 0.5 : 0)) % 1
  if (phase < g.stance) return (g.stance * 0.5 - phase) * g.length * g.weight
  const u = (phase - g.stance) / (1 - g.stance)
  // Match backward contact velocity on both ends of the recovery arc.
  return (u * u * (3 - 2 * u) - u * (1 - g.stance) - g.stance * 0.5) * g.length * g.weight
}
export function swing(g: Stride, side: number) {
  const phase = (g.phase + (side < 0 ? 0.5 : 0)) % 1
  return Math.max(0, (phase - g.stance) / (1 - g.stance))
}

// Poles alternate with tree grates every 14 m. Ease into the inside lane
// before reaching the obstruction, including on negative blocks.
// Keep the pavement between the curb and the two stairwell walls open.
// The smooth return blends into the tree clearance at z=24.
export function passStation(z: number, offset: number) {
  const u = Math.max(0, Math.min(1, (5.2 - Math.abs(z - 18.3)) / 2.55))
  const outside = Math.min(12.38,12.04 + .23 * (offset - 13))
  return offset + (outside - offset) * u * u * (3 - 2 * u)
}

export function passFurniture(street: number, offset: number, garden = false) {
  const along = Math.abs(street - Math.round(street / 14) * 14)
  // Beds run up to four metres either side of the cherry tree grates.
  const tree = garden && Math.abs(Math.round(street / 14)) % 2 === 0
  const t = Math.min(1, Math.max(0, tree ? (6.85 - along) / 3.05 : (5.2 - along) / 3.9))
  // Compress the three streams without steering everyone onto one line.
  const inside = 13.37 + .61 * (offset - 12.05)
  return offset + (inside - offset) * t * t * (3 - 2 * t)
}
