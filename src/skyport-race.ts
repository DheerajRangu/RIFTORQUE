import * as T from 'three'
import { earn, garage } from './garage'
import { gates, skyRun, raceStep, limit } from './skyport-course'

export function skyRace(
  scene: T.Scene,
  player: T.Group,
  startFlight: () => void,
  halt: () => void,
  returnToPad: () => void,
) {
  const board = document.querySelector<HTMLDialogElement>('#skyResults')!
  const readout = document.getElementById('skyLine')!
  const active = new T.MeshBasicMaterial({ color: 0x56fbe0 })
  const ahead = new T.MeshBasicMaterial({ color: 0xffbd55 })
  const ring = new T.TorusGeometry(11, 0.38, 6, 64)
  const hoops = gates.map(({ x, y, z }) => {
    const o = new T.Mesh(ring, ahead)
    o.position.set(x, y, z)
    o.visible = false
    scene.add(o)
    return o
  })
  const prev = new T.Vector3()
  function hide() {
    skyRun.active = false
    readout.hidden = true
    for (const h of hoops) h.visible = false
  }
  function launch() {
    board.close()
    startFlight()
    prev.copy(player.position)
    Object.assign(skyRun, { active: true, elapsed: 0, index: 0 })
    readout.hidden = false
    update(0, false)
  }
  function exit() {
    board.close()
    returnToPad()
  }
  board.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  document.getElementById('skyAgain')!.onclick = launch
  document.getElementById('skyExit')!.onclick = exit
  function update(dt: number, invalid: boolean) {
    if (!skyRun.active) {
      if (!readout.hidden) hide()
      return false
    }
    const p = player.position
    const result = raceStep(prev, p, dt, invalid)
    prev.copy(p)
    const { elapsed, index } = skyRun
    if (result) {
      hide()
      halt()
      let text = result + ' · ' + index + ' / ' + gates.length + ' gates'
      if (result === 'Finish') {
        const best = garage.sprintTime,
          pay = best ? 90 : 300
        if (!best || elapsed < best) garage.sprintTime = elapsed
        earn(pay)
        text =
          elapsed.toFixed(2) +
          ' s · +' +
          pay +
          ' CR · ' +
          (garage.sprintTime === elapsed ? 'New best' : 'Best ' + best.toFixed(2) + ' s')
      }
      document.getElementById('skyScore')!.textContent = text
      board.showModal()
      return true
    }
    for (const [i, h] of hoops.entries()) {
      h.visible = i === index || i === index + 1
      h.material = i === index ? active : ahead
    }
    const g = gates[index],
      dy = g.y - p.y
    const hint = Math.abs(dy) < 5 ? 'Hold' : dy > 0 ? 'Climb +' : 'Descend −'
    readout.textContent = elapsed
      ? 'Gate ' +
        (index + 1) +
        '/7 · ' +
        hint +
        ' ' +
        g.y +
        ' m · ' +
        (limit - elapsed).toFixed(1) +
        ' s'
      : '7 gates in 29 s · Accelerate to start'
    return false
  }
  return { board, launch, update }
}
