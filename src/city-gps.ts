import { cedarLine, mountainLine, districts, inHills, pad } from './metro-map.ts'
import { highway, destinations, at } from './geography.ts'
import { boroughs } from './boroughs.ts'
export type Point = { x: number; z: number }
export type Stop = Point & { name: string; air?: boolean }
export const cityStops: Stop[][] = [
  districts.map((d, i) => (i === 6 ? { ...d, ...pad, air: true } : d)),
  destinations.map(({ name, s, spawn }) => ({ name, ...(spawn ?? (s < 0 ? { x: 0, z: 57 } : at(s))) })),
  boroughs.map((b) => ({ ...b.gate, name: b.name })),
]
const points: Point[] = [],
  adj: number[][] = [],
  lookup = new Map<string, number>()
function index({ x, z }: Point) {
  const key = Math.round(x) + ',' + Math.round(z)
  let i = lookup.get(key)
  if (i === undefined) {
    i = points.length
    lookup.set(key, i)
    points.push({ x, z })
    adj.push([])
  }
  return i
}
function line(path: Point[]) {
  let last = -1
  for (const p of path) {
    const i = index(p)
    if (last !== -1 && last !== i) {
      adj[i].push(last)
      adj[last].push(i)
    }
    last = i
  }
}
// Route against the actual street network. The old northwestern grid has
// been replaced by the ridge. The alley is a shortcut between two avenues.
for (let x = -1920; x <= 640; x += 160)
  for (let z = -1920; z <= 1920; z += 160) {
    if (x < 640 && !inHills(x + 80, z)) line(Array.from({ length: 5 }, (_, i) => ({ x: x + i * 40, z })))
    if (z < 1920 && !inHills(x, z + 80))
      line(Array.from({ length: 5 }, (_, i) => ({ x, z: z + i * 40 })))
  }
line(mountainLine)
line(cedarLine)
line([{ x: 640, z: 640 }, ...highway, { x: 640, z: -640 }])
line([
  { x: -240, z: 800 },
  { x: -240, z: 840 },
  { x: -240, z: 880 },
  { x: -240, z: 920 },
  { x: -240, z: 960 },
])
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
function closest(p: Point) {
  let score = Infinity,
    k = 0
  for (let i = 0; i < points.length; i++) {
    const q = points[i],
      d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2
    if (d < score) {
      score = d
      k = i
    }
  }
  return k
}
// Build a distance field only when the destination changes. Rerouting
// only needs the nearest sample and a walk down the existing field.
export function pathTo(dest: Stop) {
  const end = closest(dest),
    next = new Int32Array(points.length).fill(-1)
  const cost = new Float64Array(points.length).fill(Infinity)
  const queue = [end]
  cost[end] = 0
  for (let j = 0; j < queue.length; j++) {
    const n = queue[j]
    for (const m of adj[n]) {
      const d = cost[n] + distance(points[m], points[n])
      if (d + 0.001 >= cost[m]) continue
      cost[m] = d
      next[m] = n
      queue.push(m)
    }
  }
  return (source: Point) => {
    const route: Point[] = []
    let i = closest(source)
    while (i >= 0) {
      route.push(points[i])
      if (i === end) break
      i = next[i]
    }
    if (i < 0) throw Error('Disconnected street')
    route.push(dest)
    // Avoid steering a car back to the centre of the segment it just left.
    if (route.length > 1 && distance(source, route[1]) < distance(route[0], route[1])) route.shift()
    return route
  }
}
export const gps = {
  goal: null as Stop | null,
  route: [] as Point[],
  remaining: 0,
  air: false,
  turn: '',
  refresh: 0,
}
let directions: ReturnType<typeof pathTo> | undefined
// Traverse each avenue in order and double back on the next one.
const itinerary = [11, 13, 12, 3, 5, 2, 8, 4, 7, 14, 9, 10, 6, 1]
let stops: number[] = []
export function startCruise(stamps: number) {
  stops = itinerary.filter((id) => !(stamps & (1 << (id - 1))))
  if (!stops.length) stops = itinerary.slice()
  target(cityStops[2][stops[0] - 1])
}
export function passStop(id: number) {
  if (!stops.length) return
  stops = stops.filter((stop) => stop !== id)
  if (!stops.length) {
    setGoal(null)
    return true
  }
  const next = cityStops[2][stops[0] - 1]
  if (gps.goal !== next) target(next)
  return false
}
export function setGoal(stop: Stop | null) {
  stops = []
  target(stop)
}
function target(stop: Stop | null) {
  gps.goal = stop
  gps.route = []
  gps.refresh = 0
  gps.remaining = 0
  directions = stop && !stop.air ? pathTo(stop) : undefined
}
export function guideCar(p: Point, yaw: number, flying: boolean, dt: number, autoArrive = true) {
  const goal = gps.goal
  if (!goal) return
  if (autoArrive && !stops.length && distance(p, goal) < (goal.air ? 16 : 14)) {
    setGoal(null)
    return goal.name
  }
  gps.refresh -= dt
  const air =
    flying || !!goal.air || (p.x > 800 && Math.abs(p.z + 72) < 100 && Math.abs(p.x - pad.x) < 26)
  if (gps.refresh > 0 && gps.air === air) return
  gps.refresh = 0.22
  gps.air = air
  gps.route = air ? [goal] : directions!(p)
  let meters = 0,
    prev = p,
    aim: Point | undefined
  for (const q of gps.route) {
    meters += distance(q, prev)
    prev = q
    if (!aim && meters >= 36) aim = q
  }
  gps.remaining = Math.round(meters)
  aim ??= goal
  const bearing = Math.atan2(p.x - aim.x, p.z - aim.z) - yaw
  gps.turn =
    air && !flying
      ? 'Fly'
      : stops.length && meters < 12
        ? 'Cross strips'
        : Math.cos(bearing) < -0.66
          ? 'Turn around'
          : Math.abs(Math.sin(bearing)) < 0.45
            ? 'Straight'
            : Math.sin(bearing) > 0
              ? 'Left'
              : 'Right'
}
