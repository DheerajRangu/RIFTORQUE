// A common clock keeps the visible lights and traffic controllers in phase.
let clock = 0
// Kasumi adds an exclusive walking interval between pairs of vehicle phases.
let scramble = 5
export let evacuationHold = false
export const walkSeconds = 21, scrambleSeconds = 45
export let crossingDirection = 1
export function crossingTime() {
  return scramble
}
export function centralLight(horizontal: boolean) {
  if (evacuationHold || scramble < walkSeconds) return 'red'
  const t = (scramble - walkSeconds + (horizontal ? 12 : 0)) % 24
  return t < 8 ? 'green' : t < 10 ? 'amber' : 'red'
}
export const secondsPerPhase = 12
export function resetSignals() {
  evacuationHold = false
  clock = 0
  scramble = 5
  crossingDirection = 1
}
export function advanceSignals(dt: number, evacuate = false) {
  evacuationHold = evacuate
  if (evacuate) {
    // Finish the walk already in progress, then hold both directions red.
    if (scramble < walkSeconds) scramble = Math.min(walkSeconds, scramble + dt * 2.55)
    clock = (clock + dt) % (secondsPerPhase * 2)
    return
  }
  // Reverse the next walk from the pavement where each person arrived.
  if (Math.floor((scramble + dt) / scrambleSeconds) % 2) crossingDirection *= -1
  scramble = (scramble + dt) % scrambleSeconds
  clock = (clock + dt) % (secondsPerPhase * 2)
}
export function lightFor(horizontal: boolean) {
  const phase = (clock + (horizontal ? secondsPerPhase : 0)) % (secondsPerPhase * 2)
  return phase < 9 ? 'green' : phase < 11 ? 'amber' : 'red'
}
