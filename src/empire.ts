import * as T from 'three'
import { gridOpponent, opponent, stopOpponent } from './duel'
import { accessible, award, contract, crews, prizeBase } from './empire-rules.ts'
import { garage, earn, cars, equip } from './garage'
import { expedition as e, worlds, owned, buyWorld, routeFor } from './league'
import { player, scene } from './scene'
import { state, keys } from './drive'
import { car, canvas, texture } from './car'
import { batch } from './vehicle'
import { coachwork } from './coachwork'
import { elevation } from './grades.ts'
import { wreck } from './overboard'
import './empire.css'

function models() {
  const driver = car('#ffffff', true)
  batch(driver.body)
  const kit = coachwork(driver.body)
  const tag = canvas(256, 56),
    tagTexture = texture(tag)
  const badge = new T.Sprite(new T.SpriteMaterial({ map: tagTexture, depthWrite: false }))
  badge.position.y = 2.55
  badge.scale.set(2.7, 0.59, 1)
  driver.root.add(badge)
  const bay = new T.Group()
  const shell = new T.MeshStandardMaterial({ color: 0x172332, metalness: 0.42 })
  const trim = new T.MeshBasicMaterial()
  const block = new T.BoxGeometry()
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const panel = new T.Mesh(block, mat)
    panel.scale.set(w, h, d)
    panel.position.set(x, y, z)
    bay.add(panel)
  }
  for (const s of [-1, 1]) {
    box(shell, s * 7, 3, 0, 0.65, 6, 16)
    box(trim, s * 6.63, 3, 7.91, 0.28, 6, 0.2)
    box(trim, s * 5, 0.08, 0, 0.17, 0.06, 16)
  }
  box(shell, 0, 6, 0, 14.6, 0.42, 16)
  for (let i = -6; i <= 6; i += 3) box(trim, 0, 5.7, i, 13.5, 0.08, 0.24)
  const ctx = canvas(512, 96),
    map = texture(ctx)
  const sign = new T.Mesh(new T.PlaneGeometry(12, 2.25), new T.MeshBasicMaterial({ map }))
  sign.position.set(0, 6.7, 8.1)
  batch(bay)
  bay.add(sign)
  scene.add(bay, driver.root)
  return {
    bay,
    rival: driver.root,
    style(id: number, name: string) {
      const team = crews[id]
      tag.fillStyle = '#081325'
      tag.fillRect(0, 0, 256, 56)
      tag.fillStyle = team.color
      tag.fillRect(0, 50, 256, 6)
      tag.font = 'bold italic 31px sans-serif'
      tag.textAlign = 'center'
      tag.fillText(name.toUpperCase(), 128, 36)
      tagTexture.needsUpdate = true
      driver.paint.color.set(cars[prizeBase + id].color)
      kit.fit(prizeBase + id, driver.paint.color)
      trim.color.set(team.color)
      ctx.fillStyle = '#071320'
      ctx.fillRect(0, 0, 512, 96)
      ctx.fillStyle = team.color
      ctx.font = 'italic bold 44px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(team.den.toUpperCase(), 256, 64)
      map.needsUpdate = true
    },
  }
}
const element = (id: string) => document.getElementById(id)!
const hub = element('empire') as HTMLDialogElement
const cash = (n: number) => n.toLocaleString('en-US') + ' CR'
const heading = (id: number) => worlds[id].name
export function underground(
  launch: (map: number, stage: number, hard: boolean, roam: boolean) => void,
  back: () => void,
  exit: () => void,
  tune: () => void,
  ping: (perfect: boolean) => void,
) {
  let page = 0,
    map = 0,
    stake = false,
    collect = false,
    limit = 0,
    split = '',
    report = '',
    model: ReturnType<typeof models> | undefined
  let session: T.Vector3[] | undefined
  const active = () => !!session && session === e.route && e.stage === map * 2

  const button = (id: string, fn: () => void) => {
    const b = document.getElementById(id)
    if (b) b.onclick = fn
  }
  function draw() {
    const team = crews[page],
      last = team.maps.at(-1)!,
      unlocked = garage.crewTimes[last] > 0,
      claimed = garage.owned.includes(prizeBase + page)
    const available = accessible(garage.crewTimes, map),
      c = contract(map)
    const won = garage.crewTimes[map] > 0
    const amount = award(map, !won, false, 0)
    hub.style.setProperty('--crew', team.color)
    hub.innerHTML = `<div class="crewHead"><div><small>RIFTORQUE &nbsp; / &nbsp; ${garage.crewTimes.filter(Boolean).length} OF ${worlds.length} WON</small><h2>${garage.crewTimes.every(Boolean) ? 'EMPIRE CHAMPION' : 'UNDERGROUND'}</h2></div><strong>${cash(garage.credits)}</strong><button id="crewBack" aria-label="Back">×</button></div>
  <nav>${crews.map((t, i) => `<button data-team="${i}" aria-pressed="${page === i}">${t.name}</button>`).join('')}</nav>
  ${report ? `<div id="crewReport" role="status">${report}</div>` : ''}
  <div class="crewBody"><section>${team.maps.map((m, i) => `<button data-map="${m}" aria-pressed="${map === m}"><span>${i === team.maps.length - 1 ? 'BOSS' : '0' + (i + 1)} / ${team.drivers[i]}</span>${heading(m)}<b>${garage.crewTimes[m] ? '✓' : accessible(garage.crewTimes, m) ? '›' : '–'}</b></button>`).join('')}</section>
  <article><small>${c.boss ? 'BOSS DUEL' : 'STREET DUEL'} &nbsp; / &nbsp; ${team.skill}</small>
  <h3>${c.driver} <span>vs you</span></h3>
  <p>${!available ? 'Beat ' + heading(c.previous) + ' first.' : !owned(map) ? 'Buy permanent access to this world with earned credits.' : (won ? 'Best ' + garage.crewTimes[map].toFixed(2) + 's · ' : '') + 'Draft for 1.1s then pull out to boost. +100 CR for a clean pass on victory.'}</p>
  ${
    !available
      ? ''
      : !owned(map)
        ? `<button id="buyCrewMap" ${garage.credits < worlds[map].cost ? 'disabled' : ''}>Buy ${heading(map)} · ${cash(worlds[map].cost)}</button>`
        : `
  <button id="crewRace">Free entry · Win ${cash(amount)}</button>
  <button id="crewStake" ${garage.credits < c.fee ? 'disabled' : ''}>Stake ${cash(c.fee)} · Win ${cash(amount + 3 * c.fee)}</button>
  <p>Stakes use earned credits. The rival is 12% faster. Leaving or restarting forfeits the stake.</p>`
  }
  </article></div><div class="crewFoot"><span>${cars[prizeBase + page].name} · ${claimed ? 'In your garage' : unlocked ? team.den : 'Defeat ' + team.drivers.at(-1) + ' for the garage key'}</span>
  ${claimed ? `<button id="crewEquip" ${garage.selected === prizeBase + page ? 'disabled' : ''}>${garage.selected === prizeBase + page ? 'Equipped' : 'Equip'}</button>` : unlocked ? '<button id="crewBay">Find garage</button>' : ''}
  ${report ? '<button id="crewExit">Free drive</button>' : ''}</div>`
    hub.querySelectorAll<HTMLElement>('[data-team]').forEach(
      (b) =>
        (b.onclick = () => {
          page = Number(b.dataset.team)
          const t = crews[page].maps
          map = t.find((m) => !garage.crewTimes[m]) ?? t.at(-1)!
          report = ''
          draw()
        }),
    )
    hub.querySelectorAll<HTMLElement>('[data-map]').forEach(
      (b) =>
        (b.onclick = () => {
          map = Number(b.dataset.map)
          report = ''
          draw()
        }),
    )
    button('crewBack', close)
    button('crewExit', () => {
      hub.close()
      exit()
    })
    button('buyCrewMap', () => {
      if (buyWorld(map)) draw()
    })
    button('crewRace', () => go(false, false))
    button('crewStake', () => go(true, false))
    button('crewBay', () => {
      map = last
      go(false, true)
    })
    button('crewEquip', () => {
      if (equip(prizeBase + page)) {
        tune()
        draw()
      }
    })
    hub.scrollTop = 0
  }
  let resultScreen = false
  function close() {
    hub.close()
    if (resultScreen) exit()
    else back()
  }
  hub.oncancel = (ev) => {
    ev.preventDefault()
    close()
  }
  function open() {
    if (active()) return
    resultScreen = false
    report = ''
    const team = crews[page]
    map = team.maps.find((m) => !garage.crewTimes[m]) ?? team.maps.at(-1)!
    draw()
    hub.showModal()
  }
  let length = 0,
    duel = contract(0)
  function go(paid: boolean, bay: boolean) {
    const c = contract(map)
    if (!owned(map) || !accessible(garage.crewTimes, map) || active()) return
    if (bay && (!c.boss || !garage.crewTimes[map] || garage.owned.includes(c.prize))) return
    if (paid) {
      if (garage.credits < c.fee) return
      earn(-c.fee)
    }
    hub.close()
    launch(map, map * 2, false, false)
    session = e.route
    collect = bay
    stake = paid

    split = ''
    model ??= models()
    duel = c
    model.style(page, c.driver)
    model.bay.visible = bay
    model.rival.visible = !bay
    if (bay) {
      model.bay.position.set(0, 0, 310)
      e.route.length = 0
      return
    }
    length = map
      ? routeFor(map).reduce((n, p, i, a) => (i ? n + p.distanceTo(a[i - 1]) : 0), 0) *
        (1 - 0.5 / e.route.length)
      : 940
    limit = e.route.length
    const line = map ? routeFor(map) : [new T.Vector3(2.55, 0, 1360), e.route[limit - 1]]
    gridOpponent(model.rival, map, paid, line, e.route)
  }
  function hide() {
    delete element('stageInfo').dataset.duel
    stopOpponent()
    session = undefined
    if (model) model.bay.visible = model.rival.visible = false
  }
  function finish(reason: string) {
    const c = contract(map)
    const pass = opponent.wake.clean
    hide()
    if (reason) {
      report = reason + (stake ? ' · Lost ' + cash(c.fee) : ' · No entry fee')
    } else if (collect) {
      if (!garage.owned.includes(c.prize)) garage.owned.push(c.prize)
      earn(0)
      report = c.team.den + ' opened · ' + cars[c.prize].name + ' unlocked'
    } else {
      const previous = garage.crewTimes[map]
      const reward = award(map, !previous, stake, e.perfect) + (pass ? 100 : 0)
      garage.crewTimes[map] = previous ? Math.min(previous, e.time) : e.time
      const finalBonus = !previous && garage.crewTimes.every(Boolean) ? 5000 : 0
      earn(reward + finalBonus)
      report = 'Victory · ' + e.time.toFixed(2) + 's · ' + e.perfect + ' perfect · +' + cash(reward)
      if (pass) report += ' · Clean pass'
      if (c.boss && !garage.owned.includes(c.prize)) report += ' · Garage key won'
      if (finalBonus) report += ' · Empire champion +5,000 CR'
      if (!c.boss) map = c.team.maps[c.rank + 1]
    }
    e.stage = -1
    e.route = []
    e.show = 0
    resultScreen = true
    draw()
    hub.showModal()
    return true
  }
  function tick(dt: number) {
    if (!active()) {
      if (session) hide()
      return false
    }
    const p = player.root.position
    if (state.damage >= 100 || wreck.active || e.busted)
      return finish(e.busted ? 'Busted' : 'Vehicle lost')
    if (collect) {
      if (Math.abs(p.x) < 6 && Math.abs(p.z - 310) < 7 && p.y < 3) return finish('')
      return false
    }
    if (!e.started) e.started = keys.has('KeyW') || Math.abs(state.speed) > 1 || state.flying
    if (!e.started) return false
    e.time += dt
    const progress = opponent.progress
    if (progress >= 1) return finish(contract(map).driver + ' finished first')
    const gate = e.route[e.index]
    if (Math.hypot(p.x - gate.x, p.z - gate.z) < 12 && Math.abs(p.y - elevation(map, gate.x)) < 5) {
      const from = e.route[e.index - 1] ?? e.previous,
        to = e.route[e.index + 1] ?? gate
      const dx = to.x - from.x,
        dz = to.z - from.z
      const clean = Math.abs((p.x - gate.x) * dz - (p.z - gate.z) * dx) < 4 * Math.hypot(dx, dz)
      if (clean) {
        state.fuel = Math.min(100, state.fuel + 22)
        e.perfect++
      }
      e.index++
      ping(clean)
      if (e.index === limit) return finish('')
      const fraction = map ? (e.index - 0.5) / (limit - 0.5) : e.index / limit
      const gap = Math.round((fraction - progress) * length)
      split = (gap >= 0 ? 'Lead ' : 'Behind ') + Math.abs(gap) + ' m'
    }
    return false
  }
  function paint() {
    if (!active()) return
    const c = duel,
      p = player.root.position
    const bar = element('stageInfo')
    if (collect) {
      bar.textContent =
        c.team.den +
        ' • Enter the lit bay\n' +
        Math.round(Math.hypot(p.x, p.z - 310)) +
        ' m ' +
        (p.z < 310 ? '• Turn back' : '')
      return
    }
    const progress = opponent.progress,
      w = opponent.wake
    const draft = opponent.hit
      ? 'Contact'
      : w.boost
        ? 'SLIPSTREAM ' + w.boost.toFixed(1) + 's'
        : w.ready
          ? 'PULL OUT NOW'
          : w.charge
            ? 'DRAFT ' + Math.round(w.charge * 100) + '%'
            : w.clean
              ? 'Clean pass +100'
              : ''
    const target = e.route[e.index]
    const status = opponent.hit
      ? 'hit'
      : w.boost
        ? 'boost'
        : w.ready
          ? 'ready'
          : w.charge
            ? 'draft'
            : 'race'
    if (bar.dataset.duel !== status) bar.dataset.duel = status
    const distance = Math.round(Math.hypot(p.x - target.x, p.z - target.z))
    bar.textContent =
      c.driver +
      ' ' +
      Math.floor(100 * progress) +
      '% · ' +
      (e.started ? e.time.toFixed(1) + 's' : 'Hold gas') +
      '\n' +
      (e.index + 1) +
      '/' +
      limit +
      ' · ' +
      distance +
      ' m · ' +
      (draft || split || (stake ? 'Staked' : 'Free entry'))
  }
  return {
    open,
    hub,
    active,
    tick,
    paint,
    quit: () => {
      if (active()) return finish('Retired')
      return false
    },
  }
}
