export const skyStart = { x: 1070, z: -31, altitude: 87 }
export const gates = [
  { x: 1070, y: 87, z: -106 },
  { x: 1070, y: 87, z: -209 },
  { x: 1070, y: 104, z: -321 },
  { x: 1070, y: 114, z: -441 },
  { x: 1070, y: 94, z: -583 },
  { x: 1070, y: 84, z: -711 },
  { x: 1070, y: 102, z: -855 },
]
export const skyRun = { active: false, elapsed: 0, index: 0 }
export const limit = 29
export type Position = { x: number; y: number; z: number }
export function raceStep(a: Position, b: Position, dt: number, invalid: boolean) {
  const r = skyRun
  if (!r.active) return ''
  if (invalid || b.z > 0 || Math.abs(b.x - skyStart.x) > 100) return 'Off course'
  if (!r.elapsed && b.z > skyStart.z - 0.1) return ''
  const gate = gates[r.index]
  if (a.z > gate.z && b.z <= gate.z) {
    const f = (a.z - gate.z) / (a.z - b.z)
    const x = a.x + (b.x - a.x) * f,
      y = a.y + (b.y - a.y) * f
    if (Math.hypot(x - gate.x, y - gate.y) > 11) return 'Gate missed'
    r.index++
    if (r.index === gates.length) {
      r.elapsed += dt * f
      return r.elapsed <= limit ? 'Finish' : 'Time up'
    }
  }
  r.elapsed += dt
  return r.elapsed >= limit ? 'Time up' : ''
}
