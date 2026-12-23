import * as T from 'three'
import { crossing, hazards } from './disaster-path'
import { scene, player } from './scene'
import { avenue } from './stunts'
import { style } from './adrenaline'
import { heat, units, disableUnit } from './pursuit'
import { hazardImpact } from './drive'
import { el, notify } from './events'

// One shared set of meshes, with only the approaching incident drawn.
const root = new T.Group(),
  rubble = new T.Group(),
  water = new T.Group(),
  arc = new T.Group(),
  crane = new T.Group()
const visuals = [rubble, water, arc, crane, arc]
const box = new T.BoxGeometry()
const paint = (color: number) => new T.MeshBasicMaterial({ color })
const caution = paint(0xff4933),
  white = paint(0xffdfae),
  blue = paint(0x96edff)
const steel = new T.MeshStandardMaterial({ color: 0x383e48, metalness: 0.55, roughness: 0.52 })
const yellow = new T.MeshStandardMaterial({ color: 0xff9a19 })
function part(
  g: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const mesh = new T.Mesh(box, m)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  g.add(mesh)
  return mesh
}
root.add(rubble, water, arc, crane)
const lane = new T.Group()
root.add(lane)
for (const x of [0, 10]) {
  part(lane, caution, x, 2.5, 0, 0.19, 6, 0.2)
  part(lane, white, x, 5.6, 0, 0.45, 0.35, 0.45)
}
for (let i = 0; i < 7; i++) part(lane, caution, 5, 0.12, i * 3, 9, 0.1, 0.47).rotation.y = -0.19
const rock = new T.DodecahedronGeometry(1)
const chunks = Array.from({ length: 18 }, (_, i) => {
  const o = new T.Mesh(rock, i % 3 ? steel : yellow)
  rubble.add(o)
  o.scale.setScalar(i < 6 ? 1.5 : 0.58)
  return o
})
const wave = new T.Mesh(
  new T.PlaneGeometry(10, 19, 20, 28),
  new T.MeshStandardMaterial({
    color: 0x258aaa,
    transparent: true,
    opacity: 0.86,
    side: T.DoubleSide,
    roughness: 0.19,
  }),
)
wave.rotation.x = -Math.PI / 2
wave.position.x = 5
water.add(wave)
const spray = new T.InstancedMesh(rock, blue, 54)
water.add(spray)
const matrix = new T.Matrix4()
const arcs = Array.from({ length: 20 }, (_, i) =>
  part(arc, i % 2 ? white : blue, 0, 0, 0, 0.14, 0.14, 0.14),
)
for (const x of [0.5, 9.5]) {
  part(arc, steel, x, 2.7, 0, 0.6, 8, 0.6)
  for (let i = 0; i < 3; i++) part(arc, blue, x, 4 + i, 0, 1, 0.2, 1)
}
crane.position.set(11, 0, 0)
for (const h of [-1, 1]) part(crane, yellow, -5.5, h, 0, 11, 0.26, 1.3)
for (let i = 0; i < 7; i++)
  part(crane, steel, -0.8 - i * 1.55, 0, 0, 0.28, 2.65, 1).rotation.z = i % 2 ? 0.7 : -0.7
part(crane, steel, -9, -2.9, 0, 3, 3, 2)
part(crane, white, -9, -2.9, 1.02, 2.8, 0.3, 0.1)
// Support the falling boom and high-voltage span from street level.
const mast = new T.Group()
for (const dx of [11, 12.5]) part(mast, yellow, dx, -21, 0, 0.25, 43, 0.6)
for (let i = 0; i < 11; i++)
  part(mast, yellow, 11.75, -2 - i * 4, 0, 0.18, 4.28, 0.4).rotation.z = i % 2 ? 0.36 : -0.36
root.add(mast)
const pylons = new T.Group()
for (const x of [0.5, 9.5]) part(pylons, steel, x, -21, 0, 0.52, 42, 0.52)
root.add(pylons)
const last = new T.Vector3()
// Retain the last obstacle briefly in the rear camera. All five sites are
// farther apart than the approach warning, so only one trail is needed.
const trail = new T.Group()
const patrols = units.map((unit) => ({ unit, from: new T.Vector3(), live: false }))
let trailAge = 0,
  trailSide = 0,
  trailIndex = 0
function leaveTrail(side: number) {
  trail.clear()
  trail.position.copy(root.position)
  trail.scale.copy(root.scale)
  trail.add(visuals[next])
  if (next === 3) trail.add(mast)
  if (next === 4) trail.add(pylons)
  trail.visible = true
  trailAge = 0
  trailSide = side
  trailIndex = next
  for (const t of patrols) {
    t.live = t.unit.active
    t.from.copy(t.unit.root.position)
  }
}
function restoreTrail() {
  while (trail.children.length) root.add(trail.children[0])
  trail.visible = false
}
function chase(dt: number) {
  if (!trail.visible) return
  trailAge += dt
  if (trailAge > 3.5 || last.z < trail.position.z - 245) {
    restoreTrail()
    return
  }
  for (const t of patrols) {
    const u = t.unit,
      p = u.root.position
    if (
      t.live &&
      u.active &&
      t.from.distanceToSquared(p) < 25 ** 2 &&
      crossing(t.from, p, avenue, trailIndex, trailSide) === 'hit'
    ) {
      disableUnit(u, trail.position)
      disaster.trapped++
      style(20)
      notify('Patrol trapped  /  +20', 1)
    }
    t.from.copy(p)
    t.live = u.active
  }
}

const label = el('danger90')
let next = 0,
  time = 0,
  phase = 0,
  cleared = false
export const disaster = { active: false, score: 0, trapped: 0 }
export function beginDisaster(active: boolean) {
  endDisaster()
  disaster.active = active
  disaster.trapped = 0
  disaster.score = next = time = 0
  phase = Math.random() < 0.5 ? 1 : -1
  if (active) {
    last.copy(player.root.position)
    if (!root.parent) scene.add(root, trail)
  }
}
export function endDisaster() {
  restoreTrail()
  disaster.active = false
  root.visible = false
  label.hidden = true
  cleared = false
}
export function counter() {
  if (!disaster.active || !root.visible || cleared) return
  const d = player.root.position.z - root.position.z
  if (d <= 0 || d > 180) return
  cleared = true
  root.visible = false
  label.textContent = 'PULSE  /  PATH CLEAR'
  notify('Hazard neutralized', 1)
}
function animate(i: number, d: number) {
  const age = T.MathUtils.clamp((245 - d) / 180, 0, 1)
  if (i === 0) {
    chunks.forEach((o, j) => {
      const t = Math.max(0, age - (j % 4) * 0.06)
      const fall = Math.max(0, 17 - 29 * t * t)
      o.position.set(1.25 + (j % 6) * 1.54, o.scale.x + fall, 2 * Math.sin(j * 2.3))
      o.rotation.set(j + t * 4, t + j, t * 2)
    })
  } else if (i === 1) {
    const p = wave.geometry.attributes.position
    for (let j = 0; j < p.count; j++)
      p.setZ(
        j,
        0.035 +
          T.MathUtils.smoothstep(5 - Math.abs(p.getX(j)), 0, 1.8) *
            T.MathUtils.smoothstep(9.5 - Math.abs(p.getY(j)), 0, 2.5) *
            age *
            (0.88 +
              0.5 * Math.sin(p.getY(j) * 1.2 + time * 6) +
              0.29 * Math.sin(p.getX(j) * 2 + time * 3)),
      )
    p.needsUpdate = true
    wave.geometry.computeVertexNormals()
    for (let j = 0; j < spray.count; j++) {
      const t = (time * 1.3 + j * 0.618) % 1
      matrix
        .makeScale(0.1, 0.22, 0.13)
        .setPosition(10 - t * 10, age * (0.7 + 10 * t * (1 - t)), Math.sin(j * 7) * 8)
      spray.setMatrixAt(j, matrix)
    }
    spray.instanceMatrix.needsUpdate = true
    spray.frustumCulled = false
  } else if (i === 3) crane.rotation.z = -1.3 * (1 - age * age)
  else {
    let prev = 5
    arcs.forEach((o, j) => {
      if (j === 10) prev = 3
      const y = (j < 10 ? 5 : 3) + Math.sin(j * 5 + time * 7) * 1.7
      o.position.set(0.95 + 0.9 * (j % 10), (y + prev) * 0.5, 0.5)
      o.scale.x = Math.hypot(0.9, y - prev)
      o.rotation.z = Math.atan2(y - prev, 0.9)
      prev = y
    })
  }
}
export function disasterStep(dt: number) {
  if (!disaster.active) return
  chase(dt)
  if (next >= hazards.length) return
  time += dt
  const p = player.root.position,
    h = hazards[next],
    side = next % 2 ? -phase : phase
  const d = p.z - h.z
  const outcome = crossing(last, p, avenue, next, side)
  last.copy(p)
  if (outcome) {
    if (outcome === 'hit' && !cleared) {
      hazardImpact(next, side)
      notify(h.name + '  /  Hull hit', 1.2)
    } else if (outcome !== 'bypass') {
      disaster.score++
      style(cleared ? 15 : 30)
      notify(cleared ? 'Pulse save  /  +15' : 'Clean dodge  /  +30', 1)
    }
    if (!cleared) leaveTrail(side)
    next++
    root.visible = cleared = false
    label.hidden = true
    return
  }
  if (cleared) return
  root.visible = d <= 260
  label.hidden = !root.visible
  if (!root.visible) return
  lane.visible = h.y === 0
  root.position.set(avenue, h.y, h.z)
  root.scale.x = side
  if (trail.visible && visuals[trailIndex] === visuals[next]) restoreTrail()
  if (mast.parent === root) mast.visible = next === 3
  if (pylons.parent === root) pylons.visible = next === 4
  for (const g of visuals) if (g.parent === root) g.visible = g === visuals[next]
  label.textContent =
    h.name.toUpperCase() +
    ' ' +
    Math.ceil(d) +
    ' M  /  ' +
    (side === 1 ? '◀ LEFT' : 'RIGHT ▶') +
    (d <= 180 && heat.cooldown <= 0 ? ' OR PULSE' : '')
  animate(next, d)
}
