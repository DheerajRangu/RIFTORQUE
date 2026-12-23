import * as T from 'three'

// One continuous gorge. The rim, water, route clearance checks and radar
// sample the same cross sections, including the two level road crossings.
export const riverX = (z: number) => 306 + 31 * Math.sin(z * 0.014) + 13 * Math.sin(z * 0.026)
export const rimWidth = (z: number) => 45 + 4 * Math.sin(z * 0.048) + 2 * Math.cos(z * 0.087)
export const bridges = [410, -270]
export const railZ = 333
export const trainX = (seconds: number) => ((seconds * 12 + 190) % 870) - 245
export const stormX = (seconds: number) => ((seconds * 35 + 250) % 2300) - 1150
export const inGorge = (x: number, z: number) =>
  Math.abs(x - riverX(z)) < rimWidth(z) - 1 && !bridges.some((b) => Math.abs(z - b) <= 8.15)
export const railInside = (x: number) => x >= -210 && x <= 517
export const districtName = (x: number, z: number) =>
  x > riverX(z) + 38 && z < 395
    ? 'Rockfall Pass'
    : z > 291 && z < 396 && x < 213
      ? 'Sandstorm'
      : 'Canyon Valley'
function road(points: number[][], samples: number) {
  return new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z))).getSpacedPoints(samples)
}
const east = [
  [0, 410],
  [110, 410],
  [185, 410],
  [245, 410],
  [320, 410],
  [388, 410],
  [441, 401],
  [454, 382],
  [454, 326],
  [433, 289],
  [370, 267],
  [riverX(218) + 66, 218],
  [riverX(188) + 66, 188],
  [riverX(151) + 68, 151],
  [480, 108],
  [491, 68],
  [421, 44],
  [389, 15],
  [riverX(-22) + 68, -22],
  [riverX(-57) + 68, -57],
  [riverX(-85) + 69, -85],
  [380, -117],
  [479, -148],
  [491, -198],
  [450, -213],
  [408, -254],
  [378, -270],
  [333, -270],
  [245, -270],
  [183, -270],
]
export const rimRoad = road(east, 295)
// Pin the pavement to each straight bridge deck after spline interpolation.
for (const p of rimRoad)
  for (const z of bridges) {
    if (Math.abs(p.x - riverX(z)) < 60 && Math.abs(p.z - z) < 4) p.z = z
  }
export const freightRoad = road(
  [
    [-355, 350],
    [-282, 373],
    [-180, 369],
    [-85, 364],
    [0, 372],
    [85, 374],
    [142, 374],
    [184, 382],
    [214, 410],
  ],
  96,
)
export const millRoad = road(
  [
    [103, 374],
    [102, 326],
    [131, 263],
    [185, 209],
    [169, 128],
    [114, 106],
    [52, 138],
    [-2, 130],
  ],
  81,
)
export const sideRoads = [rimRoad, freightRoad, millRoad]
export const riverBank = Array.from({ length: 193 }, (_, i) => {
  const z = i * 8 - 768
  return new T.Vector3(riverX(z), 0, z)
})
export function nearLane(x: number, z: number, range: number) {
  const r2 = range ** 2
  for (const curve of sideRoads)
    for (const p of curve) if ((x - p.x) ** 2 + (z - p.z) ** 2 < r2) return true
  return false
}
export const passSites = [220, 75, -62, -175].map((z) => {
  const k = rimRoad.reduce(
    (best, p, i) => (Math.abs(p.z - z) < Math.abs(rimRoad[best].z - z) ? i : best),
    0,
  )
  const p = rimRoad[k],
    b = rimRoad[k + 1],
    a = Math.atan2(b.x - p.x, b.z - p.z)
  return { k, p, dx: -Math.cos(a), dz: Math.sin(a) }
})
export const trestles = [
  -171, -144, -117, -90, -63, -42, -21, 21, 42, 63, 85, 122, 148, 174, 200, 226, 252, 278, 304, 330, 356,
  382, 408, 434, 475, 496,
]
export const cabins = [
  ...[35, 61, 87, 128, 158].map((x) => ({ x, z: 430, face: -1 })),
  ...[42, 69, 130, 157].map((x) => ({ x, z: 354, face: 1 })),
  ...[-153, -125, -95, -66, -38].map((x) => ({ x, z: 388, face: -1 })),
  ...[-149, -119, -89, -59].map((x) => ({ x, z: 346, face: 1 })),
]
export function reserved(x: number, z: number, r: number) {
  const radius = r * 1.52 + 8
  return (
    Math.abs(x - riverX(z)) < rimWidth(z) + radius ||
    (Math.abs(z - railZ) < radius + 10 && x > -254 - radius && x < 560 + radius) ||
    (x > -194 - radius && x < 205 + radius && z > 300 - radius && z < 458 + radius) ||
    nearLane(x, z, radius + 11)
  )
}
