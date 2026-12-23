import { paceCar } from './pace-car'
import * as T from 'three'
import { canvas, texture } from './car'
import { scene, player } from './scene'
import { state, keys } from './drive'
import { heat, crime, thresholds } from './pursuit'
import { wreck } from './overboard'
import { rush, course, gateAt, breakChain, trick } from './overdrive'
import { el } from './events'

// Two reused cutouts per gate keep the course independent of the city batches.
function hoop(air: boolean, gold: boolean) {
  const c = canvas(512, 512)
  c.translate(256, air ? 256 : 488)
  const color = gold ? '#ffb023' : '#39faff'
  const radius = gold ? (air ? 86 : 54) : 209
  c.strokeStyle = color
  c.shadowBlur = 19
  c.shadowColor = color
  c.lineWidth = 12
  c.beginPath()
  c.arc(0, 0, radius, air ? 0 : Math.PI, 2 * Math.PI)
  c.stroke()
  c.stroke()
  c.strokeStyle = '#ffffff'
  c.lineWidth = 4
  c.stroke()
  c.strokeStyle = color
  c.lineWidth = 6
  c.setLineDash([14, 8])
  c.beginPath()
  c.arc(0, 0, radius + 15, air ? 0 : Math.PI, Math.PI * 2)
  c.stroke()
  if (!air) {
    c.setLineDash([])
    c.fillStyle = gold ? '#ffad2b55' : '#24ffff17'
    c.beginPath()
    c.arc(0, 0, radius, Math.PI, Math.PI * 2)
    c.fill()
    c.fillStyle = color
    c.fillRect(-radius, -4, radius * 2, 5)
  }
  return texture(c)
}
export const ghost = paceCar(scene, player.root)
const plane = new T.PlaneGeometry(24, 24)
const maps = [hoop(false, false), hoop(false, true), hoop(true, false), hoop(true, true)]
const gates = Array.from({ length: 2 }, (_, i) => {
  const pair = [0, 1].map((k) => {
    const mesh = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        map: maps[k],
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: i ? 0.53 : 1,
      }),
    )
    mesh.visible = false
    mesh.renderOrder = 2 - i * 2 + k
    scene.add(mesh)
    return mesh
  })
  return pair
})
export function showGates() {
  const air = rush.route === 2
  gates.forEach((pair, i) => {
    const n = rush.index + i
    const g = n < course().targets.length ? gateAt(n) : null
    pair.forEach((mesh, k) => {
      mesh.visible = rush.active && n < course().targets.length
      if (!mesh.visible || !g) return
      mesh.material.map = maps[+air * 2 + k]
      mesh.position.set(k ? g.x : course().street, air ? g.y : 10.9, g.z)
    })
  })
  el('driveHud').hidden = !rush.active
  el('hud').classList.toggle('racing', rush.active)
  if (rush.active) el('driveCard').hidden = true
  else ghost.hide()
}
function label(id: string, value: string) {
  const item = el(id)
  if (item.textContent !== value) item.textContent = value
}
export function raceHud() {
  const next = gateAt(),
    p = player.root.position
  const altitude = rush.route === 2
  const offset = altitude ? next.y - p.y : next.x - p.x
  const arrow =
    Math.abs(offset) < (altitude ? 4 : 2.5)
      ? '◆'
      : altitude
        ? offset > 0
          ? '↑'
          : '↓'
        : offset > 0
          ? '→'
          : '←'
  label('driveTime', Math.max(0, 60 - rush.elapsed).toFixed(1) + 's')
  label('driveScore', rush.score.toLocaleString('en-US'))
  label('driveChain', '×' + Math.max(1, rush.chain))
  label(
    'driveNext',
    !rush.started
      ? 'HOLD GAS TO START'
      : 'GATE ' +
          (rush.index + 1) +
          ' / ' +
          course().targets.length +
          '   ·   ' +
          Math.round(p.z - next.z) +
          ' M   ' +
          arrow +
          (altitude ? ' ' + Math.round(p.y) + ' → ' + next.y + ' M' : ''),
  )
  const split = rush.started ? ghost.draw() : ''
  label(
    'driveHit',
    rush.flash > 0 ? rush.message : !rush.started && rush.route === 0 ? 'HOLD DRIFT AT TAKEOFF' : split,
  )
  el('driveFill').style.transform = 'scaleX(' + (rush.ttl / 7).toFixed(3) + ')'
  el('driveHud').classList.toggle('charged', rush.chain === 5)
  el('driveTime').classList.toggle('low', rush.elapsed > 50)
}
export function raceStep(dt: number, chime: (perfect: boolean) => void) {
  const r = rush,
    p = player.root.position
  if (!r.started) {
    r.previousY = p.y
    if (!keys.has('KeyW') && !keys.has('KeyS') && Math.abs(state.speed) < 1) return
    r.started = true
  }
  r.elapsed = Math.min(60, r.elapsed + dt)
  ghost.sample()
  r.flash -= dt
  r.ttl = Math.max(0, r.ttl - dt)
  if (!r.ttl) r.chain = 0
  if (wreck.active) return 'Overboard'
  if (state.damage >= 100) return 'Wrecked'
  if (heat.banner > 0 && heat.outcome.startsWith('Busted')) return 'Busted'
  if (state.damage - r.damage >= 4) breakChain('HARD HIT')
  r.damage = state.damage
  if (heat.wrecks > r.wrecks) trick('Takedown', 120)
  r.wrecks = heat.wrecks
  const g = gateAt()
  if (p.z <= g.z && r.previousZ > g.z) {
    // Interpolate at the crossing plane even if this frame spans several metres.
    const t = (r.previousZ - g.z) / (r.previousZ - p.z)
    const x = r.previousX + (p.x - r.previousX) * t
    const y = r.previousY + (p.y - r.previousY) * t
    const air = r.route === 2
    const hit = air
      ? Math.hypot(x - g.x, y - g.y) <= 10
      : Math.abs(x - course().street) <= 9.8 && y < 8 && !state.flying
    const perfect = hit && (air ? Math.hypot(x - g.x, y - g.y) <= 4.1 : Math.abs(x - g.x) <= 2.55)
    r.index++
    if (hit) {
      r.hits++
      if (perfect) {
        r.perfect++
        state.fuel = Math.min(100, state.fuel + 36)
      }
      trick(perfect ? 'Perfect' : 'Gate', perfect ? 260 : 110)
      chime(perfect)
    } else breakChain('GATE MISSED')
    if (r.index === course().targets.length) return 'Finish'
    if (r.route === 1) {
      const threat = thresholds[Math.min(4, Math.floor((r.index - 1) / 2))]
      if (heat.points < threat) crime(threat - heat.points, 1)
    }
    showGates()
  }
  if (r.elapsed >= 60) return 'Time up'
  r.previousX = p.x
  r.previousY = p.y
  r.previousZ = p.z
  raceHud()
}
