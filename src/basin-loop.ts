import type { Vector3 } from 'three'
import { freightRoad, rimRoad, riverX, districtName } from './basin-map'
import { routeFor } from './league'

type Point = Pick<Vector3, 'x' | 'z'>
function closest(road: Vector3[], target: Point) {
  let best = Infinity,
    index = 0
  for (let i = 0; i < road.length; i++) {
    const q = road[i]
    const d = (target.x - q.x) ** 2 + (target.z - q.z) ** 2
    if (d < best) {
      best = d
      index = i
    }
  }
  return index
}

// Reference the same road samples as the pavement and police. Leave the
// race gates on the inner highway and the mill shortcut open to detours.
const highway = routeFor(1)
const west = closest(highway, freightRoad[0])
const north = closest(highway, rimRoad[rimRoad.length - 1])
const south = closest(rimRoad, freightRoad[freightRoad.length - 1])
const entry = 16
export const circuit = [
  ...freightRoad.slice(entry),
  ...rimRoad.slice(south + 1),
  ...highway.slice(north + 1, west),
  ...freightRoad.slice(0, entry),
]
const [a, b] = circuit
export const basinEntry = {
  x: a.x,
  z: a.z,
  yaw: Math.atan2(a.x - b.x, a.z - b.z),
  // Give the driver a clear view of the village before the wall arrives.
  loop: true,
  time: 0,
  weather: 8,
}
const metres = [0]
for (let i = 0; i < circuit.length; i++)
  metres.push(metres[i] + circuit[i].distanceTo(circuit[(i + 1) % circuit.length]))
export const lengthM = metres[circuit.length]
export const sights = [
  { x: -60, z: 365, detail: 'Follow the freight train through the settlement.' },
  { x: riverX(410), z: 410, detail: 'Cross the south bridge and turn under the tracks.' },
  { x: 487, z: 75, detail: 'Climb the gravel bends. Pulse clears rockslides.' },
].map(({ x, z, detail }) => {
  const index = closest(circuit, { x, z }),
    point = circuit[index]
  return { point, index, name: districtName(point.x, point.z), detail }
})
export const guide = {
  active: false,
  visible: true,
  index: 0,
  offset: 0,
  next: 0,
  remaining: 0,
  visited: new Set<number>(),
  celebration: 0,
}
export function resetGuide(active: boolean) {
  guide.active = active
  guide.visible = true
  guide.visited.clear()
  guide.celebration = 0
  if (active) locate(basinEntry, 0)
}
// Reacquire anywhere, even after a flight or a tow. No checkpoint locks.
export function locate(p: Point, dt: number) {
  if (!guide.active) return
  guide.index = closest(circuit, p)
  const q = circuit[guide.index]
  guide.offset = Math.hypot(q.x - p.x, q.z - p.z)
  guide.celebration = Math.max(0, guide.celebration - dt)
  guide.remaining = Infinity
  for (let i = 0; i < sights.length; i++) {
    const { point, index } = sights[i]
    const near = Math.hypot(p.x - point.x, p.z - point.z) < 26
    if (near && !guide.visited.has(i)) {
      guide.visited.add(i)
      if (guide.visited.size === sights.length) guide.celebration = 5
    }
    const distance = (metres[index] - metres[guide.index] + lengthM) % lengthM
    if (!near && distance < guide.remaining) {
      guide.remaining = distance
      guide.next = i
    }
  }
}
