import { themeFor } from './realms.ts'

// Each neighbourhood takes four building lots around an existing junction.
// The through roads, and the adjacent north/south exits, remain at street level.
const plots = [
  [1, -1600, -480],
  [2, 320, -1600],
  [3, 320, -480],
  [4, -800, -480],
  [5, 320, -1120],
  [6, -1600, 160],
  [7, -800, 480],
  [8, -800, -1440],
  [9, -1600, 1440],
  [10, -1600, 800],
  [11, 320, 1600],
  [12, 320, 480],
  [13, 320, 1120],
  [14, -800, 1120],
]
export const boroughs = plots.map(([id, x, z]) => {
  const theme = themeFor(id)
  const name = theme?.name ?? (id === 1 ? 'Ember Basin' : 'Aurora Pass')
  const ink = theme?.ink ?? (id === 1 ? '#ffae60' : '#99edff')
  const y = id === 12 ? 32 : id === 11 ? 42 : 0
  return { id, x, z, name, ink, gate: { x, y, z: z + 80 }, spawn: { x: x + 2.55, z: z + 151 } }
})
export type Borough = (typeof boroughs)[number]
const byPlot = new Map<number, Borough>()
for (const b of boroughs)
  for (const dx of [-80, 80]) for (const dz of [-80, 80]) byPlot.set((b.x + dx) * 10000 + b.z + dz, b)
export function boroughAt(x: number, z: number) {
  return byPlot.get((Math.floor(x / 160) * 160 + 80) * 10000 + Math.floor(z / 160) * 160 + 80)
}
export function nearGate(x: number, z: number) {
  let best = 340 ** 2,
    site: Borough | undefined
  for (const b of boroughs) {
    const d = (x - b.x) ** 2 + (z - b.gate.z) ** 2
    if (d < best) {
      site = b
      best = d
    }
  }
  return site
}
export const stampMask = (1 << plots.length) - 1
export const stampCount = (mask: number) => boroughs.filter((b) => mask & (1 << (b.id - 1))).length
export const crossing = { cooldown: 0, id: 0, age: 0 }
// The road gate remains usable beneath the elevated Halo and Reef displays.
export function crossGate(x: number, y: number, z: number, speed: number, dt: number) {
  crossing.cooldown = Math.max(0, crossing.cooldown - dt)
  crossing.age += dt
  const b = boroughAt(x, z)
  if (!b || Math.abs(speed) < 2 || Math.abs(x - b.x) > 10.8 || Math.abs(z - b.gate.z) > 5) return
  if (y > 3 && (!b.gate.y || Math.abs(y - b.gate.y) > 11)) return
  if (crossing.cooldown && crossing.id === b.id) return
  crossing.cooldown = 20
  crossing.age = 0
  crossing.id = b.id
  return b
}
