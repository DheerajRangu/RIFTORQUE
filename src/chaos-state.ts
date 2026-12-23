// One survival attempt. Resetting or changing worlds always clears this state.
function initial() {
  return {
    active: false,
    wanted: false,
    started: false,
    lit: false,
    level: 1,
    elapsed: 0,
    left: 180,
    stall: 0,
    shots: 0,
    dodged: 0,
    counters: 0,
    tricks: 0,
    extra: 0,
    emp: 0,
    warning: 0,
    next: 4,
    collapse: 5,
    notice: '',
    noticeTime: 0,
  }
}
export const chaos = initial()
export function resetChaos(active = false) {
  Object.assign(chaos, initial(), { active })
}
export function advanceChaos(dt: number, speed: number, points: number) {
  const c = chaos
  if (!c.active) return
  if (Math.abs(speed) > 1) c.started = true
  if (!c.started) return
  c.emp = Math.max(0, c.emp - dt)
  c.noticeTime = Math.max(0, c.noticeTime - dt)
  c.stall = Math.abs(speed) < 8 ? c.stall + dt : Math.max(0, c.stall - 2 * dt)
  if (c.stall >= 10) return 'Stalled'
  if (c.level < 7) {
    c.elapsed += dt
    // Property damage and disabled vehicles accelerate deployment by up to 24 seconds.
    c.level = Math.max(
      c.level,
      Math.min(7, 1 + Math.floor((c.elapsed + Math.min(24, points * 0.055)) / 8)),
    )
  } else if (Math.abs(speed) >= 8) {
    c.left = Math.max(0, c.left - dt)
    if (c.left < 0.00001) {
      c.left = 0
      return 'Survived'
    }
  }
}
export const payout = (first: boolean) =>
  (first ? 12000 : 3500) +
  chaos.tricks * 200 +
  chaos.extra * 250 +
  chaos.dodged * 80 +
  chaos.counters * 220
