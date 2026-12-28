// East-west inner lanes rise above the Central junction. Outer lanes stay at grade.
export function linkHeight(x: number) {
  const t = Math.max(0, Math.min(1, (136 - Math.abs(x + 320)) / 108))
  return 7.4 * t * t * (3 - 2 * t)
}
export function linkSlope(x: number) {
  return (linkHeight(x + 1) - linkHeight(x - 1)) / 2
}
export function deckAt(x: number, y: number, z: number) {
  if (Math.abs(z + 320) > 5 || Math.abs(x + 320) > 136) return 0
  const h = linkHeight(x)
  return y >= h - 0.86 ? h : 0
}
// Alternate the shuttle direction each service. Both ends turn inside the tunnels.
export function shuttleX(time: number) {
  const phase = time % 20
  const t = phase < 6 ? phase / 6 : Math.max(0, (phase - 11) / 9)
  const u = t * t * (3 - 2 * t)
  return -320 + (Math.floor(time / 20) % 2 ? -1 : 1) * 72 * (phase < 6 ? u - 1 : u)
}
