import { arsenal } from './arsenal'
import { legends, legendPay, pace } from './arsenal-rules'
import { crews } from './empire-rules'
import * as T from 'three'
import { levels, leg, startZ, blocks, crossed, intercept, prize, rivalSpeed } from './boss-rules'
import { bossView } from './boss-view'
import { expedition as e } from './league'
import { loadout, deploy, inCone, mineContact, labels } from './combat-rules'
import { heat, arrestSeconds, resetPolice, units, disableUnit } from './pursuit'
import { player } from './scene'
import { state, keys, hazardImpact, combatBurst } from './drive'
import { garage, earn } from './garage'
import { wreck } from './overboard'
import { el } from './events'
export function bossPursuits(
  launch: (map: number, stage: number, hard: boolean, roam: boolean) => void,

  back: () => void,
  ping: (high: boolean) => void,
) {
  const hub = el('bossHub') as HTMLDialogElement
  let session: T.Vector3[] | undefined, view: ReturnType<typeof bossView> | undefined

  let id = 0,
    report = '',
    last = 0,
    clean = 0,
    lockX = 0,
    lockZ = 0,
    hitAt = 0,
    next = 0,
    notice = '',
    until = 0
  let crew = -1,
    plates = 0,
    sprint = 0
  const reward = () =>
    crew < 0
      ? prize(id, !garage.bossTimes[id], clean)
      : legendPay(crew, !garage.arsenal.times[crew], clean)
  function shop() {
    arsenal(hub, open, (c) => go(legends[c].level, c), crew >= 0 ? 1 : 0)
  }
  let kit = loadout()
  const panel = el('combat')
  const buttons = panel.querySelectorAll('button')
  const stun = [0, 0]
  const active = () => !!session && session === e.route && e.stage === 0
  function open() {
    hub.innerHTML = `<header><div><small>RIFTORQUE / 1.8 KM</small><h2>Boss Pursuits</h2></div><button id="arsenal">Black Market</button><button id="exitBoss">${report ? 'Free drive' : 'Back'}</button></header>
 ${report ? '<strong role="status">' + report + '</strong>' : ''}
 <p>Beat both rivals to gate 9. Shield (1) blocks boss hits. Cannon (2) strips truck armour and intercepts missiles. Mine (3) traps pursuers. Pulse clears nearby obstacles.</p>
 <div class="contracts">${levels.map((j, i) => `<button data-boss="${i}" style="--ink:${['#7be9cd', '#ffbe72', '#ff817d'][i]}"><small>${j.limit}s · ${Math.round(j.speed * 3.6)} km/h rival</small><b>${j.name}</b><span>${garage.bossTimes[i] ? 'Best ' + garage.bossTimes[i].toFixed(1) + 's' : 'First win +2,000 CR'}</span><em>Race · ${prize(i, !garage.bossTimes[i], 0)} CR</em></button>`).join('')}</div><footer>Free entry · +200 CR per roadblock avoided or cleared</footer>`
    hub.querySelectorAll<HTMLButtonElement>('[data-boss]').forEach((b, i) => (b.onclick = () => go(i)))
    el('arsenal').onclick = shop
    el('exitBoss').onclick = close
    if (!hub.open) hub.showModal()
    hub.scrollTop = 0
  }
  function close() {
    hub.close()
    if (report) {
      report = ''
      launch(0, -1, false, false)
    } else back()
  }
  hub.oncancel = (ev) => {
    ev.preventDefault()
    close()
  }
  function go(i: number, c = -1) {
    crew = c
    hub.close()
    id = i
    report = notice = ''
    launch(0, 0, false, false)
    session = e.route
    session.length = 0
    for (let k = 1; k <= 9; k++) session.push(new T.Vector3(2.55, 0, startZ - 200 * k))
    last = clean = hitAt = until = next = 0
    stun.fill(0)
    view ??= bossView()
    kit = loadout()
    if (crew === 1) kit.armour.fill(3)
    plates = garage.arsenal.ranks[0]
    sprint = 0
    view.team(crews[crew]?.color)
    view.style(garage.arsenal.style)
    view.combat.reset(kit.armour[0])
    panel.hidden = false
    view.root.visible = true
    for (const wall of view.walls) wall.visible = true
    view.trucks.forEach((truck, j) => {
      truck.visible = true
      truck.position.set(j ? -3 : 2.55, 0, startZ - 42 - j * 147)
    })
    view.rivals.forEach((r, j) => {
      r.visible = false
      r.position.set(j ? -3 : 3, 0, startZ - leg * 2 - 42 + j * 15)
    })
    view.air.visible = false
  }
  function clear() {
    view?.style(-1)
    panel.hidden = true
    session = undefined
    if (view) view.root.visible = false
  }
  function finish(reason: string) {
    if (reason) report = reason + ' · No payout'
    else {
      const pay = reward()
      const list = crew < 0 ? garage.bossTimes : garage.arsenal.times
      const key = crew < 0 ? id : crew
      const first = !list[key]
      list[key] = Math.min(list[key] || Infinity, e.time)
      if (crew >= 0 && first) garage.arsenal.style = crew
      earn(pay)
      report =
        (crew < 0 ? 'Escaped' : first ? legends[crew].kit + ' fitted' : crews[crew].name + ' beaten') +
        ' · ' +
        e.time.toFixed(1) +
        's · ' +
        clean +
        '/5 clean · +' +
        pay +
        ' CR'
    }
    clear()
    resetPolice()
    e.stage = -1
    e.route = []
    open()
    return true
  }
  function flash(text: string) {
    notice = text
    until = e.time + 1.15
  }
  function counter() {
    if (!active() || !e.started) return
    const p = player.root.position
    if (hitAt) {
      hitAt = 0
      flash('LOCK JAMMED')
    }
    for (const obj of [...view!.walls, ...view!.trucks]) {
      if (obj.visible && obj.position.distanceTo(p) <= 39) {
        obj.visible = false
        flash('PATH CLEAR')
      }
    }
    view!.rivals.forEach((r, i) => {
      if (r.visible && r.position.distanceTo(p) <= 39) {
        stun[i] = e.time + 1.6
        flash('RIVALS JAMMED')
      }
    })
  }
  function fire(slot: number) {
    if (!active() || !e.started || state.damage >= 100 || !deploy(kit, slot, e.time)) return false
    const v = view!,
      p = player.root.position
    if (slot === 0 && garage.arsenal.ranks[3]) kit.shield += 2
    if (slot === 1 && garage.arsenal.rail) kit.ready[1] = e.time + 1.4
    if (slot === 0) flash('SHIELD UP')
    if (slot === 2) {
      v.combat.mine.position.copy(p).z += 4
      v.combat.mine.position.y = 0.22
      flash('MINE ARMED')
    }
    if (slot === 1) {
      v.combat.origin.copy(p).y += 1
      state.shake = Math.max(0.055, state.shake)
      flash('SHOCKWAVE')
      const aimed = (o: T.Object3D) => o.visible && inCone(o.position.x - p.x, p.z - o.position.z)
      v.trucks.forEach((truck, i) => {
        if (!aimed(truck)) return
        combatBurst(truck.position)
        kit.armour[i] = Math.max(0, kit.armour[i] - 1 - Number(garage.arsenal.rail))
        if (kit.armour[i] === 0) {
          truck.visible = false
          flash('TRUCK DOWN')
        } else flash('ARMOUR ' + kit.armour[i] + '/' + (crew === 1 ? 3 : 2))
      })
      for (const wall of v.walls)
        if (aimed(wall)) {
          wall.visible = false
          combatBurst(wall.position)
          flash('BLOCK CLEARED')
        }
      v.rivals.forEach((r, i) => {
        if (aimed(r) && stun[i] <= e.time) {
          stun[i] = Math.max(stun[i], e.time + 1.15)
          flash('RIVAL STUNNED')
        }
      })
      for (const u of units) if (u.active && aimed(u.root)) disableUnit(u, p)
      if (hitAt) {
        hitAt = 0
        combatBurst(v.combat.missile.position)
        flash('INTERCEPTED')
      }
    }
    ping(true)
    return true
  }
  function mine() {
    const m = view!.combat.mine.position
    const near = (q: T.Vector3) =>
      mineContact(q.x - m.x, q.z - m.z, q.y - m.y, garage.arsenal.ranks[2] ? 10 : 6)
    let triggered = false
    for (const u of units)
      if (u.active && near(u.root.position)) {
        disableUnit(u, m)
        triggered = true
      }
    view!.rivals.forEach((r, i) => {
      if (r.visible && near(r.position)) {
        stun[i] = e.time + 2.8
        triggered = true
      }
    })
    if (triggered) {
      kit.mine = 0
      combatBurst(m)
      flash('EMP TRAP HIT')
      ping(true)
    }
  }
  function hit(side: number, index = 0) {
    if (kit.shield > e.time) {
      flash('BLOCKED')
      return
    }
    if (plates > 0) {
      plates--
      flash('PLATE USED · ' + plates)
      return
    }
    hazardImpact(index, side)
    ping(false)
    flash(index ? 'EMP HIT' : 'IMPACT')
  }
  function tick(dt: number) {
    if (!active()) {
      if (session) clear()
      return false
    }
    if (wreck.active || state.damage >= 100) return finish('Wrecked')
    if (e.busted || heat.capture >= arrestSeconds()) return finish('Busted')
    e.started ||= keys.has('KeyW') || Math.abs(state.speed) > 1
    if (!e.started) return false
    e.time += dt
    if (e.time >= levels[id].limit) return finish('Time expired')
    const v = view!,
      p = player.root.position,
      d = startZ - p.z
    const phase = Math.floor(e.index / 3)
    heat.level = heat.mission = 2 + phase
    if (Math.abs(p.x) > 16 || Math.abs(p.y) > 5) return finish('Left the pursuit route')
    blocks.forEach(({ at, side }, i) => {
      const wall = v.walls[i]
      if (crossed(last, d, at)) {
        if (wall.visible && intercept(p.x, side)) hit(side)
        else clean++
        wall.visible = false
      }
    })
    v.trucks.forEach((truck, i) => {
      if (!truck.visible) return
      const q = truck.position
      q.z -= (14 + id * 2 + i * 2) * dt
      if (q.z - p.z > 18) {
        truck.visible = false
        return
      }
      const gap = p.z - q.z
      if (gap < 80 && gap > 12) q.x += T.MathUtils.clamp(p.x - q.x, -dt * 2.1, dt * 2.1)
      if (Math.abs(gap) < 6.4 && Math.abs(q.x - p.x) < 2.45) {
        hit(Math.sign(q.x - p.x) || 1)
        truck.visible = false
      }
    })
    v.air.visible = phase === 1
    if (phase === 1) {
      if (e.time >= next) {
        hitAt = e.time + 1.1
        next = e.time + (crew === 2 ? 2 : 3.3 - id * 0.35)
        lockX = p.x
        lockZ = p.z - Math.max(0, state.speed) * 1.1
      }
      if (hitAt && e.time >= hitAt) {
        if (Math.hypot(lockX - p.x, lockZ - p.z) < 4.4) hit(1, 2)
        else flash('EVADED')
        hitAt = 0
      }
      v.attack(e.time, p, lockX, lockZ, hitAt - e.time)
    }
    if (phase === 2) {
      sprint += dt
      for (const [i, r] of v.rivals.entries()) {
        r.visible = true
        const q = r.position
        // The pair splits across the open half of the avenue before each barricade.
        const wall = blocks.find(
          (b, k) => v.walls[k].visible && b.at - (startZ - q.z) > -5 && b.at - (startZ - q.z) < 105,
        )
        const lane = wall ? -wall.side * (i ? 6.9 : 2.8) : i ? -3 : 3
        const shift = T.MathUtils.clamp(lane - q.x, -dt * 5, dt * 5)
        q.x += shift
        r.rotation.y = -Math.atan2(shift, dt * rivalSpeed(id, i))
        q.z += -rivalSpeed(id, i) * pace(crew, sprint, startZ - q.z) * dt * (stun[i] > e.time ? 0.24 : 1)
        if (startZ - q.z >= 3 * leg) return finish('Rival escaped first')
        if (stun[i] <= e.time && Math.abs(q.z - p.z) < 4 && Math.abs(q.x - p.x) < 2.1) {
          hit(Math.sign(q.x - p.x) || 1)
          stun[i] = e.time + 1.25
        }
      }
    }
    if (kit.mine > e.time) mine()
    v.combat.update(kit, p, e.time)
    last = Math.max(d, last)
    if (d > (e.index + 1) * 200 + 10 && Math.abs(p.x - 2.55) >= 14) return finish('Missed gate')
    if (state.damage >= 100) return finish('Wrecked')
    if (d >= (e.index + 1) * 200 && Math.abs(p.x - 2.55) < 14) {
      ping(true)
      if (++e.index === 9) return finish('')
      if (e.index % 3 === 0) {
        hitAt = 0
        v.air.visible = false
        v.combat.reset()
        v.combat.update(kit, p, e.time)
        state.fuel = 100
        heat.cooldown = 0
      }
    }
    return false
  }
  function paint() {
    if (!active()) return
    const phase = Math.floor(e.index / 3)
    const p = player.root.position
    const wall = blocks.find((b, i) => b.at > last && b.at - last < 100 && view!.walls[i].visible)
    const lead = p.z - Math.min(...view!.rivals.map((r) => r.position.z))
    const tip = !e.started
      ? 'Hold gas to start'
      : hitAt
        ? 'MISSILE ' + (hitAt - e.time).toFixed(1) + 's'
        : wall
          ? (wall.side > 0 ? 'GO LEFT ' : 'GO RIGHT ') + Math.ceil(wall.at - last) + ' m'
          : until > e.time
            ? notice
            : phase === 2
              ? (lead > 0 ? 'Behind ' : 'Ahead ') + Math.round(Math.abs(lead)) + ' m'
              : 'Gate ' + (e.index + 1) + '/9'
    buttons.forEach((b, i) => {
      const on = i === 0 && kit.shield > e.time
      const left = (on ? kit.shield : kit.ready[i]) - e.time
      const text =
        left > 0 ? (on ? 'ON ' : '') + left.toFixed(1) + 's' : e.started ? 'READY' : 'KEY ' + (i + 1)
      if (b.lastElementChild!.textContent !== text) {
        b.lastElementChild!.textContent = text
        b.dataset.mode = on ? 'on' : left > 0 ? 'wait' : 'ready'
        b.setAttribute('aria-label', labels[i] + ' ' + text)
      }
    })
    el('bounty').textContent = reward() + ' CR' + (plates ? ' · ' + plates + ' plates' : ' at risk')
    if (crew >= 0 && !heat.capture) el('dispatch').textContent = crews[crew].name
    el('stageInfo').textContent =
      ['ARMOUR', 'AIR STRIKE', 'RIVALS'][phase] +
      ' · ' +
      Math.ceil(levels[id].limit - e.time) +
      's\n' +
      tip
  }
  return { active, open, hub, tick, paint, counter, fire, quit: () => finish('Retired') }
}
