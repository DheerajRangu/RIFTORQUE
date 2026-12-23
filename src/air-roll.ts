// Progress advances on the fixed physics clock. Integrate the lateral displacement
// over each step so a late frame cannot add another impulse to the car.
const duration = 1.04
const travel = 8.6
const initial = { elapsed: 0, active: false, cooldown: 0, side: 1, angle: 0 }
export const roll = { ...initial }
export function resetRoll() {
  Object.assign(roll, initial)
}
export function startRoll(left: boolean) {
  if (roll.cooldown > 0) return false
  roll.side = left ? -1 : 1
  roll.elapsed = 0
  roll.active = true
  roll.cooldown = 4
  return true
}
const ease = (t: number) => t * t * (3 - 2 * t)
export function rollStep(dt: number, allowed: boolean) {
  roll.cooldown = Math.max(0, roll.cooldown - dt)
  if (!roll.active || !allowed) {
    roll.angle = 0
    roll.active = false
    return 0
  }
  const before = ease(roll.elapsed / duration)
  roll.elapsed = Math.min(duration, roll.elapsed + dt)
  const after = ease(roll.elapsed / duration)
  roll.active = roll.elapsed < duration
  roll.angle = roll.active ? -roll.side * Math.PI * 2 * after : 0
  return (roll.side * travel * (after - before)) / dt
}
export const inDodgeWindow = () => roll.active && roll.elapsed >= 0.22 && roll.elapsed <= 0.84
