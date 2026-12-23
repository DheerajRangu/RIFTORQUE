// Distances are measured in the rival's local frame, from centre to centre.
export function wakeState() {
  return { charge: 0, ready: 0, boost: 0, pass: 0, clean: false, behind: false }
}
export type Wake = ReturnType<typeof wakeState>
export function wakeStep(
  w: Wake,
  dt: number,
  gap: number,
  lateral: number,
  aligned: boolean,
  contact: boolean,
) {
  w.boost = Math.max(0, w.boost - dt)
  w.pass = Math.max(0, w.pass - dt)
  w.ready = Math.max(0, w.ready - dt)
  w.behind = aligned && gap >= 5.1 && gap < 33 && lateral < 2.05
  if (contact) {
    w.charge = w.ready = w.boost = w.pass = 0
    w.behind = false
    return
  }
  if (w.pass && aligned && gap < -5 && gap > -16 && lateral < 9) {
    w.clean = true
    w.pass = 0
  }
  if (w.boost || w.pass) return
  if (w.ready) {
    if (aligned && gap > 1 && gap < 36 && lateral >= 2.45 && lateral < 8) {
      w.boost = 1.55
      w.pass = 4
      w.charge = w.ready = 0
    }
  } else {
    w.charge = w.behind ? Math.min(1, w.charge + dt / 1.1) : Math.max(0, w.charge - 1.3 * dt)
    if (w.charge >= 1) {
      w.ready = 2.5
      w.charge = 0
    }
  }
}
