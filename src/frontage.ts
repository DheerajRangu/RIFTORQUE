// A street wall has nine display windows. The end bays brace the corners.
// Face order follows the clockwise rotation of city.block's shop rows.
export const front = 21.35,
  rear = 19.15,
  bayWidth = 42 / 9
export const faces = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const
export const brokenWindows = new Map<string, number[]>()
export const glazing = { revision: 0 }
export function clearWindows() {
  brokenWindows.clear()
  glazing.revision++
}
export function frontFace(cx: number, cz: number, side: number) {
  const [nx, nz] = faces[side]
  // The centre of an outside lot is 38 m from the street centre.
  return ((nx ? cx * nx : cz * nz) + 38) % 160 === 0
}
export function shatter(id: string, side: number, along: number, halfWidth: number) {
  const panes = brokenWindows.get(id) ?? [0, 0, 0, 0]
  const first = Math.max(1, Math.floor((along + 21 - halfWidth) / bayWidth))
  const last = Math.min(7, Math.floor((along + 21 + halfWidth) / bayWidth))
  let mask = 0
  for (let i = first; i <= last; i++) mask |= 1 << i
  mask &= ~panes[side]
  if (!mask) return 0
  panes[side] |= mask
  brokenWindows.set(id, panes)
  glazing.revision++
  return mask
}
// Replace a damaged shop's single cheap floor collider with a solid core
// and a run of boxes on each intact stretch of its perimeter.
export function perimeter(id: string, emit: (x: number, z: number, w: number, d: number) => void) {
  const openings = brokenWindows.get(id)!
  for (let side = 0; side < 4; side++) {
    const [nx, nz] = faces[side]
    let start = -front
    for (let i = 0; i <= 9; i++) {
      if (i !== 9 && !(openings[side] & (1 << i))) continue
      const end = i === 9 ? front : i * bayWidth - 21
      if (end > start + 0.001) {
        const mid = (start + end) * 0.5,
          r = (front + rear) * 0.5
        emit(
          nx * r + nz * mid,
          nz * r - nx * mid,
          nx ? front - rear : end - start,
          nz ? front - rear : end - start,
        )
      }
      start = (i + 1) * bayWidth - 21
    }
  }
}
