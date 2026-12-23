import { basinEntry, guide, circuit, locate, resetGuide } from './basin-loop'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { chutes, sandstone } from './ember-terrain'
import { freight } from './basin-rail'
import { moveWall } from './basin-land'
import { trainPosition, cutAge } from './train-rules'
import { trainX, railZ, railInside, sideRoads, stormX, passSites, inGorge } from './basin-map'
import { expedition as trip, routeFor, linkFor } from './league'
import { glow } from './car'

const path = routeFor(1)
export const basinRoads = [path, ...sideRoads]
const [cutA, cutB] = linkFor(1)
const cut = new T.Line3(cutA, cutB),
  foot = new T.Vector3()
export const faults = chutes.map((k, i) => {
  const p = path[k],
    b = path[k + 1],
    yaw = Math.atan2(b.x - p.x, b.z - p.z),
    side = i % 2 ? 1 : -1
  return { p, dx: Math.cos(yaw) * side, dz: -Math.sin(yaw) * side, delay: 0, cooldown: 0 }
})
for (const { p, dx, dz } of passSites) faults.push({ p, dx, dz, delay: 0, cooldown: 0 })
export const basin = {
  shock: 0,
  dust: 0,
  time: 0,
  weather: 0,
  loose: false,
  hunt: false,
  started: false,
  falls: 0,
  disabled: 0,
  notice: '',
  hold: 0,
  index: 0,
  road: 0,
  gravel: false,
  nearest: Infinity,
}
const max = 24,
  rockSize = new T.Vector3(),
  tmp = new T.Object3D()
const stones: { body: R.RigidBody; life: number; scale: T.Vector3; lastY: number; hit: boolean }[] = []
const puffs = Array.from({ length: 84 }, () => ({
  p: new T.Vector3(),
  v: new T.Vector3(),
  age: 5,
  size: 1,
}))
let next = 0,
  spray = 0
const pool = new T.Group()
const chips = new T.InstancedMesh(
  new T.DodecahedronGeometry(1, 1),
  new T.MeshStandardMaterial({ color: '#ffe4cd', flatShading: true }),
  max,
)
const corners = chips.geometry.attributes.position
for (let j = 0; j < corners.count; j++) {
  const x = corners.getX(j),
    y = corners.getY(j),
    z = corners.getZ(j)
  const size = 1 + 0.125 * Math.sin(x * 5 + z * 2 + y * 7)
  corners.setXYZ(j, x * size, Math.max(-0.84, Math.min(0.76, y * size)), z * size)
}
chips.geometry.computeVertexNormals()
let wagons: R.RigidBody | undefined
const dust = new T.InstancedMesh(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    map: glow,
    color: '#deac76',
    opacity: 0.56,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  }),
  puffs.length,
)
const shadows = new T.InstancedMesh(
  new T.PlaneGeometry().rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    map: glow,
    color: '#321818',
    opacity: 0.78,
    transparent: true,
    depthWrite: false,
  }),
  max,
)
// One draw call for a trail of painted chevrons along the next bends.
const arrow = new T.BufferGeometry()
arrow.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [-1.6, 0, -1, 0, 0, 0.3, 1.6, 0, -1, 1.6, 0, -0.18, 0, 0, 1.2, -1.6, 0, -0.18],
    3,
  ),
)
arrow.setIndex([0, 1, 5, 5, 1, 4, 1, 2, 3, 1, 3, 4])
const arrows = new T.InstancedMesh(
  arrow,
  new T.MeshBasicMaterial({
    color: '#74ffe1',
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  }),
  12,
)
const mark = new T.Object3D()
function drawGuide() {
  arrows.count = 0
  if (!guide.active || !guide.visible) return
  // Anchor to road indices so the paint stays still as the car advances.
  for (let i = 1; i <= 36; i++) {
    const k = (guide.index + i) % circuit.length
    if (k % 3 !== 0 || arrows.count === 12) continue
    const q = circuit[k],
      b = circuit[(k + 1) % circuit.length]
    mark.position.set(q.x, 0.071, q.z)
    mark.rotation.y = Math.atan2(b.x - q.x, b.z - q.z)
    mark.updateMatrix()
    arrows.setMatrixAt(arrows.count++, mark.matrix)
  }
  arrows.instanceMatrix.needsUpdate = true
}
for (const mesh of [chips, dust, shadows, arrows]) {
  mesh.frustumCulled = false
  mesh.count = 0
  pool.add(mesh)
}
export function resetBasin(world: R.World, scene: T.Scene, roam = false) {
  resetGuide(roam)
  const start = roam ? basinEntry.time : 0,
    weather = roam ? basinEntry.weather : 0
  for (const o of stones) world.removeRigidBody(o.body)
  stones.length = 0
  for (const f of faults) f.delay = f.cooldown = 0
  for (const a of puffs) a.age = 5
  Object.assign(basin, {
    shock: 0,
    dust: 0,
    time: start,
    weather,
    loose: false,
    hunt: false,
    started: false,
    falls: 0,
    disabled: 0,
    notice: '',
    hold: 0,
    index: 0,
    road: 0,
    gravel: false,
    nearest: Infinity,
  })
  if (wagons) {
    world.removeRigidBody(wagons)
    wagons = undefined
  }
  pool.visible = trip.map === 1
  if (pool.visible) {
    wagons = world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(trainX(start) - 52.5, 19.97, railZ),
    )
    for (let i = 0; i < 11; i++) {
      const wagon = world.createCollider(
        R.ColliderDesc.cuboid(4.9, 1.68, 1.49).setTranslation(52.5 - i * 10.5, 0, 0),
        wagons,
      )
      wagon.setEnabled(railInside(trainX(start) - i * 10.5))
    }
  }
  if (!pool.visible) chips.material.map = null
  if (pool.visible && !pool.parent) scene.add(pool)
  chips.count = shadows.count = dust.count = 0
  spray = 0
  lastStrike = 0
}
function tell(text: string, n: number) {
  basin.notice = text
  basin.hold = n
}
function puff(x: number, y: number, z: number, size: number) {
  const a = puffs[next++ % puffs.length]
  a.p.set(x, y, z)
  a.age = 0
  a.size = size
  a.v.set(2 + Math.random() * 4, 0.42 + Math.random() * 1.9, Math.random() * 4 - 2)
}
function crumble(world: R.World, x: number, y: number, z: number, vx: number, vz: number, r: number) {
  if (stones.length >= max) return
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z)
      .setLinvel(vx, 1.4 - Math.random() * 4, vz)
      .setAngvel({ x: vz * 0.41, y: 1.2, z: -vx * 0.4 })
      .setLinearDamping(0.12)
      .setAngularDamping(0.74)
      .setCcdEnabled(r > 0.75),
  )
  const scale = new T.Vector3(r, r * (0.61 + 0.38 * Math.random()), r * 1.21)
  world.createCollider(
    R.ColliderDesc.roundCuboid(scale.x * 0.6, scale.y * 0.56, scale.z * 0.6, r * 0.16)
      .setRestitution(0.32)
      .setFriction(0.78)
      .setDensity(1.22),
    body,
  )
  stones.push({ body, scale, life: 11 + r * 3, lastY: 0, hit: false })
  puff(x, y, z, 10)
}
function slide(world: R.World, f: (typeof faults)[number]) {
  basin.falls++
  basin.shock = 1
  for (let i = 0; i < 10; i++) {
    const across = (i - 4.5) * 2.9,
      r = i % 4 === 0 ? 1.56 : 0.42 + Math.random() * 0.65
    const x = f.p.x + f.dx * 18 + f.dz * across,
      z = f.p.z + f.dz * 18 - f.dx * across
    const speed = 6.6 + Math.random() * 5
    crumble(world, x, 11 + Math.random() * 9, z, -f.dx * speed, -f.dz * speed, r)
  }
  f.cooldown = 28
  tell('Rockfall · dodge or Pulse', 2.9)
}
// The blast dislodges loose stone and pushes existing debris away from the car.
export function blastBasin(p: T.Vector3, radius: number) {
  if (trip.map !== 1 || trip.stage >= 0) return
  for (const f of faults) {
    if (!f.cooldown && p.distanceToSquared(f.p) < (radius + 15) ** 2) f.delay = 0.06
  }
  for (const o of stones) {
    const q = o.body.translation()
    if (rockSize.set(q.x - p.x, q.y - p.y, q.z - p.z).lengthSq() > radius * radius) continue
    rockSize.y = Math.max(rockSize.y, 3)
    o.body.setLinvel(rockSize.normalize().multiplyScalar(26), true)
    o.life = Math.min(o.life, 3.5)
  }
}
let lastStrike = 0
export function cliffStrike(world: R.World, p: T.Vector3, normal: T.Vector3, strength: number) {
  if (trip.map !== 1 || strength < 11 || trip.stage >= 0 || lastStrike > basin.time) return
  lastStrike = basin.time + 1
  for (let i = 0; i < 7; i++) {
    const d = Math.random() * 6 - 3
    crumble(
      world,
      p.x + normal.x * 2.8 + d * normal.z,
      Math.max(1.6, p.y) + Math.random() * 5,
      p.z + normal.z * 2.8 - d * normal.x,
      normal.x * 5 + Math.random() * 6 - 3,
      normal.z * 5 + Math.random() * 6 - 3,
      0.19 + Math.random() * 0.66,
    )
  }
  blastBasin(p, 18)
}
export function nearRoad(p: T.Vector3) {
  let best = Infinity,
    index = 0,
    road = 0
  for (let i = 0; i < basinRoads.length; i++) {
    const lane = basinRoads[i]
    for (let k = 0; k < lane.length - 1; k++) {
      const d = (p.x - lane[k].x) ** 2 + (p.z - lane[k].z) ** 2
      if (d < best) {
        index = k
        best = d
        road = i
      }
    }
  }
  return { index, dist: Math.sqrt(best), road }
}
export function updateBasin(
  world: R.World,
  p: T.Vector3,
  yaw: number,
  speed: number,
  drift: boolean,
  dt: number,
  police: (c: R.Collider, origin: T.Vector3) => boolean,
) {
  if (wagons) {
    const x = trainPosition(basin.time + dt)
    const position = { x: x - 52.5, y: 19.97, z: railZ }
    if (x < trainPosition(basin.time)) wagons.setTranslation(position, true)
    wagons.setNextKinematicTranslation(position)
    for (let i = 0; i < 11; i++) {
      const visible = cutAge(i) < 0 && railInside(x - i * 10.5),
        wagon = wagons.collider(i)
      if (wagon.isEnabled() !== visible) wagon.setEnabled(visible)
    }
  }
  locate(p, dt)
  basin.time += dt
  basin.weather += dt
  basin.hold = Math.max(0, basin.hold - dt)
  const free = trip.stage < 0
  const route = nearRoad(p)
  basin.road = route.road
  basin.gravel =
    free && p.y < 0.25 && route.road === 1 && route.dist < 9 && route.index >= 108 && route.index < 256
  basin.index = route.index
  basin.nearest = route.dist
  basin.loose =
    free &&
    p.y < 0.25 &&
    route.dist > (route.road ? 9 : 14.4) &&
    cut.closestPointToPoint(p, true, foot).setY(p.y).distanceToSquared(p) > 8 ** 2
  // A moving front traverses the basin. Climbing above it restores visibility.
  const front = stormX(basin.weather)
  const air = 1 - T.MathUtils.smoothstep(p.y, 12, 81)
  const veil = free ? (1 - T.MathUtils.smoothstep(Math.abs(p.x - front), 58, 220)) * air : 0
  let plume = 0
  if (free)
    for (const f of faults) {
      f.cooldown = Math.max(0, f.cooldown - dt)
      const dx = p.x - f.p.x,
        dz = p.z - f.p.z,
        d = Math.hypot(dx, dz)
      if (f.delay > 0) {
        if ((f.delay -= dt) <= 0) slide(world, f)
      } else if (
        !f.cooldown &&
        p.y < 6 &&
        speed > 15 &&
        d < Math.min(142, speed * 3.25) &&
        d > 24 &&
        dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.73 * d
      ) {
        f.delay = Math.max(0.28, d / speed - 1.75)
        const side = Math.cos(yaw) * f.dx - Math.sin(yaw) * f.dz > 0 ? 'RIGHT' : 'LEFT'
        tell('Rockfall from ' + side + ' · ' + Math.round(d) + ' m', f.delay + 0.3)
      }
      if (f.cooldown > 20)
        plume = Math.max(
          plume,
          Math.min(1, (f.cooldown - 20) / 4) * (1 - T.MathUtils.smoothstep(d, 12, 57)) * air,
        )
    }
  basin.dust = Math.max(veil, plume * 0.78)
  if (free && veil > 0.04 && veil < 0.24 && front < p.x && basin.hold <= 0)
    tell('Dust front · ' + Math.round(p.x - front) + ' m west', 1)
  if (veil > 0.24 && basin.hold <= 0) tell('Sandstorm · reduced sight', 1)
  if ((spray -= dt) <= 0) {
    spray = 0.065
    if ((drift || basin.loose || basin.gravel) && Math.abs(speed) > 6 && p.y < 0.2) {
      for (const s of [-1, 1])
        puff(
          p.x + Math.sin(yaw) * 2 + Math.cos(yaw) * s,
          0.32,
          p.z + Math.cos(yaw) * 2 - Math.sin(yaw) * s,
          4.4,
        )
    }
    const engine = trainPosition(basin.time)
    if (railInside(engine) && Math.abs(engine - p.x) < 240 && Math.abs(p.z - railZ) < 210) {
      puff(engine - 2, 22.7, railZ, 3)
      puff(engine - 4, 18.3, railZ + 1.75, 1.4)
    }
    if (veil > 0.06)
      puff(p.x + Math.random() * 38 - 23, Math.random() * 4, p.z + Math.random() * 32 - 16, 13 * veil)
    for (const f of faults) if (f.delay > 0) puff(f.p.x + f.dx * 19, 14, f.p.z + f.dz * 19, 13)
  }
  for (let i = stones.length - 1; i >= 0; i--) {
    const o = stones[i]
    if ((o.life -= dt) <= 0) {
      world.removeRigidBody(o.body)
      stones.splice(i, 1)
      continue
    }
    if (o.body.isSleeping()) continue
    const q = o.body.translation(),
      v = o.body.linvel()
    // Rapier uses a common road plane. Retire debris as it clears the rim
    // so it cannot settle invisibly over the water.
    if (q.y < 1.5 && inGorge(q.x, q.z)) {
      puff(q.x, -1, q.z, 4)
      world.removeRigidBody(o.body)
      stones.splice(i, 1)
      continue
    }
    if (o.lastY < -3 && v.y > -0.7) {
      basin.shock = Math.max(
        basin.shock,
        Math.min(1, -o.lastY * 0.06) * Math.max(0, 1 - Math.hypot(q.x - p.x, q.z - p.z) / 66),
      )
      for (let j = 0; j < 4; j++) puff(q.x, q.y, q.z, 5 + o.scale.x * 6)
    }
    o.lastY = v.y
    if (o.scale.x > 0.6 && !o.hit && q.y < 4)
      world.contactPairsWith(o.body.collider(0), (c) => {
        if (!o.hit && c.parent()?.isKinematic() && police(c, rockSize.set(q.x, q.y, q.z))) {
          o.hit = true
          basin.disabled++
          tell('Rockfall · patrol disabled', 1.8)
        }
      })
  }
  for (const a of puffs)
    if (a.age < 2.6) {
      a.age += dt
      a.p.addScaledVector(a.v, dt)
    }
}
export function basinView(cam: T.Camera) {
  drawGuide()
  freight(basin.time)
  moveWall(basin.weather, trip.stage < 0)
  if (chips.material.map !== sandstone) {
    chips.material.map = sandstone
    chips.material.needsUpdate = true
  }
  chips.count = shadows.count = dust.count = 0
  for (const o of stones) {
    const q = o.body.translation(),
      r = o.body.rotation()
    tmp.position.set(q.x, q.y, q.z)
    tmp.quaternion.set(r.x, r.y, r.z, r.w)
    tmp.scale.copy(o.scale).multiplyScalar(Math.min(1, o.life * 2))
    tmp.updateMatrix()
    chips.setMatrixAt(chips.count++, tmp.matrix)
    tmp.quaternion.identity()
    tmp.position.y = 0.048
    tmp.scale.set(5, 1, 5).multiplyScalar(o.scale.x)
    tmp.updateMatrix()
    shadows.setMatrixAt(shadows.count++, tmp.matrix)
  }
  tmp.quaternion.copy(cam.quaternion)
  for (const a of puffs)
    if (a.age < 2.6) {
      const t = a.age / 2.6
      tmp.position.copy(a.p)
      tmp.scale.setScalar(a.size * (0.54 + 1.55 * t) * Math.min(1, (1 - t) * 2.4))
      tmp.updateMatrix()
      dust.setMatrixAt(dust.count++, tmp.matrix)
    }
  for (const m of [chips, shadows, dust]) if (m.count) m.instanceMatrix.needsUpdate = true
}
