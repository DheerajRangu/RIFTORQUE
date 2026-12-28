import {
  lantern,
  alleyStart,
  alleyFinish,
  driftTarget,
  driftStep,
  startLantern,
} from './lantern-course'
import { garage, earn } from './garage'
import { slide } from './handling'

export function lanternRun(
  launch: (spawn: { x: number; z: number; yaw: number }) => void,
  halt: () => void,
  leave: () => void,
) {
  const board = document.querySelector<HTMLDialogElement>('#lanternResults')!
  const line = document.getElementById('lanternLine')!
  function begin(reverse = false) {
    board.close()
    launch({ x: alleyStart.x, z: reverse ? alleyFinish : alleyStart.z, yaw: reverse ? Math.PI : 0 })
    startLantern(reverse)
    line.hidden = false
    line.textContent = 'Steer + Drift at amber strips · ' + driftTarget + ' pts in 20 s'
  }
  function exit() {
    board.close()
    leave()
  }
  board.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  document.getElementById('lanternAgain')!.onclick = () => begin(lantern.reverse)
  document.getElementById('lanternTurn')!.onclick = () => begin(!lantern.reverse)
  document.getElementById('lanternExit')!.onclick = exit
  function update(dt: number, p: { x: number; z: number }, invalid: boolean) {
    if (!lantern.active) {
      line.hidden = true
      return false
    }
    const result = driftStep(dt, p.x, p.z, slide.intensity, invalid)
    const score = Math.floor(lantern.score)
    if (!result) {
      if (lantern.elapsed) {
        const dist = Math.ceil(Math.abs((lantern.reverse ? alleyStart.z : alleyFinish) - p.z))
        line.textContent =
          (slide.intensity > 0.1 ? 'DRIFT · ' : '') +
          score +
          ' / ' +
          driftTarget +
          ' pts · ' +
          dist +
          ' m · ' +
          (20 - lantern.elapsed).toFixed(1) +
          ' s'
      }
      return false
    }
    lantern.active = false
    halt()
    line.hidden = true
    const id = Number(lantern.reverse),
      best = garage.lanternBest[id]
    let report = result + ' · ' + score + ' pts'
    if (result === 'Clear') {
      const amount = best ? 65 : 220
      garage.lanternBest[id] = Math.max(score, best)
      earn(amount)
      report += ' · +' + amount + ' CR'
    }
    document.getElementById('lanternScore')!.textContent = report
    document.getElementById('lanternRecord')!.textContent =
      (id ? 'Southbound' : 'Northbound') + ' · Best ' + garage.lanternBest[id] + ' pts'
    board.showModal()
    return true
  }
  return { begin, update, board }
}
