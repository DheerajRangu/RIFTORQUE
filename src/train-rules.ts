import { clearParadise, paradise as mode } from './paradise-rules.ts'
import { railZ, trainX } from './basin-map.ts'

export const trainLive = () => mode.active && mode.train
export const chargeCars = [9, 6, 3]
export const crossings = [
  { x: 96, gap: 91 },
  { x: 246, gap: 55 },
]
export const town = 465,
  roof = 21.68
function initial() {
  return {
    fall: 0,
    cutsAt: [-1, -1, -1],
    aboard: false,
    offset: 105,
    air: 0,
    duration: 0,
    fromX: 0,
    fromZ: 0,
    fromOffset: 0,
    cuts: 0,
    brake: -1,
    stopped: false,
    loss: '',
    x: 0,
    y: 0,
    z: 0,
    pitch: 0,
  }
}
export const run = initial()
export function startTrain() {
  clearParadise(true)
  mode.train = true
  mode.left = 26
  Object.assign(run, initial())
}
export const engine = () => town - 20 * mode.left
export const trainPosition = (time: number) => (trainLive() ? engine() : trainX(time))
export function cutAge(i: number) {
  return trainLive() && i >= 3 ? run.cutsAt[Math.floor((11 - i) / 3)] : -1
}
export function spanAge(index: number) {
  const { x, gap } = crossings[index]
  return trainLive() ? (engine() - x - gap) / 20 : -1
}
export function wagonX(i: number, front: number) {
  const age = cutAge(i)
  return front - i * 10.5 - (age > 0 ? Math.min(20 * age, 8 * age * age) : 0)
}
const stop = () => (run.cuts < 3 ? (chargeCars[run.cuts] + 1) * 10.5 : 2)
export function trainAction(x: number, z: number) {
  if (
    !trainLive() ||
    !mode.started ||
    run.air > 0 ||
    run.fall > 0 ||
    run.loss ||
    run.stopped ||
    run.brake >= 0 ||
    mode.left <= 0
  )
    return ''
  if (!run.aboard)
    return x >= -70 && Math.abs(x - (engine() - 105)) <= 44 && Math.abs(z - railZ) < 65 ? 'Board' : ''
  if (run.offset > stop() + 0.01) return ''
  return run.cuts === 3 ? 'Brake' : 'Jump'
}
export function command(x: number, z: number) {
  const action = trainAction(x, z)
  if (!action) return false
  if (action === 'Brake') {
    run.brake = 0
    return true
  }
  run.fromOffset = run.offset
  run.fromX = x
  run.fromZ = z
  run.aboard = true
  run.air = run.duration = action === 'Board' ? 1.65 : 1.05
  return true
}
// At 20 m/s with 10 m/s² braking, the last 20 metres are the stopping distance.
// The shared countdown tracks distance to the depot divided by cruise speed.
export function travelStep(dt: number) {
  if (!trainLive() || run.brake < 0) return dt
  const end = Math.min(2, run.brake + dt)
  const travel = (end - run.brake) * (1 - (run.brake + end) / 4)
  run.brake = end
  return travel
}
export function ride(dt: number, gas: boolean) {
  if (!trainLive() || !mode.started || run.loss || run.stopped) return
  if (mode.left <= 0.000001) {
    run.loss = 'Train reached town'
    return
  }
  if (run.brake >= 2) run.stopped = true
  for (let i = 0; i < 3; i++) if (run.cutsAt[i] >= 0) run.cutsAt[i] += dt
  if (!run.aboard) {
    if (engine() > crossings[0].x + crossings[0].gap) run.loss = 'Boarding window missed'
    return
  }
  if (run.fall > 0) {
    run.fall += dt
    run.x += dt * 14
    run.y = roof - 8 * run.fall ** 2
    run.pitch = -0.67 * run.fall
    if (run.fall >= 1.15) run.loss = 'Bridge collapsed'
    return
  }
  const boarding = run.duration > 1.1
  if (run.air > 0) {
    run.air = Math.max(0, run.air - dt)
    const u = 1 - run.air / run.duration
    if (!boarding) run.offset = run.fromOffset - 21 * u
    const s = u * u * (3 - 2 * u)
    run.x = boarding ? run.fromX * (1 - u) + (engine() - 105) * u : engine() - run.offset
    run.z = boarding ? run.fromZ * (1 - s) + railZ * s : railZ
    run.y = boarding ? roof * u + 4 * 13 * u * (1 - u) : roof + 4 * 4.6 * u * (1 - u)
    run.pitch = (boarding ? 0.31 : 0.24) * (1 - 2 * u)
    if (!run.air) {
      run.pitch = 0
      if (!boarding) run.cutsAt[run.cuts++] = 0
    }
  } else {
    if (gas) run.offset = Math.max(stop(), run.offset - 5.5 * dt)
    run.x = engine() - run.offset
    run.y = roof
    run.z = railZ
  }
  for (const [i, b] of crossings.entries()) {
    if (spanAge(i) >= 0 && run.x < b.x + 7 && run.y <= roof + 0.15) run.fall = dt
  }
}
export function trainPay() {
  return trainLive() && run.stopped && !run.loss && run.cuts === 3 && mode.left > 0
    ? 7500 + Math.floor(mode.left * 10 + 1e-6) * 20
    : 0
}
