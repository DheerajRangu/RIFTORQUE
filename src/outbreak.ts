import { reset, keys, state } from './drive'
import { player } from './scene'
import { garage, earn } from './garage'
import { el } from './events'
import { heat } from './pursuit'
import { outbreakView } from './outbreak-view'
import { paradise as mode } from './paradise-rules'
import {
  live,
  beginOutbreak,
  run as s,
  goalZ,
  fire,
  inSight,
  bosses,
  kits,
  lane,
  stepOutbreak,
  reward,
} from './outbreak-rules'
import './outbreak.css'
export const shelter = el('outbreakPit') as HTMLDialogElement
let fx: ReturnType<typeof outbreakView> | undefined
export function launchOutbreak(id: number) {
  reset(false, 247, { x: lane, z: 880 })
  beginOutbreak(id)
  fx ??= outbreakView()
  el('pulse').setAttribute('aria-label', 'Fire mounted weapon')
}
export function shoot() {
  if (!live()) return false
  const p = player.root.position
  const boss = s.bossHP
  if (fire(p.x, p.z)) {
    if (boss && !s.bossHP) keys.delete('KeyB')
    heat.noise = 0.7
    state.shake = Math.max(state.shake, 0.06)
  }
  return true
}
export function outbreakFrame(dt: number, end: HTMLDialogElement) {
  if (!live()) {
    if (fx && el('hud').classList.contains('outbreak')) {
      fx.hide()
      el('hud').classList.remove('outbreak')
      el('pulse').setAttribute('aria-label', 'Destruction pulse')
    }
    return false
  }
  el('hud').classList.add('outbreak')
  const { x, z } = player.root.position
  if (keys.has('KeyB')) shoot()
  const saved = s.saved
  const damage = stepOutbreak(dt, x, z, state.speed, state.boost, player.root.rotation.y)
  if (damage) {
    state.shake = 0.2
    heat.noise = 0.45
  }
  state.damage = Math.min(100, state.damage + damage)
  if (saved < s.saved && state.damage < 100) state.damage = Math.max(0, state.damage - 20)
  fx!.draw(state.damage)
  const loss = s.loss || (state.damage >= 100 ? 'Armour breached' : mode.left <= 0 ? 'Time up' : '')
  if (loss || s.escaped) {
    const pay = loss ? 0 : reward()
    garage.outbreakBest = Math.max(garage.outbreakBest, pay)
    earn(pay)
    end.dataset.mode = 'outbreak'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'ZOMBIE APOCALYPSE / BEST ' + garage.outbreakBest + ' CR'
    el('chaosTitle').textContent = loss || 'Evacuation complete'
    el('chaosResult').textContent = s.saved + '/6 rescued · ' + s.kills + ' infected cleared'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Clear the mutants · Reach the shelters'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = false
    fx!.hide()
    return true
  }
  const d = goalZ()
  const target = s.riders ? 'Safe house' : 'Rescue'
  const prompt = !mode.started
    ? 'Hold gas · Rescue six'
    : Math.abs(x - lane) >= 8
      ? 'Return to marked avenue'
      : s.warning > 0
        ? 'Evade blast · ' + s.warning.toFixed(1) + 's'
        : inSight(x, z)
          ? s.ammo
            ? 'FIRE · ' + bosses[s.wave] + ' ' + s.bossHP
            : 'Ram mutant with boost'
          : (z < d - 3.5 ? 'Turn back · ' : '') +
            target +
            ' ' +
            Math.round(Math.hypot(x - lane, z - d)) +
            ' m'
  el('paradiseScore').textContent =
    'W' + (s.wave + 1) + ' · ' + s.saved + '/6 · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent = prompt
  return false
}
export function outbreakHud() {
  if (!live()) return
  el('charge').textContent = 'FIRE ' + s.ammo
  el('pulse').classList.toggle(
    'armed',
    !!s.ammo && inSight(player.root.position.x, player.root.position.z),
  )
  el('bank').textContent = kits[s.kit].name.toUpperCase() + ' · FUEL ' + Math.ceil(s.fuel) + '%'
}
