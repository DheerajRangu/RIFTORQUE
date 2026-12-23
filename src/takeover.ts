import { syndicate } from './syndicate'
import { streetWar } from './street-war'
import { advanceCompany, warPay } from './syndicate-rules'
import * as T from 'three'
import { sites, advance, collect, settle, owns, countSites, income, paceFor } from './takeover-rules'
import { takeoverView } from './takeover-view'
import { districts } from './metro-map'
import { crews } from './empire-rules'
import { garage, earn } from './garage'
import { expedition as e } from './league'
import { player } from './scene'
import { keys, state, hazardImpact } from './drive'
import { wreck } from './overboard'
import { resetPolice } from './pursuit'
import { el } from './events'
import './takeover.css'
const name = (i: number) => districts[sites[i].district].name
export function cityTakeover(
  launch: (
    map: number,
    stage: number,
    hard: boolean,
    roam: boolean,
    start?: { x: number; z: number },
  ) => void,
  back: () => void,
  ping: (high: boolean) => void,
  notify: (text: string, duration: number) => void,
) {
  const hub = el('takeHub') as HTMLDialogElement,
    s = garage.territory
  let view: ReturnType<typeof takeoverView> | undefined, session: T.Vector3[] | undefined
  let shownStage = -2,
    shownMap = -1
  let shownLevel = -1,
    shownBase = -1
  let war = -1,
    arena: ReturnType<typeof streetWar> | undefined,
    checkpoint = 0
  let id = 0,
    defend = false,
    report = '',
    stun = 0,
    hit = 0,
    finished = false
  const active = () => !!session && session === e.route && e.stage === 0
  const label = () =>
    active()
      ? 'Retire from takeover'
      : 'City Takeover / ' + countSites(s) + ' of 6' + (s.raid >= 0 ? ' · RAID' : '')
  function render() {
    hub.innerHTML = `<header><div><small>${countSites(s)}/6 GARAGES · ${income(s)} CR / 30s</small><h2>City Takeover</h2></div><button id="cashOut" ${s.bank ? '' : 'disabled'}>Collect ${s.bank} CR</button><button id="leaveTake">${finished ? 'Free drive' : 'Back'}</button></header>
 <p role="status">${report || (s.raid >= 0 ? 'Raid at ' + name(s.raid) + ' · Lose the defence race and the garage changes hands.' : 'Beat the rival through all four gates. Pulse within 39 m to slow them.')}</p>
 <div class="contracts">${sites
   .map((site, i) => {
     const crew = crews[site.team],
       raid = s.raid === i,
       held = owns(s, i)
     return `<button data-site="${i}" style="--ink:${raid ? '#ff8d78' : held ? '#69f4cd' : crew.color}" data-owned="${held && !raid}" ><small>${raid ? 'RAID' : held ? 'YOUR GARAGE' : crew.name}</small><b>${name(i)}</b><span>${site.length} m · ${site.rate} CR / 30s</span><em>${raid ? 'Defend · income paused' : held ? 'Visit garage' : 'Capture · ' + (1800 + i * 300) + ' CR'}</em></button>`
   })
   .join('')}</div>
 <footer>Bank cap 25,000 CR · Raids every 3 min of play · Lose a defence to forfeit the garage. Retire to defer.</footer>`
    el('cashOut').onclick = () => {
      const amount = collect(s)
      if (amount) {
        earn(amount)
        report = 'Collected ' + amount + ' CR · Balance ' + garage.credits + ' CR'
        render()
      }
    }
    el('leaveTake').onclick = close
    hub.querySelectorAll<HTMLButtonElement>('[data-site]').forEach((b, i) => (b.onclick = () => go(i)))
  }
  function company() {
    finished = false
    report = ''
    hub.setAttribute('aria-label', 'Criminal Empire')
    syndicate(hub, close, startWar, visit)
    hub.showModal()
  }
  function visit(i: number) {
    shownStage = -2
    go(i)
  }
  function startWar(i: number) {
    hub.close()
    war = i
    defend = false
    launch(0, 0, false, false)
    session = e.route
    session.length = 0
    for (let k = 1; k <= 8; k++) session.push(new T.Vector3(0, 0, 1360 - k * 200))
    view ??= takeoverView()
    arena ??= streetWar()
    arena.start(i)
    refresh()
  }
  function open() {
    hub.setAttribute('aria-label', 'City Takeover')
    finished = false
    report = ''
    render()
    hub.showModal()
  }
  function close() {
    hub.close()
    if (finished) launch(0, -1, false, false)
    else back()
  }
  hub.oncancel = (ev) => {
    ev.preventDefault()
    close()
  }
  function go(i: number) {
    war = -1
    if (owns(s, i) && s.raid !== i) {
      hub.close()
      launch(0, -1, false, false, { x: sites[i].x + 2.55, z: sites[i].z + 32 })
      notify(name(i) + ' · Garage secured', 2.5)
      return
    }
    hub.close()
    id = i
    defend = s.raid === i
    const site = sites[i],
      start = site.z + site.length
    launch(0, 0, false, false, { x: site.x + 2.55, z: start })
    e.origin.set(site.x + 2.55, 0, start)
    session = e.route
    session.length = 0
    for (let j = 1; j <= 4; j++) session.push(new T.Vector3(site.x, 0, start - (site.length * j) / 4))
    view ??= takeoverView()
    const { rival } = view
    rival.root.visible = true
    rival.paint.color.set(crews[site.team].color)
    rival.root.position.set(site.x - 3, 0, start - (defend ? 32 : 15))
    stun = hit = 0
    refresh()
  }
  function refresh() {
    shownLevel = garage.company.level
    shownBase = garage.company.base
    shownStage = e.stage
    shownMap = e.map
    if (!view) return
    view.bays.forEach(({ bay, trim }, i) => {
      bay.visible = !e.map && (active() ? war < 0 && i === id : e.stage < 0 && owns(s, i))
      trim.color.set(s.raid === i ? '#ff5532' : owns(s, i) ? '#64ffce' : crews[sites[i].team].color)
    })
    view.base(garage.company.base, garage.company.level)
  }
  function finish(reason: string, retire = false) {
    const battle = war >= 0
    const paid = battle
      ? reason
        ? 0
        : warPay(garage.company, war)
      : retire
        ? 0
        : settle(s, id, defend, !reason)
    if (battle && !reason) garage.company.wins |= 1 << war
    earn(paid)
    report = battle
      ? reason
        ? reason + ' · No payout'
        : crews[war].name + ' defeated · +' + paid + ' CR'
      : reason
        ? reason + (defend ? (retire ? ' · Raid pending' : ' · Garage lost') : ' · No capture')
        : name(id) + (defend ? ' defended' : ' captured') + ' · +' + paid + ' CR'
    session = undefined
    arena?.hide()
    war = -1
    view!.rival.root.visible = false
    resetPolice()
    e.route = []
    e.stage = -1
    refresh()
    finished = true
    if (battle) syndicate(hub, close, startWar, visit, report)
    else render()
    hub.showModal()
    return true
  }
  function counter() {
    if (active() && war >= 0) {
      if (e.started && arena!.pulse(e.time)) ping(true)
      return
    }
    if (active() && e.started && view!.rival.root.position.distanceTo(player.root.position) <= 39) {
      stun = e.time + 2.3
      ping(true)
    }
  }
  function tick(dt: number) {
    const money = advanceCompany(garage.company, dt)
    checkpoint += dt
    if (money || (checkpoint >= 10 && (garage.company.shops || garage.company.jobs.some(Boolean)))) {
      checkpoint = 0
      earn(money)
      if (money) notify('Empire income · +' + money + ' CR', 2.5)
    }
    if (!active() && session) {
      arena?.hide()
      war = -1
      session = undefined
      view!.rival.root.visible = false
      refresh()
    }
    if (s.owned && !view) view = takeoverView()
    const previous = s.raid
    if (advance(s, dt)) {
      earn(0)
      if (previous !== s.raid) notify('Garage raid · ' + name(s.raid) + ' / City Takeover', 4)
    }
    if (
      previous !== s.raid ||
      shownStage !== e.stage ||
      shownMap !== e.map ||
      shownLevel !== garage.company.level ||
      shownBase !== garage.company.base
    )
      refresh()
    if (!active()) return false
    if (wreck.active || state.damage >= 100 || e.busted) return finish('Vehicle lost')
    e.started ||= keys.has('KeyW') || Math.abs(state.speed) > 1
    if (!e.started) return false
    e.time += dt
    if (war >= 0) {
      const loss = arena!.step(dt, e.time)
      if (loss || state.damage >= 100) return finish(loss || 'Wrecked')
      const p = player.root.position,
        gate = e.route[e.index]
      if (Math.abs(p.x) > 11 || Math.abs(p.y) > 4) return finish('Off route')
      if (p.z <= gate.z) {
        ping(true)
        arena!.gate()
        if (++e.index === 8) return finish('')
      }
      return false
    }
    const p = player.root.position,
      q = view!.rival.root.position,
      site = sites[id]
    q.z -= dt * paceFor(id, defend) * (e.time < stun ? 0.22 : 1)
    if (q.z <= site.z) return finish('Rival won')
    if (Math.abs(p.x - site.x) > 15 || Math.abs(p.y) > 4) return finish('Off route')
    if (e.time >= stun && e.time >= hit && Math.abs(p.z - q.z) < 4 && Math.abs(p.x - q.x) < 2.1) {
      hazardImpact(0, Math.sign(q.x - p.x) || -1)
      hit = e.time + 1.5
      if (state.damage >= 100) return finish('Wrecked')
    }
    const gate = session![e.index]
    if (p.z < gate.z - 8) return finish('Missed gate')
    if (p.z <= gate.z && Math.abs(p.x - site.x) < 9) {
      ping(true)
      if (++e.index === 4) return finish('')
      state.fuel = Math.min(100, state.fuel + 12)
    }
    return false
  }
  function paint() {
    if (!active()) return
    if (war >= 0) {
      el('stageInfo').textContent =
        crews[war].name +
        ' · ' +
        arena!.rank() +
        '/7\n' +
        (e.started
          ? 'Gate ' + (e.index + 1) + '/8 · ' + Math.ceil(player.root.position.z + 240) + ' m'
          : 'Hold gas to start')
      return
    }
    const gap = player.root.position.z - view!.rival.root.position.z
    const tip = !e.started
      ? 'Hold gas to start'
      : e.time < stun
        ? 'RIVAL JAMMED'
        : (gap > 0 ? 'Behind ' : 'Ahead ') + Math.round(Math.abs(gap)) + ' m'
    el('stageInfo').textContent = (defend ? 'DEFEND' : 'CAPTURE') + ' · ' + (e.index + 1) + '/4\n' + tip
  }
  return { company, active, label, hub, open, counter, tick, paint, quit: () => finish('Retired', true) }
}
