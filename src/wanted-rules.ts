// Centre avenue runs north along -Z. Each wall spans the four driving lanes.
export const walls = [
  { z: 1200, gold: 2, stars: 3 },
  { z: 710, gold: 1, stars: 5 },
  { z: 80, gold: 3, stars: 7 },
  { z: -555, gold: 0, stars: 8 },
  { z: -1035, gold: 2, stars: 9 },
  { z: -1670, gold: 1, stars: 10 },
]
export const overtimeWalls = [
  { z: 1360, gold: 1 },
  { z: 885, gold: 3 },
  { z: 550, gold: 0 },
  { z: 235, gold: 2 },
  { z: -230, gold: 1 },
  { z: -710, gold: 3 },
  { z: -1190, gold: 0 },
  { z: -1670, gold: 2 },
].map((w) => ({ ...w, stars: 10 }))
export function runState(stake = 0) {
  const limit = stake ? 70 : 85
  return {
    stake,
    course: stake ? overtimeWalls : walls,
    limit,
    gate: 0,
    gold: 0,
    elapsed: 0,
    lastX: 2.55,
    lastZ: 1660,
    lastY: 0,
    remaining: limit,
  }
}
export const wantedRun = runState()
export type Run = ReturnType<typeof runState>
export function breach(run: Run, dt: number, x: number, y: number, z: number) {
  const wall = run.course[run.gate]
  if (!wall) return
  run.elapsed += dt
  run.remaining = Math.max(0, run.limit - run.elapsed)
  if (!run.remaining) return 'Time expired'
  if (Math.abs(x) > 24 || z > 1790) return 'Left the avenue'
  const before = run.lastZ - wall.z
  const after = z - wall.z
  const t = before > 0 && after <= 0 ? before / (before - after) : -1
  const across = run.lastX + t * (x - run.lastX)
  const height = run.lastY + t * (y - run.lastY)
  run.lastX = x
  run.lastZ = z
  run.lastY = y
  if (t < 0) return
  if (Math.abs(across) > 10 || height > 1.45) return 'Missed barricade'
  const lane = Math.min(3, Math.floor((across + 10) / 5))
  const gold = lane === wall.gold
  if (gold) run.gold++
  run.gate++
  return { lane, gold, won: run.gate === run.course.length }
}
export const bounty = (run: Run, first: boolean) =>
  run.stake ? run.stake * 2 : (first ? 15000 : 3500) + run.gold * 500 + Math.floor(run.remaining) * 25
