import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { elevation, slope } from './grades.ts'
import { contract, pace } from './empire-rules.ts'
import { wakeState, wakeStep } from './slipstream.ts'

const clamp = T.MathUtils.clamp
const up = new T.Vector3(0, 1, 0)
const orient = new T.Quaternion()
const aim = new T.Vector3(),
  tangent = new T.Vector3(),
  future = new T.Vector3()
export const opponent = {
  active: false,
  progress: 0,
  nextGate: 0,
  speed: 0,
  contacts: 0,
  recoveries: 0,
  wake: wakeState(),
  gap: 0,
  offset: 0,
  passing: 0,
  stuck: 0,
  reverse: 0,
  hit: 0,
}
const r = opponent
let physics: R.World,
  rigid: R.RigidBody,
  mesh: T.Group,
  map = 0,
  paid = false,
  profile = contract(0)
let path: T.Vector3[],
  gates: T.Vector3[],
  spacing = 1,
  cursor = 0,
  lane = -3.6,
  yaw = 0
let touching = false,
  rejoinDelay = 0,
  farthest = 0
export function initOpponent(world: R.World, shape: R.ColliderDesc) {
  physics = world
  rigid = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setGravityScale(0).lockRotations().setCcdEnabled(true),
  )
  world.createCollider(shape, rigid)
  rigid.setEnabled(false)
}
export function stopOpponent() {
  if (!r.active) return
  rigid.setEnabled(false)
  mesh.visible = false
  r.active = false
  Object.assign(r.wake, wakeState())
}
export function opponentHit(other: R.Collider) {
  return r.active && other.handle === rigid.collider(0).handle
}
export function gridOpponent(
  root: T.Group,
  id: number,
  stake: boolean,
  route: T.Vector3[],
  targets: T.Vector3[],
) {
  mesh = root
  mesh.visible = true
  map = id
  paid = stake
  profile = contract(map)
  gates = targets
  path = route
  spacing = path.reduce((n, p, i) => (i ? n + p.distanceTo(path[i - 1]) : 0), 0) / (path.length - 1)
  yaw = cursor = 0
  lane = -3.6
  touching = false
  rejoinDelay = farthest = 0
  Object.assign(r, {
    active: true,
    progress: 0,
    nextGate: 0,
    speed: 0,
    contacts: 0,
    recoveries: 0,
    gap: 0,
    offset: 0,
    passing: 0,
    stuck: 0,
    reverse: 0,
    hit: 0,
  })
  Object.assign(r.wake, wakeState())
  mesh.position.copy(path[0])
  mesh.position.x += lane
  mesh.rotation.set(0, 0, 0, 'YXZ')
  rigid.setTranslation(mesh.position, true)
  rigid.setRotation(mesh.quaternion, true)
  rigid.setLinvel({ x: 0, y: 0, z: 0 }, true)
  rigid.setEnabled(true)
}
function sample(s: number, out: T.Vector3) {
  const k = clamp(s, 0, path.length - 1),
    i = Math.min(path.length - 2, Math.floor(k))
  return out.copy(path[i]).lerp(path[i + 1], k - i)
}
// Only project onto adjacent segments. A shortcut past a hairpin must
// never move the rival to the wrong side of the circuit.
function locate(x: number, z: number) {
  const start = Math.floor(cursor)
  let nearest = Infinity
  for (let i = Math.max(0, start - 3); i <= Math.min(start + 3, path.length - 2); i++) {
    const a = path[i],
      b = path[i + 1],
      dx = b.x - a.x,
      dz = b.z - a.z
    const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
    const distance = (x - a.x - dx * u) ** 2 + (z - a.z - dz * u) ** 2
    if (distance < nearest) {
      nearest = distance
      cursor = i + u
    }
  }
}
// If a collision sends the opponent past a gate or traps it off-road,
// return it to clear tarmac behind that gate. Never advance its race position.
function rejoin(player: T.Vector3, gateIndex: number) {
  const start = Math.max(0, Math.min(cursor, gateIndex) - 20 / spacing)
  sample(start, aim)
  sample(start + 4 / spacing, tangent)
    .sub(aim)
    .normalize()
  const heading = Math.atan2(-tangent.x, -tangent.z)
  orient.setFromAxisAngle(up, heading)
  for (const side of [-3.6, 3.6, 0]) {
    const x = aim.x - side * tangent.z,
      z = aim.z + side * tangent.x
    const y = elevation(map, x)
    if (Math.hypot(x - player.x, z - player.z) < 8) continue
    if (
      physics.intersectionWithShape(
        { x, y: y + 0.7, z },
        orient,
        new R.Cuboid(1.24, 0.65, 2.6),
        undefined,
        undefined,
        undefined,
        rigid,
      )
    )
      continue
    cursor = farthest = start
    yaw = heading
    lane = side
    rigid.setTranslation({ x, y, z }, true)
    rigid.setRotation(orient, true)
    rigid.setLinvel({ x: 0, y: 0, z: 0 }, true)
    r.recoveries++
    r.passing = r.stuck = r.reverse = r.speed = 0
    touching = false
    wakeStep(r.wake, 0, 0, 0, false, true)
    return
  }
}
export function steerOpponent(
  dt: number,
  player: T.Vector3,
  playerYaw: number,
  speed: number,
  started: boolean,
) {
  if (!r.active || !started) return
  const p = rigid.translation(),
    v = rigid.linvel()
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const dx = player.x - p.x,
    dz = player.z - p.z
  const gap = (r.gap = dx * sin + dz * cos),
    offset = (r.offset = dx * cos - dz * sin)
  const aligned = Math.abs(player.y - p.y) < 1.8 && Math.cos(playerYaw - yaw) > 0.86
  const old = -sin * v.x - cos * v.z
  wakeStep(r.wake, dt, gap, Math.abs(offset), aligned && speed > 12 && old > 12, touching)
  r.hit = Math.max(0, r.hit - dt)
  r.passing = Math.max(0, r.passing - dt)
  r.reverse = Math.max(0, r.reverse - dt)
  locate(p.x, p.z)
  const gate = gates[r.nextGate]
  if (!gate) return
  const gateIndex = map
    ? Math.round(((r.nextGate + 0.5) / gates.length) * (path.length - 1))
    : (r.nextGate + 1) / gates.length
  if (cursor <= gateIndex && (cursor - farthest) * spacing > 3) {
    farthest = cursor
    rejoinDelay = 0
  }
  rejoinDelay += dt
  if (rejoinDelay >= 5 || ((cursor - gateIndex) * spacing > 15 && rejoinDelay > 0.2)) {
    rejoinDelay = 0
    rejoin(player, gateIndex)
    return
  }
  const gateDist = Math.hypot(p.x - gate.x, p.z - gate.z)
  if (gateDist < 12 && Math.abs(p.y - elevation(map, gate.x)) < 5) {
    r.nextGate++
    if (r.nextGate === gates.length) {
      r.progress = 1
      return
    }
  }
  const end = map ? (path.length - 1) * (1 - 0.5 / gates.length) : path.length - 1
  r.progress = Math.min(0.999, cursor / end)
  const look = clamp(Math.abs(old) * 0.4, 9, 26)
  sample(cursor + look / spacing, aim)
  sample(cursor + (look + 4) / spacing, tangent)
    .sub(aim)
    .normalize()
  sample(cursor + (look + 24) / spacing, future)
    .sub(aim)
    .normalize()
  const bend = Math.min(1, Math.abs(tangent.x * future.z - tangent.z * future.x) * 3.2)
  // Commit to an outside lane before reaching a slower car. Hold the
  // decision through the pass so the driver cannot weave across the player.
  if (
    !r.passing &&
    aligned &&
    gap < 0 &&
    gap > -Math.max(18, old * 0.9) &&
    Math.abs(offset) < 3.5 &&
    old > speed - 1
  ) {
    lane = offset > 0 ? -4.8 : 4.8
    r.passing = 2.1
  }
  if (!r.passing && Math.abs(gap) > 9) lane = T.MathUtils.damp(lane, -1.1, 1.8, dt)
  aim.x -= lane * tangent.z
  aim.z += lane * tangent.x
  const desired = Math.atan2(p.x - aim.x, p.z - aim.z)
  const error = Math.atan2(Math.sin(desired - yaw), Math.cos(desired - yaw))
  const turn = clamp(error * 5, -2.25, 2.25)
  yaw += turn * dt
  const goal =
    pace(profile.group, profile.rank, profile.boss, r.progress, bend, paid) *
    clamp(1 - Math.abs(error) * 0.65, 0.36, 1)
  r.stuck = old < 2 && !r.reverse ? r.stuck + dt : 0
  if (r.stuck > 1.55) {
    r.reverse = 0.78
    r.stuck = 0
    r.recoveries++
    lane = lane < 0 ? 4.8 : -4.8
    r.passing = 2.6
  }
  const acceleration = old < 18 ? 14 + profile.group : 9 + profile.group + (profile.boss ? 2 : 0)
  r.speed = clamp(r.reverse ? -8 : goal, old - 24 * dt, old + acceleration * dt)
  // Preserve lateral impact velocity, then let tyre grip settle the car.
  const lateral = (cos * v.x - sin * v.z) * Math.exp(-dt * 8)
  const vx = -Math.sin(yaw) * r.speed + Math.cos(yaw) * lateral
  const vz = -Math.cos(yaw) * r.speed - Math.sin(yaw) * lateral
  rigid.setRotation(orient.setFromAxisAngle(up, yaw), true)
  rigid.setLinvel({ x: vx, y: (elevation(map, p.x + vx * dt) - p.y) / dt, z: vz }, true)
}
export function syncOpponent(world: R.World, player: R.RigidBody) {
  if (!r.active) return
  const p = rigid.translation()
  mesh.position.set(p.x, p.y + 0.025, p.z)
  mesh.rotation.set(Math.atan(-Math.sin(yaw) * slope(map, p.x)), yaw, 0, 'YXZ')
  let hit = false
  if (Math.abs(r.gap) < 8 && Math.abs(r.offset) < 6) {
    world.contactPair(player.collider(0), rigid.collider(0), (m) => {
      if (m.numSolverContacts()) hit = true
    })
  }
  if (hit && !touching) {
    r.contacts++
    r.hit = 0.65
    r.passing = 1.4
    lane = r.offset >= 0 ? -4.8 : 4.8
    wakeStep(r.wake, 0, 0, 0, false, true)
  }
  touching = hit
}
