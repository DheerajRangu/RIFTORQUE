import { Vector3 } from 'three'

// Coordinates in metres relative to the moving knockback frame. Indices 0-2
// are pelvis, neck and skull. Each side adds hip, knee, boot, shoulder, elbow, wrist.
const rest = [new Vector3(0, 0.9, 0), new Vector3(0, 1.32, 0.04), new Vector3(0, 1.56, 0.09)]
const links = [
  [0, 1],
  [1, 2],
  [0, 2],
  [3, 9],
  [6, 12],
  [3, 12],
  [6, 9],
]
for (const k of [-1, 1]) {
  const i = rest.length
  rest.push(
    new Vector3(k * 0.106, 0.9, 0),
    new Vector3(k * 0.13, 0.48, 0.07),
    new Vector3(k * 0.14, 0.065, -0.04),
    new Vector3(k * 0.225, 1.29, 0.04),
    new Vector3(k * 0.29, 1, 0.205),
    new Vector3(k * 0.34, 0.83, 0.51),
  )
  links.push(
    [0, i],
    [1, i],
    [1, i + 3],
    [0, i + 3],
    [i, i + 1],
    [i + 1, i + 2],
    [i + 3, i + 4],
    [i + 4, i + 5],
  )
}
const constraints = links.map(([a, b]) => ({ a, b, length: rest[a].distanceTo(rest[b]) }))
const clearance = [
  0.15, 0.14, 0.12, 0.1, 0.09, 0.067, 0.1, 0.07, 0.055, 0.1, 0.09, 0.067, 0.1, 0.07, 0.055,
]
const step = 1 / 60
export class ImpactRig {
  readonly points = rest.map((v) => v.clone())
  private previous = rest.map((v) => v.clone())
  private elapsed = 0
  private delta = new Vector3()
  launch(id: number, impulse: number) {
    this.elapsed = 0
    const twist = Math.sin(id * 71.87)
    for (let i = 0; i < rest.length; i++) {
      const p = this.points[i].copy(rest[i])
      const v = this.delta.set(
        twist * (p.y - 0.86),
        1.1 + impulse * 0.113 + Math.cos(i * 3.4 + id) * 0.53,
        (p.y - 0.86) * (2.7 + impulse * 0.17) + p.x * twist * 4,
      )
      this.previous[i].copy(p).addScaledVector(v, -step)
    }
  }
  advance(dt: number) {
    this.elapsed += Math.min(0.1, dt)
    while (this.elapsed + 1e-9 >= step) {
      this.elapsed -= step
      for (let i = 0; i < rest.length; i++) {
        const p = this.points[i],
          old = this.previous[i]
        const v = this.delta.subVectors(p, old).multiplyScalar(0.988)
        old.copy(p)
        p.add(v)
        p.y -= 9.81 * step * step
      }
      for (let pass = 0; pass < 5; pass++) {
        for (const { a, b, length } of constraints) {
          const p = this.points[a],
            q = this.points[b]
          const diff = this.delta.subVectors(q, p)
          const factor = 0.5 * (1 - length / Math.max(0.0001, diff.length()))
          p.addScaledVector(diff, factor)
          q.addScaledVector(diff, -factor)
        }
        for (let i = 0; i < rest.length; i++) {
          const p = this.points[i],
            old = this.previous[i]
          if (p.y < clearance[i]) {
            const vy = p.y - old.y
            p.y = clearance[i]
            old.y = p.y + 0.18 * Math.min(0, vy)
            old.x += (p.x - old.x) * 0.32
            old.z += (p.z - old.z) * 0.32
          }
        }
      }
    }
  }
}
