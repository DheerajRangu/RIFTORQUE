import { cityStops, distance, gps, setGoal, type Point } from './city-gps.ts'
import { pad } from './metro-map.ts'

// Own distinct GPS targets so replacing a route, even with the same district,
// retires the challenge without clearing the driver's new destination.
const course = [4, 0, 3, 7, 6].map(i => ({ ...cityStops[0][i] }))
export const relay = { index: -1, elapsed: 0, left: 0 }
export const totalGates = course.length
export function beginRelay() {
  relay.index = 0
  relay.elapsed = 0
  relay.left = 45
  setGoal(course[0])
}
export function relayStep(dt: number, p: Point & { y: number }, flying: boolean, interrupted: boolean) {
  const goal = course[relay.index]
  if (!goal) return
  if (gps.goal !== goal || interrupted) {
    relay.index = -1
    if (gps.goal === goal) setGoal(null)
    return { message: 'District Rush cancelled' }
  }
  relay.elapsed += dt
  relay.left -= dt
  if (relay.left <= 0) {
    relay.index = -1
    setGoal(null)
    return { message: 'Time up · Restart District Rush on the city map' }
  }
  if (distance(p, goal) >= (goal.air ? 16 : 14)) return
  if (goal.air ? !flying || p.y < pad.y || p.y > pad.y + 40 : flying || p.y > 2) return
  relay.index++
  if (relay.index === course.length) {
    const time = relay.elapsed
    relay.index = -1
    setGoal(null)
    return { message: 'District Rush · ' + time.toFixed(1) + ' s', time }
  }
  const next = course[relay.index]
  const bonus = [0, 42, 34, 25, 45][relay.index]
  relay.left += bonus
  setGoal(next)
  return { message: '+' + bonus + ' s · ' + (next.air ? 'Fly to Skyport' : 'Nitro full'), boost: true }
}

export function relayReward(best: number, time: number) {
  const record = !best || time < best
  return { record, payout: !best ? 500 : record ? 250 : 125 }
}
