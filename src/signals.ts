// A common clock keeps the visible lights and traffic controllers in phase.
let clock = 0
// Kasumi adds an exclusive walking interval between pairs of vehicle phases.
let scramble = 5
export function crossingTime() {
  return scramble
}
export function centralLight(horizontal: boolean) {
  if (scramble < 21) return 'red'
  const t = (scramble - 21 + (horizontal ? 12 : 0)) % 24
  return t < 8 ? 'green' : t < 10 ? 'amber' : 'red'
}
export const secondsPerPhase = 12
export function resetSignals() {
  clock = 0
  scramble = 5
}
export function advanceSignals(dt: number) {
  scramble = (scramble + dt) % 45
  clock = (clock + dt) % (secondsPerPhase * 2)
}
export function lightFor(horizontal: boolean) {
  const phase = (clock + (horizontal ? secondsPerPhase : 0)) % (secondsPerPhase * 2)
  return phase < 9 ? 'green' : phase < 11 ? 'amber' : 'red'
}
