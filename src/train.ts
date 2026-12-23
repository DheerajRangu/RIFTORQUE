import { reset, state } from './drive'
import { player } from './scene'
import { roadZ } from './volcano-rules'
import { paradise as mode } from './paradise-rules'
import { el } from './events'
import { earn, garage } from './garage'
import {
  command,
  trainLive,
  trainAction,
  startTrain,
  engine,
  run,
  trainPay,
  crossings,
  spanAge,
  town,
} from './train-rules'

export function launchTrain() {
  reset(false, 247, { x: -285, z: roadZ(-285), yaw: -Math.PI / 2 }, 1)
  startTrain()
}
export function trainPulse() {
  if (!trainLive()) return false
  const { x, z } = player.root.position
  command(x, z)
  return true
}
export function trainFrame(end: HTMLDialogElement) {
  if (!trainLive()) return false
  const p = player.root.position
  const loss = run.loss || (state.damage >= 100 ? 'Wrecked' : mode.left <= 0 ? 'Train reached town' : '')
  if (loss || run.stopped) {
    const pay = loss ? 0 : trainPay()
    garage.trainBest = Math.max(garage.trainBest, pay)
    earn(pay)
    end.dataset.mode = 'train'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'THE UNSTOPPABLE TRAIN / BEST ' + garage.trainBest + ' CR'
    el('chaosTitle').textContent = loss || 'Train stopped'
    el('chaosResult').textContent =
      run.cuts + '/3 loads detached · ' + Math.ceil(town - engine()) + ' m to town'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Hold gas · Pulse to board and jump'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = false
    return true
  }
  const action = trainAction(p.x, p.z)
  const bridge = crossings.findIndex((b, i) => spanAge(i) < 0 && p.x < b.x + 7)
  const warning = bridge >= 0 && spanAge(bridge) > -3.5
  el('paradiseScore').textContent =
    run.brake >= 0
      ? Math.ceil(town - engine()) + ' m to town'
      : warning
        ? 'BRIDGE ' + (bridge + 1) + ' · ' + (-spanAge(bridge)).toFixed(1) + 's'
        : (run.aboard ? run.cuts + '/3 CUT' : 'FREIGHT') + ' · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent = run.fall
    ? 'Bridge collapsing'
    : run.brake >= 0
      ? 'Emergency braking'
      : !mode.started
        ? 'Hold gas · Catch the train'
        : action
          ? 'PULSE · ' + action
          : run.air
            ? 'Airborne'
            : !run.aboard
              ? p.x > engine() - 61
                ? 'Slow down · Let train catch up'
                : 'Chase the last wagon'
              : run.cuts === 3
                ? 'Hold gas · Reach the cab'
                : 'Hold gas · Next coupling'
  return false
}
