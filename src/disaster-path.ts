// Northbound on Mirage Mile. Leave the jump landings and flight gates clear.
export const hazards = [
  { name: 'Rockfall', z: 1380, y: 0, h: 5 },
  { name: 'Flash flood', z: 1010, y: 0, h: 3 },
  { name: 'Grid fault', z: 380, y: 0, h: 9 },
  { name: 'Crane drop', z: -410, y: 42, h: 6 },
  { name: 'Arc storm', z: -1120, y: 42, h: 10 },
]
export type Coord = { x: number; y: number; z: number }
// Sweep the gate plane so a 400 km/h car cannot tunnel through at low FPS.
export function crossing(from: Coord, to: Coord, center: number, index: number, side: number) {
  const { z, y, h } = hazards[index]
  if (from.z <= z || to.z > z) return
  const t = (from.z - z) / (from.z - to.z)
  const across = (from.x + (to.x - from.x) * t - center) * side
  const height = from.y + (to.y - from.y) * t - y
  if (Math.abs(across) > 13 || Math.abs(height) > h + 8) return 'bypass'
  return across > -0.8 && across < 12 && Math.abs(height) < h ? 'hit' : 'clear'
}
