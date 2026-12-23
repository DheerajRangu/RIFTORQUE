import { earn, garage } from './garage'

export const routes = [
  {
    name: 'Mirage',
    tag: 'STUNTS',
    street: -480,
    tip: 'Stay right for the ramps. Hold drift at takeoff for an extra spin.',
    targets: [2.55, 2.55, 2.55, 2.55, -4, -4, -6, 6],
    color: '#46fff2',
  },
  {
    name: 'Lockdown',
    tag: 'PURSUIT',
    street: 0,
    tip: 'Each pair of gates brings more police. Use Pulse to break roadblocks.',
    targets: [2.55, -4, 4, 6, -4, -4, 5, -5, 6, 0],
    color: '#ff668c',
  },
  {
    name: 'Airwave',
    tag: 'FLIGHT',
    street: -960,
    tip: 'Use the altitude buttons to follow the rings. The meter shows your next height.',
    targets: [42, 58, 42, 62, 78, 60, 42, 62, 42],
    color: '#bca0ff',
  },
]
export const medals = ['Unranked', 'Bronze', 'Silver', 'Gold']
export const paintUnlocks = () =>
  garage.medals.every((m) => m === 3) ? 2 : garage.medals.every((m) => m >= 1) ? 1 : 0
const initial = {
  active: false,
  route: 0,
  elapsed: 0,
  started: false,
  index: 0,
  hits: 0,
  perfect: 0,
  score: 0,
  chain: 0,
  peak: 0,
  ttl: 0,
  flash: 0,
  message: '',
  previousX: 0,
  previousY: 0,
  previousZ: 0,
  damage: 0,
  wrecks: 0,
  lastDrift: -1,
}
export const rush = { ...initial }
export const course = () => routes[rush.route]
export function gateAt(i = rush.index) {
  const air = rush.route === 2
  const target = course().targets[i]
  return {
    x: course().street + (air ? 0 : target),
    y: air ? target : 0,
    z: 1400 - (rush.route === 1 ? 240 : 320) * i,
  }
}
export function beginRush(route: number) {
  Object.assign(rush, initial, {
    route,
    active: true,
    previousX: routes[route].street + 2.55,
    previousZ: 1690,
  })
}
export function breakChain(message: string) {
  rush.ttl = rush.chain = 0
  rush.message = message
  rush.flash = 1.2
}
export function trick(name: string, points: number) {
  if (!rush.active || !rush.started) return
  if (name === 'Drift') {
    if (rush.elapsed - rush.lastDrift < 1) return
    rush.lastDrift = rush.elapsed
  }
  rush.chain = Math.min(5, rush.chain + 1)
  rush.peak = Math.max(rush.peak, rush.chain)
  rush.ttl = 7
  rush.score += points * rush.chain
  rush.message = name + '  +' + points * rush.chain
  rush.flash = 1.35
}
export function settle(reason: string) {
  if (!rush.active) return
  rush.active = false
  const { route, hits, perfect } = rush
  const total = course().targets.length
  const finished = reason === 'Finish' && hits >= 6
  if (finished) rush.score += Math.floor(60 - rush.elapsed) * 20
  const medal = !finished
    ? 0
    : hits === total && perfect >= 5
      ? 3
      : hits >= total - 1 && perfect >= 3
        ? 2
        : hits >= 6
          ? 1
          : 0
  const unlock = paintUnlocks()
  const previous = garage.highs[route]
  const record = finished && rush.score > previous
  if (record) garage.highs[route] = rush.score
  const gained = Math.max(0, medal - garage.medals[route])
  garage.medals[route] += gained
  const payout = finished ? Math.min(210, Math.floor(rush.score / 45)) + gained * 100 : 0
  if (finished) earn(payout)
  return {
    reason,
    finished,
    medal,
    record,
    previous,
    payout,
    unlock: paintUnlocks() > unlock ? paintUnlocks() : 0,
  }
}
