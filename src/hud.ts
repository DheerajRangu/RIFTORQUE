import {burnout} from './burnout'
import {chain} from './breakline.ts'
import {meteor} from './meteor-rules'
import {hunt} from './hunt-rules'
import { squall } from './squall'
import { drivetrain } from './tachometer'
import {skyRun} from './skyport-course'
import {onRunway} from './metro-map'
import { live as outbreakLive, run as outbreak, goalZ, lane as pickupLane } from './outbreak-rules'
import { trainPosition, trainLive, run as trainRun } from './train-rules'
import { paradise } from './paradise-rules'
import { currentCar } from './drive'
import { heistDrive } from './heist-physics'
import { chaos } from './chaos-state'
import { dive } from './submersible'
import { gps } from './city-gps'
import { boroughAt, boroughs } from './boroughs'
import { padApproach, metroName, districts, cedarLine, mountainLine, pad as airPad } from './metro-map'
import { guide, circuit, sights } from './basin-loop'
import { vault, activeRun, driftReady, canHack, canSteal, carrying } from './vault'
import { riverBank, sideRoads, districtName, railZ, stormX } from './basin-map'
import { basin, faults } from './ember'
import { themeFor } from './realms'
import { expedition as trip, worlds, routeFor, linkFor } from './league'
import { trial, surveyed } from './trials'
import { cells, rings, closestRing } from './outlands'
import { mobile } from './mobile'
import { rush, gateAt } from './overdrive'
import { slide } from './handling'
import { ramps, avenue } from './stunts'
import { deepWater, wreck as sinking } from './overboard'
import { units, heat, strip, escapeSeconds, arrestSeconds } from './pursuit'
import { ruins, destruction } from './demolition'
import { forecast, sunPhase } from './climate'
import { highway, shore, beacon } from './geography'
import { bayTraffic } from './drive'
import { targets } from './skills'
import { garage, cars } from './garage'
import { grid, district } from './city'
import { player } from './scene'
import { roll } from './air-roll'
import { state, traffic, power, rollAvailable } from './drive'
import { event, opponent, goal, el } from './events'
const ctx = (name: string) => (el(name) as HTMLCanvasElement).getContext('2d')!
const map = ctx('radar')
if (mobile) {
  map.canvas.width = map.canvas.height = 240
  map.scale(0.6, 0.6)
}
function dot(x: number, z: number, r: number, color: string) {
  map.fillStyle = color
  map.beginPath()
  map.arc(x, z, r, 0, 2 * Math.PI)
  map.fill()
}
function radar() {
  const { x, z } = player.root.position
  map.clearRect(0, 0, 400, 400)
  map.save()
  map.translate(200, 200)
  map.fillStyle = '#101c20de'
  map.fillRect(-200, -200, 400, 400)
  map.rotate(state.yaw)
  map.save()
  const scale = trip.map ? 0.49 : x > 490 ? (state.flying ? 0.29 : 0.6) : 0.91
  map.scale(scale, scale)
  map.translate(-x, -z)
  const bx = Math.round(x / grid) * grid,
    bz = Math.round(z / grid) * grid
  if (trip.map) {
    if (trip.map === 1) {
      map.beginPath()
      for (const q of riverBank) map.lineTo(q.x, q.z)
      map.strokeStyle = '#347d89'
      map.lineWidth = 72
      map.stroke()
      if (trip.stage < 0) {
        map.fillStyle = '#ec873742'
        map.fillRect(stormX(basin.weather) - 86, -768, 172, 1536)
      }
      map.fillStyle = '#baa58d'
      map.fillRect(-180, railZ - 3, 670, 6)
      const x = trainPosition(basin.time),
        length = trainLive() ? [106, 88, 57, 25][trainRun.cuts] : 106
      map.fillStyle = '#edab48'
      map.fillRect(
        Math.max(-180, x - length),
        railZ - 6,
        Math.max(0, Math.min(490, x) - Math.max(-180, x - length)),
        12,
      )
    }
    for (const path of [routeFor(trip.map), linkFor(trip.map), ...(trip.map === 1 ? sideRoads : [])]) {
      map.beginPath()
      for (const p of path) map.lineTo(p.x, p.z)
      map.strokeStyle = worlds[trip.map].ink
      map.lineWidth = 24
      map.stroke()
      map.strokeStyle = '#25353a'
      map.lineWidth = 18
      map.stroke()
    }
    if (guide.active && guide.visible) {
      map.beginPath()
      for (let i = 0; i < 80; i++) {
        const q = circuit[(guide.index + i) % circuit.length]
        map.lineTo(q.x, q.z)
      }
      map.strokeStyle = '#72ffdc'
      map.lineWidth = 10
      map.stroke()
      const target = sights[guide.next].point
      dot(target.x, target.z, 20, '#182a38')
      dot(target.x, target.z, 14, '#72ffdc')
    }
    for (const c of cells) if (!c.spent) dot(c.p.x, c.p.z, 6, c.kit ? '#80ffc8' : '#ff7130')
  } else {
    if (x > 380) {
      map.fillStyle = '#24424a'
      map.fillRect(shore, z - 800, 2200, 1600)
      dot(beacon.x, beacon.z, 215, '#314d42')
      dot(beacon.x, beacon.z, 17, '#ffcc77')
    }
    map.beginPath()
    for (let i = -5; i <= 5; i++) {
      if (bx + i * grid <= 640) {
        map.moveTo(bx + i * grid, z - 800)
        map.lineTo(bx + i * grid, z + 800)
      }
      if (x - 800 < shore) {
        map.moveTo(x - 800, bz + i * grid)
        map.lineTo(Math.min(x + 800, shore), bz + i * grid)
      }
    }
    if (x > 380)
      highway.forEach((p, i) => {
        if (!i) map.moveTo(p.x, p.z)
        else map.lineTo(p.x, p.z)
      })
    map.strokeStyle = '#9eb9b4'
    map.lineWidth = 23
    map.stroke()
    map.strokeStyle = '#39494b'
    map.lineWidth = 17
    map.stroke()
    if (x < -745 && z < -745) {
      map.fillStyle = '#29483d'
      map.fillRect(-1910, -1910, 940, 940)
      map.strokeStyle = '#ffcf89'
      map.lineWidth = 22
      map.beginPath()
      for (const q of mountainLine) map.lineTo(q.x, q.z)
      map.stroke()
  map.save()
  map.beginPath()
  map.lineWidth=10
  map.strokeStyle='#9adbbe'
  for(const node of cedarLine)map.lineTo(node.x,node.z)
  map.stroke()
  map.restore()
    }
    for (const b of boroughs) {
      if (Math.abs(x - b.x) > 900 || Math.abs(z - b.z) > 900) continue
      map.fillStyle = b.ink + '28'
      map.fillRect(b.x - 160, b.z - 160, 320, 320)
      dot(b.x, b.gate.z, 10 / scale, b.ink)
      if (garage.cityStamps & (1 << (b.id - 1))) dot(b.x, b.gate.z, 6 / scale, '#151c25')
    }
    map.fillStyle = '#ffaa55'
    map.fillRect(airPad.x - 20, airPad.z - 22, 40, 44)
    map.fillRect(-244, 800, 8, 160)
    if (heat.free)
      for (const r of ramps) {
        const xx = avenue + 4
        map.strokeStyle = r.color
        map.lineWidth = 7 / scale
        map.beginPath()
        for (const offset of [0, 13]) {
          const zz = r.lip + offset
          map.moveTo(xx - 11 / scale, zz + 9 / scale)
          map.lineTo(xx, zz)
          map.lineTo(xx + 11 / scale, zz + 9 / scale)
        }
        map.stroke()
      }
    map.fillStyle = '#ec743999'
    for (const lot of ruins.values())
      if (lot.kind === 'tower' && Math.abs(lot.x - x) < 500 && Math.abs(lot.z - z) < 500)
        map.fillRect(lot.x - 19, lot.z - 19, 38, 38)
  }
  if (!trip.map && gps.goal) {
    map.beginPath()
    map.moveTo(x, z)
    for (const q of gps.route) map.lineTo(q.x, q.z)
    map.strokeStyle = '#5affd7'
    map.lineWidth = 6 / scale
    map.lineJoin = 'round'
    map.stroke()
    dot(gps.goal.x, gps.goal.z, 12 / scale, '#ffe396')
  }
  if (trip.map === 1 && trip.stage < 0)
    for (const f of faults) {
      if (f.delay > 0 || f.cooldown > 18) dot(f.p.x, f.p.z, 15 / scale, '#ff512a')
    }
  if (trip.map >= 3 && trip.stage < 0)
    for (const r of rings)
      if (r.visible) {
        dot(r.position.x, r.position.z, 18, '#ffdc60')
        dot(r.position.x, r.position.z, 9, '#23384c')
      }
  let nearestSite = Infinity,
    siteX = 0,
    siteZ = 0
  if (trial.enabled && trip.stage < 0)
    for (const [i, site] of trial.sites.entries()) {
      if (trial.hits & (1 << i) && [0, 3, 5, 11, 14].includes(trip.map)) continue
      const q = site.p
      const dist = Math.hypot(q.x - x, q.z - z)
      if (dist < nearestSite && !(trip.map === 14 && !trial.hits && i === 1)) {
        nearestSite = dist
        siteX = q.x
        siteZ = q.z
      }
      dot(q.x, q.z, 10 / scale, '#231839')
      dot(q.x, q.z, 7 / scale, '#ff86d9')
      dot(q.x, q.z, 3 / scale, '#ffffff')
    }
  if (nearestSite < Infinity && nearestSite * scale > 162 && !surveyed(trip.map)) {
    const f = 162 / (nearestSite * scale)
    dot(x + (siteX - x) * f, z + (siteZ - z) * f, 13 / scale, '#ff86d9')
    dot(x + (siteX - x) * f, z + (siteZ - z) * f, 5 / scale, '#fff')
  }
  if (carrying() && (vault.ally || vault.sleep <= 0))
    dot(vault.drone.x, vault.drone.z, 10 / scale, vault.ally ? '#5bffc6' : '#fc4681')
  const dest = activeRun()
    ? vault.target
    : (trip.route[trip.index] ??
      (trip.map >= 3 && state.flying ? closestRing(player.root.position) : undefined))
  if (dest) {
    const d = Math.min(1, 155 / scale / Math.hypot(dest.x - x, dest.z - z))
    map.beginPath()
    map.moveTo(x, z)
    map.lineTo(dest.x, dest.z)
    map.lineWidth = 3 / scale
    map.strokeStyle = '#85ffe1'
    map.stroke()
    dot(x + d * (dest.x - x), z + d * (dest.z - z), 14 / scale, '#ffce60')
  }
  if (strip.root.visible) {
    const q = strip.root.position
    dot(q.x, q.z, 15 / scale, '#ffd060')
  }
  for (const u of units)
    if (u.active && u.gap * scale < 180) {
      const p = u.root.position
      dot(p.x, p.z, 13 / scale, '#fff')
      dot(p.x, p.z, 10 / scale, u.lamps[0].visible ? '#ff1742' : '#207aff')
    }
  for (const t of [...traffic, ...bayTraffic])
    if (t.root.visible) dot(t.root.position.x, t.root.position.z, 4, '#eee')
  for (const target of targets) {
    dot(target.x, target.z, 11, '#5cffff')
    if (Math.abs(target.y - player.root.position.y) > 6) {
      map.fillStyle = '#fff'
      map.font = 'bold 24px sans-serif'
      map.fillText(target.y > player.root.position.y ? '↑' : '↓', target.x + 12, target.z + 7)
    }
  }
  if (event.active && event.mode === 0) {
    const p = opponent().position
    dot(p.x, p.z, 10, '#ae74ff')
  }
  if (rush.active) {
    const target = gateAt()
    const d = Math.min(1, 157 / scale / Math.hypot(target.x - x, target.z - z))
    dot(x + d * (target.x - x), z + d * (target.z - z), 16 / scale, '#071627')
    dot(x + d * (target.x - x), z + d * (target.z - z), 11 / scale, '#ffbe46')
  }
  if (outbreakLive()) {
    const zt = goalZ()
    const factor = Math.min(1, 155 / scale / Math.hypot(pickupLane - x, zt - z))
    dot(
      x + (pickupLane - x) * factor,
      z + (zt - z) * factor,
      14 / scale,
      outbreak.riders ? '#49ffd0' : '#ffbe47',
    )
    if (outbreak.bossHP) dot(outbreak.bossX, outbreak.bossZ, 9 / scale, '#ff3628')
  }
  if (event.active && event.mode !== 2) {
    const [a, b] = goal(),
      d = Math.min(1, 162 / scale / Math.hypot(a - x, b - z))
    map.strokeStyle = '#ff8c36'
    map.lineWidth = 9
    map.beginPath()
    map.moveTo(x, z)
    map.lineTo(a, b)
    map.stroke()
    dot(x + (a - x) * d, z + (b - z) * d, 16, '#ff7528')
  }
  map.restore()
  dot(0, -172, 19, '#111a26')
  map.font = 'bold 26px sans-serif'
  map.textAlign = 'center'
  map.fillStyle = '#fff'
  map.fillText('N', 0, -163)
  map.restore()
  map.save()
  map.translate(200, 200)

  map.fillStyle = '#f5b341'
  map.strokeStyle = 'white'
  map.lineWidth = 4
  map.beginPath()
  map.moveTo(0, -26)
  map.lineTo(19, 19)
  map.lineTo(0, 12)
  map.lineTo(-19, 19)
  map.closePath()
  map.fill()
  map.stroke()
  map.restore()
}
const pad = (v: number) => String(v).padStart(2, '0')
const icons: Record<string, string> = {
  SNOW: 'M12 2v20M3 7l18 10M3 17L21 7M8 4l4 3 4-3M8 20l4-3 4 3',
  SHOWERS: 'M5 15a4 4 0 0 1 0-8 7 7 0 0 1 13 2 3 3 0 0 1 0 6M9 14l-2 5m7-5-2 6m6-3-1 3',
  MONSOON: 'M5 15a4 4 0 0 1 0-8 7 7 0 0 1 13 2 3 3 0 0 1 0 6M13 10l-4 6h5l-4 6',
  'SEA FOG': 'M3 6h14M7 10h14M3 14h15M7 18h14',
  CLEAR:
    'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  MOON: 'M20 15A9 9 0 1 1 9 3a9 9 0 0 0 11 12Z',
}
let lastRadar = -Infinity
let lastIcon = ''
export function hud(hour: number) {
  const now = performance.now()
  if (!mobile || now - lastRadar >= 64) {
    lastRadar = now
    radar()
  }
  const wanted = heat.free && (heat.level > 0 || heat.banner > 0)
  const model = cars[currentCar()]
  el('special').hidden =
    (paradise.active && (paradise.train || paradise.outbreak)) ||
    heistDrive.below ||
    !heat.free ||
    !currentCar()
  if (heat.free && currentCar()) {
    const b = el('special')
    b.style.setProperty('--kit', model.accent)
    b.classList.toggle('online', power.left > 0)
    b.classList.toggle('recharge', power.left <= 0 && power.cooldown > 0)
    el('powerName').textContent = dive.active ? 'RISE' : model.power.toUpperCase()
    el('powerTime').textContent =
      power.left > 0
        ? power.left.toFixed(1) + 's'
        : power.cooldown > 0
          ? Math.ceil(power.cooldown) + 's'
          : 'READY'
  }
  el('pulse').hidden = (heistDrive.below && !paradise.blackout) || !heat.free
  el('charge').textContent =
    meteor.active ? (meteor.shield?'GUARD':meteor.cooldown?meteor.cooldown.toFixed(1)+'s':'PULSE') :
    hunt.active ? (hunt.shield>0?'GUARD':hunt.cooldown>0?hunt.cooldown.toFixed(1)+'s':'PULSE') :
    heat.cooldown > 0
      ? heat.cooldown.toFixed(1) + 's'
      : canSteal()
        ? 'GRAB'
        : canHack()
          ? 'HACK'
          : driftReady()
            ? 'MAX'
            : 'PULSE'
  el('pulse').classList.toggle('armed', canSteal() || canHack() || driftReady())
  el('pulse').style.setProperty('--driftCharge', Math.round(vault.charge * 100) + '%')
  el('pulse').classList.toggle('charging', meteor.active ? meteor.cooldown>0&&!meteor.shield : hunt.active ? hunt.cooldown>0 && !hunt.shield : heat.cooldown > 0)
  el('mission').style.display = wanted ? 'none' : ''
  el('wanted').hidden = !wanted
  if (wanted) {
    const capture = heat.capture > 0,
      escape = !heat.seen,
      done = !heat.level
    el('wanted').classList.toggle(
      'escape',
      !capture && escape && (!done || !heat.outcome.startsWith('Busted')),
    )
    if (done || capture) el('wanted').classList.remove('pitWarning')
    el('stars').textContent = done
      ? heat.outcome
      : '★'.repeat(heat.level) +
        '☆'.repeat(Math.max(0, (chaos.wanted ? 10 : chaos.active ? 7 : 5) - heat.level))
    el('dispatch').textContent = done
      ? 'PURSUIT OVER'
      : capture
        ? 'BREAK FREE'
        : escape
          ? 'LOSING POLICE'
          : heat.roadblock
            ? (heat.rolling ? 'ROLLING BLOCK ' : 'ROADBLOCK  ') + heat.roadblock + ' M'
            : heat.tactic + '  /  ' + heat.active + (heat.active === 1 ? ' UNIT' : ' UNITS')
    el('pursuit').textContent = done
      ? trip.map === 1
        ? basin.falls + ' slides · ' + heat.wrecks + ' patrols down'
        : destruction.towers + ' buildings down'
      : capture
        ? 'Arrest in ' + (arrestSeconds() - heat.capture).toFixed(1) + 's'
        : escape
          ? 'Escape in ' + (escapeSeconds() - heat.search).toFixed(1) + 's'
          : heat.airLock ? 'Searchlight · Pulse to jam'
          : 'Nearest patrol  ' + Math.round(heat.closest) + ' m'
    if (!done && !capture) {
      el('wanted').classList.toggle('pitWarning', !!heat.warning)
      if (heat.incident > 0) el('pursuit').textContent = 'Pedestrian hit'
      if(chain.notice>0&&!heat.incident)el('pursuit').textContent=chain.label+'  ×'+chain.count
      if (heat.warning) el('pursuit').textContent = heat.warning
      if (strip.flat > 0) el('dispatch').textContent = 'TYRES  /  ' + strip.flat.toFixed(1) + 's'
      else if (strip.root.visible && strip.distance < 180)
        el('dispatch').textContent = 'SPIKES  /  ' + Math.round(strip.distance) + ' M'
      else if (heat.jam > 0) el('dispatch').textContent = 'JAMMED  /  ' + heat.jam.toFixed(1) + 's'
    }
    el('meter').hidden = done
    el('meter').firstElementChild!.setAttribute(
      'style',
      'width:' +
        100 *
          (capture
            ? heat.capture / arrestSeconds()
            : escape
              ? heat.search / escapeSeconds()
              : Math.min(1, heat.level / (chaos.wanted ? 10 : chaos.active ? 7 : 5))) +
        '%',
    )
    el('bounty').textContent = done
      ? ''
      : heat.crew && !heat.reward && !chain.bonus ? 'Avoid arrest'
      : (heat.comboTime > 0 && heat.combo > 1 ? '×' + heat.combo + '  /  ' : '') +
        (chain.count ? 'ESCAPE ×'+chain.count+'  /  ' : '') +
        (heat.reward+chain.bonus) +
        ' CR at risk'
  }
  el('hud').classList.toggle('overboard', sinking.active)
  if (sinking.active)
    el('tow').textContent =
      sinking.wet < 0
        ? 'Falling  /  Tow now'
        : 'Sinking  /  Tow now  ·  ' + Math.ceil(4.7 - sinking.wet) + 's'
  const flying = state.flying
  const rollButton = el('airRoll')
  rollButton.hidden = !rollAvailable()
  if (!rollButton.hidden) {
    const text = roll.active
      ? '↻'
      : roll.cooldown > 0
        ? Math.max(0.1, roll.cooldown).toFixed(1) + 's'
        : chaos.emp
          ? 'EMP'
          : 'ROLL'
    if (rollButton.textContent !== text) rollButton.textContent = text
    rollButton.classList.toggle(
      'ready',
      !roll.cooldown &&
        !chaos.emp &&
        state.lift >= 0.9 &&
        player.root.position.y >= 12 &&
        state.speed >= 12 &&
        !!state.target,
    )
    rollButton.classList.toggle('timed', chaos.warning >= 0.24 && chaos.warning <= 0.8)
  }
  el('fold').hidden = dive.active || !heat.free || !flying
  el('fold').textContent = state.folded ? 'OPEN' : 'FOLD'
  el('fold').classList.toggle('open', state.folded)
  el('fold').setAttribute('aria-label', state.folded ? 'Open wings' : 'Fold wings')
  el('hud').classList.toggle('freefall', state.folded)
  el('rear').hidden =
    sinking.active ||
    !(heat.level || heat.mission || (paradise.active && (paradise.escort || paradise.tsunami)))
  const relative = Math.atan2(Math.sin(heat.bearing), Math.cos(heat.bearing))
  if (heat.seen && heat.level && !heat.capture && !heat.warning && Number.isFinite(heat.range)) {
    const where =
      Math.abs(relative) > 2.42
        ? 'Behind'
        : Math.abs(relative) < 0.7
          ? 'Ahead'
          : relative < 0
            ? 'Right'
            : 'Left'
    el('pursuit').textContent =
      where + '  ·  ' + Math.round(heat.range) + ' m' + (heat.closing > 3 ? '  ↗' : '')
  }
  el('hud').classList.toggle('airborne', flying)
  el('hud').classList.toggle('wreck', state.damage >= 100)
  el('fly').hidden =
    state.folded ||
    trip.stage >= 0 ||
    (paradise.active && (paradise.volcano || paradise.blackout || paradise.train || paradise.outbreak))
  const distance = trip.map ? -1 : padApproach(player.root.position)
  el('flightLabel').textContent = dive.active
    ? 'RISE'
    : event.active
      ? event.mode === 5
        ? 'AUTO'
        : event.mode === 3 || event.mode === 8
          ? 'AIR'
          : 'LOCK'
      : flying
        ? state.target
          ? distance === 0 || (!trip.map && player.root.position.y>=airPad.y && onRunway(player.root.position.x,player.root.position.z))
            ? 'LAND'
            : distance > 0
              ? distance + ' M'
              : heat.free && deepWater(player.root.position.x, player.root.position.z)
                ? 'DIVE'
                : 'LAND'
          : 'ABORT'
        : 'FLY'
  el('altitude').textContent =
    Math.round(
      dive.active && player.root.position.y < -16 ? -16 - player.root.position.y : player.root.position.y,
    ) + ' M'
  if (!event.active || (event.mode !== 3 && event.mode !== 5))
    el('altTarget').textContent =
      dive.active && player.root.position.y < -16
        ? 'DEPTH'
        : state.folded
          ? 'FALL  ' + Math.round(Math.max(0, -state.climb)) + ' M/S'
          : 'ALT'
  el('condition').textContent = 100 - Math.round(state.damage) + '%'
  el('bank').hidden = wanted
  el('bank').textContent = garage.credits + ' CR'
  el('integrity').style.width = 100 - state.damage + '%'
  el('health').classList.toggle('low', state.damage >= 50)
  el('quickFix').hidden = activeRun() || state.damage < 1 || event.active || trip.stage >= 0

  const v = Math.round((slide.loose ? slide.speed : Math.abs(state.speed)) * 3.6)
  const weather =
    trip.map === 1
      ? basin.dust > 0.22
        ? 'DUST STORM'
        : 'DRY'
      : trip.map === 2
        ? 'SNOW'
        : (themeFor(trip.map)?.weather ?? forecast())
  const icon = weather === 'CLEAR' && sunPhase(hour) === 3 ? 'MOON' : weather
  if (icon !== lastIcon) {
    el('skyIcon').setAttribute(
      'd',
      icons[icon] ?? (weather === 'RAIN' || weather === 'STORM' ? icons.SHOWERS : icons.CLEAR),
    )
    lastIcon = icon
  }
  el('sky').textContent =
    pad(Math.floor(hour)) + ':' + pad(Math.floor(hour * 60 + 1e-9) % 60) + '  /  ' + (squall.warning || weather)
  const { x, z } = player.root.position,
    area = x > 1025 ? 'BEACON' : x > 630 ? (Math.abs(z) < 480 ? 'TIDEWAY' : 'MARINA') : district(x, z)
  el('district').textContent = area === 'TIDEWAY' ? 'TIDEWAY QUAY' : area + ' DISTRICT'
  el('road').textContent =
    area +
    '  /  ' +
    (Math.abs(Math.cos(state.yaw)) > 0.7
      ? 'AVE ' + (13 + Math.round(x / grid))
      : 'ST ' + (13 + Math.round(z / grid)))
  const mixed = boroughAt(x, z)
  if (!trip.map && mixed) {
    el('district').textContent = mixed.name.toUpperCase()
    el('road').textContent = 'NEON CITY   /   ' + mixed.name.toUpperCase()
  }
  const stop = metroName(x, z)
  if (!trip.map && stop >= 0) {
    el('district').textContent = districts[stop].name.toUpperCase()
    el('road').textContent =
      stop === 6 ? 'PAD 03' : stop === 5 ? 'RIDGE ROAD' : districts[stop].name.toUpperCase()
  }
  if(!trip.map && (skyRun.active || (player.root.position.y>=67 && onRunway(x,z)))){
    el('district').textContent='SKYPORT INTERNATIONAL'
    el('road').textContent=skyRun.active?'SKYPORT SPRINT':'RUNWAY 36'
  }
  if (trip.map) {
    el('district').textContent = (
      trip.map === 1 && trip.stage < 0 ? districtName(x, z) : worlds[trip.map].name
    ).toUpperCase()
    el('road').textContent = themeFor(trip.map)?.name ?? (trip.map === 1 ? 'BASIN LOOP' : 'ICE CIRCUIT')
  }
  el('speed').textContent = String(v).padStart(3, '0')
  const {gear,rpm} = drivetrain(v,state.speed < 0,state.flying,burnout.spin)
  el('gear').textContent = gear
  if (el('hud').classList.contains('cinema')) {
    el('revs').textContent = rpm ? rpm + ' RPM' : 'FLIGHT'
    el('revArc').style.setProperty('--sweep', rpm * .033 + 'deg')
  }
  el('fuel').style.setProperty('--fuel', state.fuel + '%')
  el('pace').style.setProperty('--pace', Math.min(100, v / 3.4) + '%')
}
