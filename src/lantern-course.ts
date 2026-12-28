export const alleyStart = { x: -270, z: -817 }
export const alleyFinish = -943
export const lantern = {
  active: false,
  elapsed: 0,
  score: 0,
  farthest: alleyStart.z,
  reverse: false,
}
export const driftTarget = 60
export function alleyX(z: number) {
  const t = Math.min(1, Math.max(0, (-z - 820) / 120))
  return -270 + 7 * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t)
}
export function startLantern(reverse: boolean) {
  Object.assign(lantern, {
    active: true,
    elapsed: 0,
    score: 0,
    reverse,
    farthest: reverse ? alleyFinish : alleyStart.z,
  })
}
export function driftStep(dt: number, x: number, z: number, intensity: number, invalid: boolean) {
  const r = lantern
  if (!r.active) return ''
  const dir = r.reverse ? 1 : -1
  if (
    invalid ||
    Math.abs(x - alleyX(z)) > 7.7 ||
    dir * (z - (r.reverse ? alleyFinish : alleyStart.z)) < -4
  )
    return 'Off course'
  if (!r.elapsed && dir * (z - r.farthest) < 0.1) return ''
  r.elapsed += dt
  if (r.elapsed > 20) return 'Time up'
  // Count only fresh distance in a slide. Spinning or reversing cannot farm points.
  const distance = Math.max(0, dir * (z - r.farthest))
  r.score += distance * intensity * 18
  r.farthest += dir * distance
  if (dir * (z - (r.reverse ? alleyStart.z : alleyFinish)) >= 0)
    return r.score >= driftTarget ? 'Clear' : 'More drift needed'
  return ''
}
