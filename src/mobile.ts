// WebViews can report a fine primary pointer when a controller is connected.
export const mobile =
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))

// Pace against a rolling deadline to avoid alternating bursts and stalls on
// high refresh displays. Skip missed deadlines instead of queuing frames.
export function cadence(hz: number) {
  let due = 0
  const interval = 1000 / hz
  return (now: number) => {
    if (!mobile) return true
    if (now < due - 1) return false
    due = now - due >= interval ? now + interval : due + interval
    return true
  }
}

const budgets = [266000, 368000, 505000]
let level = 2,
  frames = 0,
  late = 0,
  stable = 0
export const pixelBudget = () => budgets[level]
// Ignore interruptions and isolated long frames. Downshift on sustained
// misses, recover only after several seconds of steady presentation.
export function adapt(ms: number) {
  if (!mobile || ms <= 0 || ms > 750) return false
  if (ms > 40) late++
  if (++frames < 45) return false
  const before = level
  stable = late <= 1 ? stable + 1 : 0
  if (late >= 10) level = Math.max(0, level - 1)
  else if (stable >= 7) {
    level = Math.min(budgets.length - 1, level + 1)
    stable = 0
  }
  frames = late = 0
  return before !== level
}
