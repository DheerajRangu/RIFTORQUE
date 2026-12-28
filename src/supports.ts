import type { Site } from './demolition'
import type { Vector3 } from 'three'

// Order matches the four floor sections in collapse.ts (+z first).
export const supports = new Map<string, number[]>()
type Buckling = {
  site: Site
  point: Vector3
  normal: Vector3
  start: number
  duration: number
  stage: number
}
export const buckling = new Map<string, Buckling>()
export function loadSupport(s: Site, p: Vector3, energy: number, total: number) {
  const capacity = 2100 + Math.min(s.h, 150) * 8
  if (energy <= 0) return 0
  const loads = supports.get(s.id) ?? [0, 0, 0, 0]
  supports.set(s.id, loads)
  const x = Math.max(-1, Math.min(1, (p.x - s.x) / s.radius))
  const z = Math.max(-1, Math.min(1, (p.z - s.z) / (s.depth ?? s.radius)))
  // Distribute a central hit across columns. Corner hits concentrate the load.
  for (let i = 0; i < 4; i++) {
    const share = (1 + (i % 2 ? x : -x)) * (1 + (i < 2 ? z : -z)) * 0.25
    loads[i] += (energy * share) / capacity
  }
  return Math.max(total / capacity, Math.max(...loads) * 1.38)
}
export function weaken(site: Site, p: Vector3, n: Vector3, ratio: number, clock: number) {
  if (ratio < 0.83 || ratio >= 1 || buckling.has(site.id)) return
  buckling.set(site.id, {
    site,
    point: p.clone(),
    normal: n.clone(),
    start: clock,
    duration: 1.1 + (1 - ratio) * 8,
    stage: 0,
  })
}
export function advanceSupports(
  clock: number,
  crack: (b: Buckling) => void,
  drop: (site: Site, p: Vector3) => void,
) {
  for (const [id, b] of buckling) {
    const progress = (clock - b.start) / b.duration
    if (progress >= 1) {
      buckling.delete(id)
      drop(b.site, b.point)
    } else if (progress >= [0.06, 0.46, 0.78][b.stage]) {
      b.stage++
      crack(b)
    }
  }
}
