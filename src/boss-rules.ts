export const startZ = 1360
export const leg = 600
export const levels = [
  { name: 'Street', limit: 76, speed: 26, prize: 3400 },
  { name: 'Outlaw', limit: 59, speed: 34, prize: 5200 },
  { name: 'Apex', limit: 48, speed: 43, prize: 7600 },
]
export const blocks = [
  { at: 340, side: -1 },
  { at: 790, side: 1 },
  { at: 1120, side: -1 },
  { at: 1390, side: 1 },
  { at: 1640, side: -1 },
]
export function crossed(from: number, to: number, line: number) {
  return from < line && to >= line
}
export function intercept(x: number, side: number) {
  return Math.abs(x - side * 4.5) < 5.6
}
export function prize(level: number, first: boolean, clean: number) {
  return levels[level].prize + (first ? 2000 : 0) + clean * 200
}
export function rivalSpeed(level: number, index: number) {
  return levels[level].speed - index * 2
}
