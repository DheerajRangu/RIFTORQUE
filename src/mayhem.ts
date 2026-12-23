import { buildArena } from './mayhem-view'
import { keys, reset } from './drive'
import { el } from './events'
import { garage, earn } from './garage'
import { paradise as mode } from './paradise-rules'
import {
  beginMayhem,
  truck as t,
  mayhemStep,
  prize,
  won,
  parts,
  purchase,
  upgradeCost,
  cops,
  cars,
} from './mayhem-rules'
import './mayhem.css'
const names = ['Dust Bowl', 'Midnight Dome']
export const pit = el('truckPit') as HTMLDialogElement
export function refreshPit() {
  el('truckBalance').textContent = garage.credits + ' CR · Upgrades apply next round'
  parts.forEach((name, i) => {
    const b = el('truckKit' + i) as HTMLButtonElement
    const level = garage.truckParts[i],
      cost = upgradeCost(level)
    b.textContent = name + ' ' + level + '/3 · ' + (cost ? cost + ' CR' : 'MAX')
    b.disabled = !cost || cost > garage.credits
    b.onclick = () => {
      if (purchase(garage, i)) {
        earn(0)
        refreshPit()
      }
    }
  })
  names.forEach(
    (name, i) => (el('truckStart' + i).textContent = name + '  /  Best ' + garage.truckBest[i]),
  )
}
let draw: ReturnType<typeof buildArena> | undefined
export function launchMayhem(map: number) {
  reset()
  beginMayhem(map, garage.truckParts)
  draw ??= buildArena()
  el('hud').classList.add('paradise', 'mayhem')
  el('paradiseBar').hidden = false
  el('paradiseBar').classList.remove('warning')
  el('pulse').hidden = false
  el('pulse').setAttribute('aria-label', 'Backflip')
  el('pulse').classList.remove('charging')
}
export function leaveArena() {
  el('hud').classList.remove('mayhem')
  el('pulse').setAttribute('aria-label', 'Destruction pulse')
}
export function arenaFrame(dt: number, view: number, end: HTMLDialogElement) {
  const steps = Math.max(1, Math.ceil(dt * 90))
  for (let i = 0; i < steps; i++) mayhemStep(dt / steps, keys)
  draw!(dt, view)
  el('district').textContent = names[t.map].toUpperCase()
  el('bank').hidden = false
  el('bank').textContent = t.crushed >= 8 ? t.crushed + ' CRUSHED' : t.crushed + '/8 CARS'
  el('condition').textContent = Math.ceil(100 - t.damage) + '%'
  el('integrity').style.width = 100 - t.damage + '%'
  el('speed').textContent = String(Math.round(Math.abs(t.v) * 3.6)).padStart(3, '0')
  el('gear').textContent = t.v < 0 ? 'R' : t.v === 0 ? 'N' : String(Math.min(5, 1 + Math.floor(t.v / 9)))
  el('fuel').style.setProperty('--fuel', t.nitro + '%')
  el('charge').textContent = 'FLIP'
  el('pulse').classList.toggle('armed', t.air && t.vy > 1 && !t.flip)
  el('paradiseScore').textContent = t.score + ' PTS · ' + Math.ceil(mode.left) + 's'
  const tip = !mode.started
    ? 'Crush 8 cars · Score 5000'
    : t.air
      ? t.flip
        ? 'Backflip'
        : t.vy > 1
          ? 'Tap FLIP now'
          : 'Landing'
      : t.hold > 0
        ? t.notice
        : won()
          ? 'Survive · Keep scoring'
          : t.crushed + '/8 cars · 5000 pts'
  el('paradiseTip').textContent = tip
  const ctx = (el('radar') as HTMLCanvasElement).getContext('2d')!
  ctx.save()
  ctx.fillStyle = '#081522'
  ctx.fillRect(0, 0, 400, 400)
  ctx.translate(200, 200)
  ctx.rotate(t.yaw)
  ctx.scale(1.22, 1.22)
  ctx.strokeStyle = '#8faabb'
  ctx.lineWidth = 5
  ctx.strokeRect(-76, -136, 152, 272)
  ctx.fillStyle = '#fdbc45'
  for (const c of cars) if (c.age < 0) ctx.fillRect(c.x - 5, c.z - 2, 10, 4)
  ctx.fillStyle = '#ff475d'
  for (const c of cops) if (c.on) ctx.fillRect(c.x - 6, c.z - 6, 12, 12)
  ctx.translate(t.x, t.z)
  ctx.rotate(-t.yaw)
  ctx.fillStyle = '#5affff'
  ctx.beginPath()
  ctx.moveTo(0, -12)
  ctx.lineTo(10, 10)
  ctx.lineTo(-10, 10)
  ctx.fill()
  ctx.restore()
  el('road').textContent = 'RAVAGE 07'
  if (mode.left > 0 && t.damage < 100) return false
  const pay = prize()
  garage.truckBest[t.map] = Math.max(garage.truckBest[t.map], t.score)
  earn(pay)
  end.dataset.mode = 'mayhem'
  el('overtimeOffer').hidden = true
  el('chaseLabel').textContent = names[t.map].toUpperCase() + ' / ' + t.score + ' PTS'
  el('chaosTitle').textContent = won()
    ? 'Arena champion'
    : t.damage >= 100
      ? 'Truck wrecked'
      : 'Target missed'
  el('chaosResult').textContent =
    t.crushed + ' crushed · Flips ' + t.flips + ' · Stands ' + t.broken + ' · Rams ' + t.rammed
  el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Crush 8 cars · 5000 pts · Survive'
  el('chaosExit').textContent = 'Free drive'
  el('chaosRetry').textContent = 'Retry'
  mode.active = false
  return true
}
