import * as T from 'three'
export const shore = 652
export const beacon = { x: 1217, z: -38 }
// The same centreline drives road geometry, traffic, radar and guardrails.
const route = new T.CatmullRomCurve3(
  [
    [652, 640],
    [707, 640],
    [757, 618],
    [777, 568],
    [780, 474],
    [790, 368],
    [833, 255],
    [911, 157],
    [1010, 93],
    [1089, 84],
    [1140, 115],
    [1230, 154],
    [1312, 134],
    [1374, 73],
    [1394, 6],
    [1351, -60],
    [1366, -126],
    [1312, -196],
    [1228, -192],
    [1163, -153],
    [1100, -184],
    [1051, -239],
    [1010, -351],
    [930, -476],
    [864, -574],
    [797, -622],
    [733, -640],
    [652, -640],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
)
route.arcLengthDivisions = 2400
export const span = route.getLength(),
  count = Math.ceil(span / 4),
  unit = span / count
export const highway = Array.from({ length: count + 1 }, (_, i) => {
  const t = i / count,
    p = route.getPointAt(t),
    v = route.getTangentAt(t)
  return { x: p.x, z: p.z, dx: -v.z, dz: v.x, angle: Math.atan2(-v.x, -v.z) }
})
export function at(s: number, lateral = 0, height = 0) {
  const n = T.MathUtils.clamp(s / unit, 0, count - 0.0001),
    i = Math.floor(n),
    a = highway[i],
    b = highway[i + 1],
    k = n - i
  return new T.Vector3(
    a.x + (b.x - a.x) * k + lateral * a.dx,
    height,
    a.z + (b.z - a.z) * k + lateral * a.dz,
  )
}
export function nearest(x: number, z: number) {
  let best = Infinity,
    index = 0
  for (let i = 0; i <= count; i++) {
    const a = highway[i],
      d = (a.x - x) ** 2 + (a.z - z) ** 2
    if (d < best) {
      best = d
      index = i
    }
  }
  const p = highway[index]
  return {
    dist: Math.sqrt(best),
    s: index * unit,
    offset: (x - p.x) * p.dx + (z - p.z) * p.dz,
    angle: p.angle,
  }
}
export const portStart = { x: 642.55, z: 72 }
export const destinations: { name: string; s: number; spawn?: { x: number; z: number } }[] = [
  { name: 'Bay Bridge', s: 247 },
  { name: 'Beacon Point', s: 1140 },
  { name: 'North Causeway', s: span - 385 },
  { name: 'Kasumi Centre', s: -1 },
  { name: 'Foundry Works', s: -1, spawn: { x: -957.45, z: 217 } },
  { name: 'Hikari Heights', s: -1, spawn: { x: 2.55, z: -903 } },
  { name: 'Akari Market', s: -1, spawn: { x: -317.45, z: 1017 } },
  { name: 'Shiosai Beach', s: -1, spawn: { x: 482.55, z: 217 } },
  { name: 'Tideway Quay', s: -1, spawn: portStart },
]
export function islandHeight(x: number, z: number) {
  const r = Math.hypot((x - beacon.x) / 246, (z - beacon.z) / 249)
  const hill = 62 * Math.exp(-((x - beacon.x) ** 2 + (z - beacon.z) ** 2) / 5500)
  const rough = 3.3 * Math.sin(x * 0.088) * Math.cos(z * 0.055) + 2.2 * Math.sin(0.19 * z + 0.097 * x)
  return Math.max(-24, Math.min(0, 14 - r * 30) + hill - 1.8 + rough * Math.min(1, r * 4))
}
