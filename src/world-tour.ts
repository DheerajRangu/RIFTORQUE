import {weatherPanel} from './weather-panel'
import { trainLive, trainPosition } from './train-rules'
import { sideRoads, riverBank, trainX, stormX } from './basin-map'
import { basinEntry, circuit, guide, lengthM, sights } from './basin-loop'
import { activeRun, vault, startRun, settleRun, clearRun, runLabel, runPay, routeSlot } from './vault'
import { basin } from './ember'
import { bounty, discoveries } from './discoveries'
import { trialHint, surveyed, trial } from './trials'
import { closestRing, ringCount } from './outlands'
import { regions, themeFor } from './realms'
import { garage, earn } from './garage'
import {
  expedition as e,
  worlds,
  jobs,
  required,
  maxTime,
  buyWorld,
  openStage,
  bankStage,
  champion,
  legend,
  owned,
  routeFor,
  linkFor,
  modPrice,
  buyMod,
  advanced,
} from './league'
import { destruction } from './demolition'
import { crime } from './pursuit'
import { keys, state } from './drive'
import { player, cam } from './scene'
import { Vector3 } from 'three'

const hub = document.getElementById('worlds') as HTMLDialogElement
const bar = document.getElementById('stageInfo')!
const direction = document.getElementById('compass')!
const position = new Vector3()
const pointer = new Vector3()
const count = () => garage.times.filter(Boolean).length
const cash = () => garage.credits.toLocaleString('en-US') + ' CR'
const best = (id: number) => (garage.times[id] ? garage.times[id].toFixed(2) + ' s' : 'No time yet')
const icon = (id: number) => String(id + 1).padStart(2, '0')
const poster = (id: number) => {
  const m = themeFor(id)
  if (m) {
    const line = routeFor(id)
      .filter((_, i) => i % 5 === 0)
      .map((p) => (164 + p.x * 0.096).toFixed(1) + ',' + (61 + p.z * 0.096).toFixed(1))
      .join(' ')
    return `<svg viewBox="0 0 250 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="tone${id}" x2="1" y2=".5"><stop stop-color="${m.sky}"/><stop offset="1" stop-color="${m.horizon}"/></linearGradient></defs>
      <rect width="250" height="126" fill="url(#tone${id})"/>
      <circle cx="47" cy="41" r="25" fill="${m.ink}"/>
      <path fill="${m.stone}" opacity=".7" d="M0 62L36 43L81 81L145 60L250 85V126H0Z"/>
      <path fill="none" stroke="#10192a85" stroke-width="9" d="M${line}Z"/>
      <path fill="none" stroke="white" stroke-width="3" d="M${line}Z"/></svg>`
  }
  const sky = ['#325a77', '#d85e42', '#163e72'][id]
  const hill = ['#172d46', '#7b3733', '#496ba1'][id]
  const landscape = [
    '<path d="M0 86H19V38H37V72H49V54H66V83H82V14L109 7V76H128V47H139V65H160V43H175V78H193V25H217V91H250V126H0Z"/>',
    '<path d="M0 54L42 40L49 66L72 70L83 53L110 53L116 92L143 88L162 54L173 52L176 22L209 20L220 64L250 58V126H0Z"/>',
    '<path d="M0 74L51 21L90 64L127 39L142 58L180 6L250 75V126H0Z"/><path fill="#d2edfb" d="M20 53L51 21L73 45L53 37L44 46L39 41ZM160 34L180 6L213 39L183 27L172 33L176 22Z"/>',
  ][id]
  return (
    '<svg viewBox="0 0 250 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="250" height="126" fill="' +
    sky +
    '"/><circle cx="139" cy="53" r="39" fill="' +
    worlds[id].ink +
    '"/><g fill="' +
    hill +
    '">' +
    landscape +
    '</g><path fill="#091925" d="M0 74L90 97L134 81L206 88L250 60V126H0Z"/><path fill="none" stroke="' +
    worlds[id].ink +
    '" stroke-width="4" d="M155 89Q52 97 131 111T102 138"/></svg>'
  )
}
export function worldTour(
  launch: (map: number, id: number, hard: boolean, roam: boolean) => void,
  resume: () => void,
  ping: (perfect: boolean) => void,
) {
  let page = 0,
    hard = false,
    confirm = -1
  const click = (id: string, fn: () => void) => {
    document.getElementById(id)!.onclick = fn
  }
  let returnToDrive = -1
  function close() {
    if (returnToDrive >= 0) return go(returnToDrive, -1)
    hub.close()
    resume()
  }
  function heading(title: string) {
    return (
      '<header><div><small>RIFTORQUE &nbsp; / &nbsp; ' +
      count() +
      ' OF ' +
      jobs.length +
      '</small><h2>' +
      title +
      '</h2></div><b>' +
      cash() +
      '</b><button id="worldBack" aria-label="Close">×</button></header>'
    )
  }
  function open(map = e.map, workshop = false) {
    page = map
    confirm = -1
    if (!hub.open) hub.showModal()
    hub.scrollTop = 0
    if (workshop) mods()
    else draw()
  }
  function mods() {
    hub.innerHTML =
      heading('Workshop') +
      '<div class="modGrid">' +
      advanced
        .map(([name, desc], i) => {
          const n = garage.mods[i],
            price = modPrice(i)
          return (
            '<button id="mod' +
            i +
            '" ' +
            (!price || price > garage.credits ? 'disabled' : '') +
            '><b>' +
            name +
            ' &nbsp; ' +
            n +
            '/3</b><span>' +
            desc +
            '</span><strong>' +
            (price ? price + ' CR' : 'MAX') +
            '</strong></button>'
          )
        })
        .join('') +
      '</div><footer><button id="allWorlds">‹ &nbsp; World Tour</button><span>Shared across all four cars</span></footer>'
    click('worldBack', close)
    click('allWorlds', draw)
    advanced.forEach((_, i) =>
      click('mod' + i, () => {
        buyMod(i)
        mods()
      }),
    )
  }
  function draw() {
    const vaultMap = page || (owned(1) ? 1 : 3)
    const region = Math.floor(page / 3)
    const tabs = regions
      .map(
        (name, i) =>
          '<button id="region' +
          i +
          '" aria-pressed="' +
          (i === region) +
          '">' +
          name +
          '<small>' +
          garage.times.slice(i * 6, i * 6 + 6).filter(Boolean).length +
          '/6</small></button>',
      )
      .join('')
    const w = worlds[page],
      own = owned(page)
    const unlocked = champion()
    const deficit = w.cost - garage.credits
    hub.style.setProperty('--accent', w.ink)
    hub.innerHTML =
      heading(legend() ? 'World legend' : unlocked ? 'World champion' : 'World Tour') +
      '<div class="regions" role="group" aria-label="Regions">' +
      tabs +
      '</div>' +
      '<nav>' +
      worlds
        .map((m, i) =>
          Math.floor(i / 3) !== region
            ? ''
            : '<button id="world' +
              i +
              '" aria-pressed="' +
              (i === page) +
              '" style="--ink:' +
              m.ink +
              '">' +
              poster(i) +
              '<div><small>' +
              icon(i) +
              ' &nbsp; ' +
              (owned(i) ? m.tag : m.cost + ' CR') +
              '</small><b>' +
              m.name +
              '</b></div></button>',
        )
        .join('') +
      '</nav>' +
      '<section><div><p>' +
      w.note +
      '<span class="trialName">' +
      discoveries[page][0] +
      (surveyed(page) ? ' ✓' : ' · +' + bounty + ' CR') +
      '</span>' +
      discoveries[page][1] +
      (page >= 3 && own
        ? '<span class="ringCount">Free flight · Gold rings ' + ringCount(page) + '/3</span>'
        : '') +
      '</p><button class="go" id="travelWorld" ' +
      (!own && deficit > 0 ? 'disabled' : '') +
      '>' +
      (own
        ? page === 1 && guide.active
          ? 'Resume drive'
          : 'Play · Free drive &nbsp; ↗'
        : deficit > 0
          ? 'Need ' + deficit + ' more CR'
          : confirm === page
            ? 'Confirm &nbsp; −' + w.cost + ' CR'
            : 'Unlock &nbsp; ' + w.cost + ' CR') +
      '</button>' +
      (page === 1 && own
        ? '<div class="basinChoices"><button id="exploreBasin">Basin map</button><button id="basinRun">★ Canyon escape</button></div>'
        : '') +
      '</div><div>' +
      (owned(vaultMap)
        ? '<button id="vaultRun"><b>Vault Run' +
          (page ? '' : ' · ' + worlds[vaultMap].name) +
          '</b><span>' +
          runPay(vaultMap, false) +
          '–' +
          runPay(vaultMap, true) +
          ' CR &nbsp; ↗</span></button>'
        : '') +
      [page * 2, page * 2 + 1]
        .map((id) => {
          const j = jobs[id],
            ok = openStage(id)
          return (
            '<button class="job" id="stage' +
            id +
            '" ' +
            (!ok ? 'disabled' : '') +
            '><b>' +
            (garage.times[id] ? (garage.times[id] <= j.gold ? '★ ' : '✓ ') : '') +
            j.name +
            '</b><strong>' +
            (ok
              ? '+' + ((garage.times[id] ? Math.round(j.pay * 0.36) : j.pay) + (hard ? 250 : 0)) + ' CR'
              : 'Locked') +
            '</strong><span>' +
            (ok
              ? (garage.times[id] ? best(id) + '  ·  ' : '') + j.goal
              : !own
                ? 'Unlock this map with earned credits.'
                : 'Clear ' + jobs[id - 1].name + ' first.') +
            '</span></button>'
          )
        })
        .join('') +
      '</div></section><footer><button id="tune">Workshop &nbsp; →</button>' +
      (unlocked
        ? '<button id="hardMode">' + (hard ? 'Elite • On' : 'Elite • Off') + '</button>'
        : '<span>Clear Origins for Comet and Elite mode.</span>') +
      '</footer><small class="caution">Travel ends your current run. ' +
      (legend() ? 'Supernova paint unlocked.' : 'All 30 wins earn Supernova paint and 3,000 CR.') +
      '</small>'
    click('worldBack', close)
    click('tune', mods)
    if (unlocked)
      click('hardMode', () => {
        hard = !hard
        draw()
      })
    regions.forEach((_, i) => click('region' + i, () => open(i * 3)))
    for (let i = region * 3; i < region * 3 + 3; i++) click('world' + i, () => open(i))
    if (owned(vaultMap))
      click('vaultRun', () => {
        page = vaultMap
        brief()
      })
    if (page === 1 && own) click('exploreBasin', basinMap)
    if (page === 1 && own)
      click('basinRun', () => {
        go(1, -1, false)
        basin.hunt = true
      })
    weatherPanel(hub,page)
    click('travelWorld', () => {
      if (!own) {
        if (confirm !== page) {
          confirm = page
          draw()
          return
        }
        if (buyWorld(page)) ping(true)
        confirm = -1
        draw()
        return
      }
      if (page === 1 && guide.active) close()
      else go(page, -1)
    })
    for (const id of [page * 2, page * 2 + 1]) click('stage' + id, () => go(page, id))
  }
  function basinMap() {
    const line = (points: typeof riverBank, color: string, width: number) =>
      '<polyline fill="none" stroke="' +
      color +
      '" stroke-width="' +
      width +
      '" points="' +
      points.map((q) => Math.round(q.x) + ',' + Math.round(q.z)).join(' ') +
      '"/>'
    page = 1
    const live = guide.active
    const car = live ? player.root.position : basinEntry
    const engine = live ? trainPosition(basin.time) : trainX(basinEntry.time)
    const front = stormX(live ? basin.weather : basinEntry.weather)
    hub.style.setProperty('--accent', worlds[1].ink)
    hub.innerHTML =
      heading('Ember Basin') +
      `<div class="basinAtlas"><svg viewBox="-570 -532 1200 1120" role="img" aria-label="Ember Basin loop. Your position is the white arrow.">
        <rect x="${front - 86}" y="-540" width="172" height="1160" fill="#ef853c" opacity=".22"/>
        ${line(riverBank, '#408696', 66)}
        ${[routeFor(1), linkFor(1), ...sideRoads].map((l) => line(l, '#bd9073', 14)).join('')}
        ${line([...circuit, circuit[0]], '#72ffdc', 17)}
        <path d="M-180 333H490" stroke="#d7b7a4" stroke-dasharray="18 9" stroke-width="10"/>
        ${engine > -180 && engine < 596 ? '<path d="M' + Math.max(engine - 106, -180) + ' 333 H' + Math.min(490, engine) + '" stroke="#ffaf47" stroke-width="22"/>' : ''}
        ${sights
          .map(({ point: q }, i) => {
            const dx = [-52, 0, -95][i],
              dz = [-149, 112, -60][i]
            return `<g transform="translate(${q.x} ${q.z})">
            <path d="M0 0L${dx} ${dz}" stroke="#fff" stroke-width="7"/>
            <circle r="19" fill="#fff"/>
            <circle cx="${dx}" cy="${dz}" r="53" fill="${live && guide.visited.has(i) ? '#72ffdc' : '#ffd197'}"/>
            <text x="${dx}" y="${dz + 25}" fill="#152431" font-size="76" text-anchor="middle">${i + 1}</text>
          </g>`
          })
          .join('')}
        <path transform="translate(${car.x} ${car.z}) rotate(${(-(live ? state.yaw : basinEntry.yaw) * 180) / Math.PI})" d="M0 -54 L39 37 L0 22 L-39 37Z" fill="white" stroke="#102932" stroke-width="10" stroke-linejoin="round"/>
      </svg><div><small>${(lengthM / 1000).toFixed(2)} KM LOOP &nbsp; / &nbsp; ${live ? guide.visited.size + ' OF 3 VISITED' : 'FREE DRIVE'}</small>
      ${sights.map(({ name, detail }, i) => `<div class="basinStop"><strong>${i + 1} &nbsp; ${name} ${live && guide.visited.has(i) ? '✓' : ''}</strong><span>${detail}</span></div>`).join('')}
      </div></div>
      <footer><button id="basinBack">‹ Maps</button>
      ${live ? '<button id="basinGuide" aria-pressed="' + guide.visible + '">' + (guide.visible ? 'Hide route' : 'Show route') + '</button>' : ''}
      <button class="go" id="basinDrive">${live ? 'Resume drive' : 'Free drive ↗'}</button></footer>`
    if (!hub.open) hub.showModal()
    hub.scrollTop = 0
    click('worldBack', close)
    click('basinBack', draw)
    if (live)
      click('basinGuide', () => {
        guide.visible = !guide.visible
        basinMap()
      })
    click('basinDrive', () => (live ? close() : go(1, -1)))
  }
  function launchRun(map: number) {
    if (!map || !owned(map)) return
    go(map, -1, false)
    trial.enabled = false
    startRun(map, routeFor(map))
  }
  function brief() {
    const map = page
    const times = (sky: boolean) => {
      const t = garage.vaultTimes[routeSlot(map, sky)]
      return t ? 'Best ' + t.toFixed(2) + ' s' : 'No time yet'
    }
    hub.innerHTML =
      heading('Vault Run') +
      '<div class="vaultBrief"><small>' +
      worlds[map].name +
      ' &nbsp; / &nbsp; ' +
      garage.vaultClears +
      ' deliveries</small>' +
      '<p>Drive ' +
      (map === 1 ? 'under the train' : 'toward the gold courier') +
      '. Tap <strong>Pulse</strong> within 37 m to grab the case. Drive through the blue arch, then choose your exit.</p>' +
      '<div class="vaultPaths">' +
      [false, true]
        .map(
          (sky) =>
            '<div><small>' +
            times(sky) +
            '</small><b>' +
            (sky ? 'Double · ' : 'Bank · ') +
            runPay(map, sky) +
            ' CR</b><p>' +
            (sky
              ? 'Fly at 42 m. Survive five stars and clear three rings.'
              : 'Drive through the green gate to secure the payout.') +
            '</p></div>',
        )
        .join('') +
      '</div>' +
      '<p>Pulse breaks the hunter’s lock. At 75% lock, tap HACK to turn it against patrols. Drift to charge Pulse. Your first air delivery unlocks Wildfire paint.</p></div>' +
      '<footer><button id="routesBack">‹ Maps</button><button class="go" id="runStart">Start run &nbsp; ↗</button></footer>'
    hub.scrollTop = 0
    click('worldBack', close)
    click('routesBack', draw)
    click('runStart', () => launchRun(map))
  }
  function runResult() {
    const map = vault.map,
      route = vault.sky ? 'Air' : 'Road',
      reason = vault.reason,
      seconds = vault.time,
      breaks = vault.breaks,
      hacks = vault.hacks
    returnToDrive = map
    const win = settleRun(garage, earn)
    clearRun()
    hub.innerHTML =
      heading(win ? 'Cargo delivered' : reason) +
      '<div class="leagueResult"><small>' +
      worlds[map].name +
      ' &nbsp; / &nbsp; VAULT RUN</small><h2>' +
      (win ? '+' + win.reward + ' CR' : 'Cargo lost') +
      '</h2><p>' +
      seconds.toFixed(2) +
      ' s · ' +
      breaks +
      ' locks broken · ' +
      hacks +
      ' hijacks' +
      (win ? ' · ' + route + (win.best ? ' record' : ' delivery') : '') +
      '</p><p>' +
      (win?.unlocked
        ? 'Wildfire paint unlocked · choose Paint in the pit stop.'
        : win
          ? 'Deliveries complete · ' + garage.vaultClears
          : 'Use Pulse to repel patrols and interrupt the hunter.') +
      '</p></div>' +
      '<footer><button id="runMaps">Maps</button><button id="runFree">Free drive</button><button class="go" id="runAgain">Run again</button></footer>'
    click('worldBack', () => go(map, -1))
    click('runFree', () => go(map, -1))
    click('runMaps', () => open(map))
    click('runAgain', () => launchRun(map))
    if (!hub.open) hub.showModal()
    hub.scrollTop = 0
  }
  function go(map: number, id: number, roam = map === 1 && id < 0) {
    if (!owned(map) || (id >= 0 && !openStage(id))) return
    returnToDrive = -1
    hub.close()
    launch(map, id, id >= 0 && hard, roam)
  }
  function result(reason: string) {
    const id = e.stage,
      job = jobs[id]
    const win = reason ? '' : bankStage()
    const next = id + 1
    const nextMap =
      next < jobs.length
        ? Math.floor(next / 2)
        : Math.max(0, Math.floor(garage.times.findIndex((t) => !t) / 2))
    const advance = win && !win.master && openStage(next) && next % 6 !== 0
    e.stage = -1
    e.route = []
    hard = e.hard
    hub.innerHTML =
      heading(
        win
          ? win.master
            ? 'World legend'
            : win.crown
              ? 'World champion'
              : job.name + ' cleared'
          : reason,
      ) +
      '<div class="leagueResult"><small>' +
      (win ? (win.best ? 'PERSONAL BEST' : 'RUN COMPLETE') : 'TRY AGAIN') +
      '</small><h2>' +
      e.time.toFixed(2) +
      ' s &nbsp; ' +
      (win ? '+' + win.credits + ' CR' : '') +
      '</h2><p>' +
      e.index +
      ' / ' +
      job.count +
      ' gates &nbsp; • &nbsp; ' +
      e.perfect +
      ' perfect &nbsp; • &nbsp; Gold ' +
      job.gold +
      ' s</p><p>' +
      (win
        ? win.master
          ? 'All 30 races won! Supernova paint and a 3,000 CR bonus are yours.'
          : win.crown
            ? 'Origins complete! Comet paint and Elite mode are yours.'
            : advance
              ? 'Next up · ' + jobs[next].name
              : next >= jobs.length
                ? 'Explore other regions or try for gold.'
                : 'Next stop · ' +
                  worlds[nextMap].name +
                  (owned(nextMap) ? '' : ' • Unlock with driving credits.')
        : job.goal) +
      '</p></div><footer><button id="again">Retry</button><button id="worldFree">Free drive</button><button class="go" id="moreMaps">' +
      (advance ? 'Next race ↗' : 'World Tour') +
      '</button></footer>'
    click('worldBack', close)
    click('again', () => go(Math.floor(id / 2), id))
    click('worldFree', () => go(Math.floor(id / 2), -1))
    click('moreMaps', () =>
      advance ? go(Math.floor(next / 2), next) : open(win && !win.master ? nextMap : Math.floor(id / 2)),
    )
    if (!hub.open) hub.showModal()
    hub.scrollTop = 0
  }
  hub.oncancel = (ev) => {
    ev.preventDefault()
    close()
  }
  function tick(dt: number) {
    e.show = Math.max(0, e.show - dt)
    if (vault.phase === 'won' || vault.phase === 'lost') {
      runResult()
      return true
    }
    if (e.stage < 0) return false
    const job = jobs[e.stage],
      p = player.root.position
    if (
      !e.started &&
      (keys.has('KeyW') || Math.abs(state.speed) > 1 || state.flying || destruction.towers || e.broken)
    ) {
      e.started = true
      if (job.heat || e.hard) crime(job.heat + (e.hard ? 140 : 0), 0)
    }
    if (!e.started) return false
    e.time += dt
    const target = e.route[e.index]
    if (!e.map) e.broken = destruction.towers
    if (e.time > maxTime() || state.damage >= 100 || e.busted) {
      result(e.busted ? 'Busted' : state.damage >= 100 ? 'Car wrecked' : 'Time expired')
      return true
    }
    if (target) {
      const dist = Math.hypot(p.x - target.x, p.z - target.z)
      if (dist < 12 && p.y < 8) {
        const a = e.route[e.index - 1] ?? e.previous
        const b = e.route[e.index + 1] ?? target
        const dx = b.x - a.x,
          dz = b.z - a.z
        const offset =
          Math.abs((p.x - target.x) * dz - (p.z - target.z) * dx) / Math.max(0.1, Math.hypot(dx, dz))
        const clean = offset < 4
        e.chain = clean ? e.chain + 1 : 0
        if (clean) {
          e.perfect++
          state.fuel = Math.min(100, state.fuel + 22)
          if (e.chain % 3 === 0) {
            state.damage = Math.max(0, state.damage - 14)
            e.time = Math.max(0.01, e.time - 1.5)
          }
        }
        e.message =
          e.chain && e.chain % 3 === 0
            ? 'Triple • −1.5 s + hull'
            : clean
              ? 'Perfect • +20 CR on finish'
              : 'Gate cleared'
        e.show = 1.12
        ping(clean)
        e.index++
      }
    }
    if (e.index === job.count && e.broken >= required(e.stage)) {
      result('')
      return true
    }
    return false
  }
  function paint() {
    const stage = e.stage
    const active = stage >= 0
    document.body.classList.toggle('onTour', active)
    document.body.classList.toggle('away', !!e.map)
    bar.hidden = !active && !(e.map && e.show)
    direction.hidden = true
    if (activeRun()) {
      bar.hidden = false
      const p = player.root.position
      const label = runLabel(p)
      bar.textContent = label + (basin.hold && !label.includes('\n') ? '\n' + basin.notice : '')
      position.copy(vault.target).sub(p)
      cam.getWorldDirection(pointer)
      const theta = Math.atan2(position.x, -position.z) - Math.atan2(pointer.x, -pointer.z)
      direction.hidden = Math.abs(Math.atan2(Math.sin(theta), Math.cos(theta))) < 0.5
      direction.style.transform = 'rotate(' + theta + 'rad)'
      return
    }
    if (trainLive()) {
      bar.hidden = true
      return
    }
    if (!active) {
      if (e.map === 1 && (basin.hold > 0 || (basin.hunt && !basin.started))) {
        bar.hidden = false
        bar.textContent = basin.hold ? basin.notice : 'Hold gas · escape five stars'
        return
      }
      const ring =
        e.map >= 3 && state.flying && state.target && !e.show && !state.folded
          ? closestRing(player.root.position)
          : undefined
      const awayFromTrial =
        guide.active &&
        guide.visible &&
        trial.sites.every((site) => site.p.distanceToSquared(player.root.position) > 160 ** 2)
      const hint =
        e.map === 1 && (basin.road || awayFromTrial) && !trial.hold ? '' : trialHint(player.root.position)
      if (hint && (trial.hold || (!e.show && (!ring || [6, 9, 11, 12].includes(e.map))))) {
        bar.hidden = false
        bar.textContent = hint
      } else if (ring) {
        bar.hidden = false
        bar.textContent =
          'Gold ring · ' +
          Math.round(player.root.position.distanceTo(ring)) +
          ' m  /  ALT ' +
          ring.y +
          ' m'
      } else if (!bar.hidden) bar.textContent = e.message
      else if (guide.active && guide.visible) {
        bar.hidden = false
        const rejoin = guide.offset > 24
        bar.textContent =
          guide.celebration > 0
            ? 'All three landmarks visited ✓'
            : rejoin
              ? 'Back to loop · ' + Math.round(guide.offset) + ' m'
              : sights[guide.next].name + ' · ' + Math.round(guide.remaining) + ' m'
        if (rejoin) {
          position.copy(circuit[guide.index]).sub(player.root.position)
          cam.getWorldDirection(pointer)
          direction.hidden = false
          direction.style.transform =
            'rotate(' + (Math.atan2(position.x, -position.z) - Math.atan2(pointer.x, -pointer.z)) + 'rad)'
        }
      }
      return
    }
    const goal = required(stage),
      dest = e.route[e.index]
    const p = player.root.position
    const distance = dest ? Math.round(Math.hypot(dest.x - p.x, dest.z - p.z)) : 0
    const mission = goal
      ? ' · ' + (e.map ? 'Cells ' : 'Towers ') + Math.min(goal, e.broken) + '/' + goal
      : ''
    bar.textContent =
      (e.started
        ? (maxTime() - e.time).toFixed(1) + 's  ·  ' + e.index + '/' + e.route.length + mission
        : 'Hold gas to start') +
      '\n' +
      (e.show
        ? e.message
        : !dest
          ? 'Use Pulse near ' + (e.map ? 'orange cells' : 'towers')
          : distance + ' m  /  ' + jobs[stage].name)
    if (dest) {
      position.copy(dest).sub(p)
      cam.getWorldDirection(pointer)
      const theta = Math.atan2(position.x, -position.z) - Math.atan2(pointer.x, -pointer.z)
      direction.hidden = false
      direction.style.transform = 'rotate(' + theta + 'rad)'
    }
  }
  return { hub, tick, paint, open, launchRun, basinMap }
}
