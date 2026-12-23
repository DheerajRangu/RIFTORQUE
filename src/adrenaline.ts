// Simulation state only. A travel/reset clears the current run and its boost.
export const adrenaline = {
  active: false,
  running: false,
  grid: 1,
  charge: 0,
  chain: 0,
  window: 0,
  surge: 0,
  best: 0,
}
export function resetCharge(active = false) {
  Object.assign(adrenaline, {
    active,
    running: false,
    grid: 1,
    charge: 0,
    chain: 0,
    window: 0,
    surge: 0,
    best: 0,
  })
}
export function style(points: number) {
  const a = adrenaline
  if (!a.active) return
  a.chain = Math.min(5, a.window > 0 ? a.chain + 1 : 1)
  a.best = Math.max(a.best, a.chain)
  a.window = 6
  a.charge = Math.min(100, a.charge + Math.round(points * (1 + 0.15 * (a.chain - 1))))
}
export function burn(dt: number, gas: boolean) {
  const a = adrenaline
  a.window = Math.max(0, a.window - dt)
  if (!a.window) a.chain = 0
  a.surge = Math.max(0, a.surge - dt)
  if (a.charge === 100 && !a.surge && gas) {
    a.charge = 0
    a.surge = 8
    return true
  }
  return false
}
