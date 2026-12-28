import {burnout} from './burnout'
import { roofPanels, eave, halfSpan, halfRun } from './covered-road'
import { signature } from './signature-buildings'
import { wreckLayer } from './patrol-wreck'
import {collectLights,trafficLighting} from './traffic-lighting'
import {meteor} from './meteor-rules'
import {invasion} from './invasion-rules'
import {hunt} from './hunt-rules.ts'
import {death} from './death-rules'
import {raid} from './highway-rules'
import { crossingAlert, floodGap } from './evacuation'
import { stormView } from './squall-view'
import { floodDepth, sampleStorm, squall } from './squall'
import {fireScene} from './fire-scene'
import { emergency } from './dispatch'
import { mobile } from './mobile'
import { loadSupport, weaken, advanceSupports } from './supports'
import { clearSignals, signal as broadcast, signals, crossingGap, rearSiren } from './street-response'
import {lantern} from './lantern-course'
import {skyRun} from './skyport-course'
import {initSlide,resetRockfall,advanceSlide} from './rockslide'

import {trailOffset,trailLane} from './metro-map'
import {initFreight,stopFreight,chaseStep,freight} from './freight-run'
import { deckAt, linkHeight, linkSlope } from './sky-link'
import { stripRun } from './night-strip'
import { detach, travel, dropped, quayClearance } from './quay'
import {
  paradise,
  clearParadise,
  advanceBlasts,
  fractureDeck, advanceDeck, bridgeClearance,
  ignite,
  spans,
  targets,
  gap,
  delay,
} from './paradise-rules'
import { live as outbreakLive, run as outbreak } from './outbreak-rules'
import { approach, boxGap, collisionMotion } from './road-safety'
import { trainLive, run as trainRun, ride, engine, chargeCars, travelStep } from './train-rules'
import { running as volcanoLive, roadZ, stepVolcano } from './volcano-rules'
import { floodActive, stepFlood, tide, shoreline, readyForFlight } from './surge-rules'
import { titan, titanLive, stepTitan } from './titan-rules'
import { approachLimit } from './skyjack-rules'
import { convoy, targetSpeed } from './apocalypse-rules'
import { heistDrive, bindHeist, clearHeistPhysics } from './heist-physics'
import { depth } from './heist-rules'
import { wingTrails } from './wing-trails'
import { adrenaline, resetCharge } from './adrenaline'
import { elevation, slope } from './grades.ts'
import {
  vault,
  activeRun,
  droneStrike,
  runPulse,
  runFrame,
  chargeDrift,
  clearRun,
  loseRun,
} from './vault'
import { trainX, railZ, trestles, bridges, riverX, cabins, inGorge, sideRoads } from './basin-map'
import { basin, resetBasin, updateBasin, cliffStrike, blastBasin } from './ember'

import { trial, trialStep, tuneCrystal, resetTrial } from './trials'
import { themeFor } from './realms'
import { expedition as trip, beginWorld, boostLevel } from './league'
import { parkStep, obstacles, loadPark, detonate } from './outlands'
import {
  brokenWindows,
  clearWindows,
  front,
  rear,
  faces,
  frontFace,
  shatter,
  perimeter,
  bayWidth,
} from './frontage'
import { serviceVehicle, serviceBrake } from './transit'
import { setGoal } from './city-gps'
import { boroughAt, crossing } from './boroughs'
import { cityWalls, linkWalls } from './streetscape'
import {
  cityRoute,
  inHills,
  onRidge,
  ridge,
  inArcade,
  specialBlock,
  noSpan,
  onPad,onRunway,
  padApproach,
  pad,
  localTime,
  rushHour,
} from './metro-map'
import { gantries, portBuildings } from './bay'
import { rush, course } from './overdrive'
import { beginShot, clearShot } from './action-camera'
import { rotation, traction, slide as handling, resetSlide } from './handling'
import { pivot, stunt, stuntStep, contact, poseStunt, resetStunt, avenue } from './stunts'
import {
  splash,
  deepWater,
  wreck as sinking,
  startFall,
  stopFall,
  fall,
  brokenRail,
  railId as guardId,
} from './overboard'
import { fail, failures } from './collapse'
import {
  airSupport,
  pedestrianAlert,
  pitContact,
  heat,
  crime,
  units,
  strip,
  disableUnit,
  pursuit,
  resetPolice,
} from './pursuit'
import {
  streets,
  ruins,
  destruction,
  stress,
  lot,
  collapse,
  rebuild,
  demolitionFX,
  type Site,
} from './demolition'
import { wheelLot, district, lotId, plaza, railId, tunnelId } from './blocks'
import { clearReplay, recordLab, recordContact } from './replay'
import { advanceSignals, centralLight, lightFor, resetSignals } from './signals'
import {contactGrip} from './forecast'
import { climate } from './climate'
import { beams } from './beams'
import {
  portStart,
  shore,
  highway,
  at,
  unit,
  count,
  span,
  nearest,
  islandHeight,
  beacon,
} from './geography'
import { roll, resetRoll, startRoll, rollStep } from './air-roll'
import { chaos, resetChaos } from './chaos-state'
import { dive, endDive, pilot } from './submersible'
import { floorY, roof, roofStep, resetRoof, roofStart } from './roof-run'
import { garage, cars, earn } from './garage'
import { coachwork } from './coachwork'
import R from '@dimforge/rapier3d-compat'
import { initOpponent, opponent, opponentHit, steerOpponent, syncOpponent, stopOpponent } from './duel'
import * as T from 'three'
import { scene, player, cam, flying, pedestrians, worldTime } from './scene'
import { grid, edge, lane, towers, covered, onRoad, terminus, stationTerrace, railZ as stationZ } from './blocks'
import { collide, restore, effects, glass, impactSite, wingWear, tyres } from './crash'
import { labX, labZ, panes, buildLab } from './impact-lab'
import { batch } from './vehicle'
import { car, basic } from './car'

export const ridgeAlert={pending:false}
export const steering = { assisted: true, reserveLane: false, circuit: false, baySprint: false }
const kit = coachwork(player.body)
const trails = wingTrails(scene)
export const power = { left: 0, cooldown: 0 }
export const currentCar = () => (heistDrive.loan >= 0 ? heistDrive.loan : garage.selected)
export function setModel() {
  kit.fit(currentCar(), player.paint.color)
}
const activePower = (id: number) => currentCar() === id && power.left > 0
const armoured = () => activePower(2) || activePower(5) || activePower(13)
function blink() {
  if (stunt.duration || (!state.flying && (Math.abs(pos.y) > 0.12 || onRidge(pos.x, pos.z)))) return 0
  const direction = new T.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw))
  const hit = world.castShape(
    pos.clone().setY(pos.y + 0.72),
    player.root.quaternion,
    direction,
    new R.Cuboid(state.flying ? 4.32 : 1.09, 0.64, 2.45),
    0,
    42,
    true,
    undefined,
    undefined,
    undefined,
    body,
  )
  let reach = hit ? Math.max(0, hit.time_of_impact - 0.55) : 42
  for (let d = 1; d <= Math.ceil(reach); d++) {
    const x = pos.x + direction.x * d,
      z = pos.z + direction.z * d
    if (
      !state.flying &&
      (trip.map ? Math.abs(elevation(trip.map, x) - pos.y) > 0.12 : onRidge(x, z) || deepWater(x, z))
    ) {
      reach = d - 1
      break
    }
  }
  if (reach < 4) return 0
  fx.pulse(pos, 4)
  pos.addScaledVector(direction, reach)
  body.setTranslation(pos, true)
  fx.pulse(pos, 6)
  return Math.round(reach)
}
function surface() {
  endDive()
  state.target = 16
  state.lift = 1
  state.manual = false
  power.left = 0
  body.setTranslation(pos, true)
  body.setRotation(player.root.quaternion, true)
  body.setLinvel(
    { x: -Math.sin(state.yaw) * state.speed, y: state.climb, z: -Math.cos(state.yaw) * state.speed },
    true,
  )
  body.setEnabled(true)
}
export function cancelPower() {
  if (dive.active) {
    pos.y = Math.max(8, pos.y)
    surface()
  }
  power.left = 0
  heat.jam = 0
}
export function activate() {
  if (invasion.active) return 'Alien Invasion · Pulse only'
  if (hunt.active) return 'Storm Hunters · Nitro and Pulse only'
  if (meteor.active) return "Evacuation · Nitro and shield only"
  if (death.active) return 'Death Highway · Nitro and Pulse only'
  if (stripRun.crew>=0) return 'Midnight series · Nitro only'
  if (outbreakLive()) return 'Use mounted weapon'
  if (trainLive()) return 'Use Pulse on the train'
  if (heistDrive.below) return 'Power offline underground'
  if (dive.active) {
    dive.rising = true
    return 'Surfacing'
  }
  const id = currentCar()
  if (!heat.free || !id || power.cooldown > 0) return ''
  if (state.damage >= 100) return 'Repair required'
  if (state.folded) return 'Open wings first'
  if (id === 3 && !heat.level) return 'Jam needs an active pursuit'
  let message = ''
  if (id === 4) {
    if (!heat.level) return 'Cloak needs a pursuit'
    heat.capture = 0
  }
  if (id === 6) {
    const distance = blink()
    if (!distance) return 'Blink blocked • Find a clear path'
    message = 'Blink  /  ' + distance + ' m'
  }
  if (id === 7) skyfall(43)
  if (id === 8) {
    if (state.damage < 1) return 'Drain needs hull damage'
    const amount = Math.min(state.damage, 35)
    state.damage -= amount
    state.fuel = Math.min(100, state.fuel + amount * 2)
  }
  if (id === 9) {
    if (rush.active || trip.stage >= 0 || track.active || activeRun())
      return 'Jet locked during this event'
    if (!state.flying) {
      const result = flight()
      if (!state.flying) return result
    }
    state.target = Math.min(235, Math.max(state.target, pos.y + 65))
  }
  if (id === 11 && chaos.active) return 'Dive unavailable during Chaos'
  if (id === 11) {
    if (
      trip.map ||
      !state.flying ||
      !deepWater(pos.x, pos.z) ||
      rush.active ||
      track.active ||
      activeRun()
    )
      return 'Fly over deep water in Neon City'
    clearRoll()
    dive.active = true
    dive.rising = false
    state.target = -32
    state.boost = state.drift = state.manual = false
    state.speed = clamp(state.speed, -12, 24)
    body.setEnabled(false)
  }
  if (id === 12) state.fuel = Math.min(100, state.fuel + 40)
  if (id === 13) state.damage = Math.max(0, state.damage - 18)
  const car = cars[id]
  power.left = car.duration
  power.cooldown = car.cooldown * (1 - 0.09 * boostLevel(5))
  if (id === 3 || id === 4 || id === 15) heat.jam = car.duration
  if (armoured()) strip.flat = 0
  return message || car.power + '  /  ' + car.duration + 's'
}
export const keys = new Set<string>()
export const state = {
  stopAssist: false,
  pickupDistance: Infinity,
  guide: 0,
  speed: 0,
  steer: 0,
  yaw: 0,
  damage: 0,
  fuel: 100,
  boost: false,
  drift: false,
  impact: 0,
  shake: 0,
  target: 0,
  folded: false,
  flying: false,
  climb: 0,
  lift: 0,
  manual: false,
}
const rails = new Map<number, R.Collider>(),
  guards = new Map<number, number>()
let response:ReturnType<typeof emergency>
let evacuationSent = false
let world: R.World, body: R.RigidBody, titanBody: R.RigidBody
export const { lab, screens } = buildLab(scene)
let testWall: R.Collider
const wingBoxes: R.Collider[] = []
scene.add(wreckLayer)
const fx = demolitionFX(scene)
const fires=fireScene(scene)
const stormFrame = stormView(scene)
export function combatBurst(point: T.Vector3) {
  fx.burst(point)
}
const locations = new Map<number, Site>()
type Parcel = { site: Site; shapes: R.Collider[] }
const parcels = new Map<string, Parcel>()
let impactSpin = 0,
  secondaryHit = 0
// Keep the intact ground floor cheap. Replace only damaged lots and recreate
// their openings from the same bitmask when streaming the block back in.
function groundFloor(parcel: Parcel, block: R.RigidBody) {
  const { site, shapes } = parcel
  for (let i = shapes.length - 1; i >= 0; i--) {
    const c = shapes[i]
    if (facades.get(c.handle) !== 'Storefront') continue
    locations.delete(c.handle)
    facades.delete(c.handle)
    world.removeCollider(c, false)
    shapes.splice(i, 1)
  }
  const wall = (x: number, z: number, w: number, d: number, kind = 'Storefront') => {
    const c = world.createCollider(
      R.ColliderDesc.cuboid(w / 2, 2.42, d / 2)
        .setTranslation(site.x + x, 2.42, site.z + z)
        .setFriction(0.12),
      block,
    )
    shapes.push(c)
    locations.set(c.handle, site)
    facades.set(c.handle, kind)
  }
  if (!brokenWindows.has(site.id)) return wall(0, 0, 2 * front, 2 * front)
  if (!shapes.some((c) => facades.get(c.handle) === 'Shop interior')) {
    if (terminus(site.x, site.z)) {
      // After glass breaks, the side shops retain their shallow rear wall.
      // The centre bay extends to the reception desk, five metres inside.
      for (const hand of [-1, 1])
        wall(0, hand * (rear + 7) / 2, rear * 2, rear - 7, 'Shop interior')
      const recess = 5 - (front - rear)
      wall(Math.sign(site.x) * recess / 2, 0, rear * 2 - recess, 14, 'Shop interior')
    } else wall(0, 0, 2 * rear, 2 * rear, 'Shop interior')
  }
  perimeter(site.id, wall)
}
const forces = new Map<number, (typeof units)[number]>()
const patrols = units.map((u) => {
  scene.add(u.root)
  return { unit: u, rigid: undefined as R.RigidBody | undefined }
})
let clockWall: R.Collider
const facades = new Map<number, string>()
export const track = { active: false, broken: 0, hit: false, kmh: 0 }
let pickupHold = false
const step = 1 / 90
let accumulator = 0
const clamp = T.MathUtils.clamp
const vehCollider = () =>
  R.ColliderDesc.cuboid(1.07, 0.65, 2.4).setTranslation(0, 0.66, 0).setFriction(0.08).setRestitution(0.15)
const districtShapes: R.Collider[] = []
const cargoBodies: R.RigidBody[] = []
const loadPoint = new T.Vector3()
const loadRotation = new T.Quaternion()
const loadAxis = new T.Vector3(0, 0, 1)
function moveFreight() {
  for (let i = 0; i < cargoBodies.length; i++) {
    const crane = gantries[i], rigid = cargoBodies[i]
    const nearby = !trip.map && Math.abs(pos.x - 701) < 90 && Math.abs(pos.z - crane.z) < 86
    if (!nearby) {
      if (rigid.isEnabled()) rigid.setEnabled(false)
      continue
    }
    if (crane.age < 0) travel(crane, worldTime.value, i)
    const pose = crane.age < 0 ? null : dropped(crane, crane.age)
    loadPoint.set(pose?.x ?? crane.x, pose?.y ?? crane.y, crane.z)
    loadRotation.setFromAxisAngle(loadAxis, pose?.roll ?? 0)
    if (!rigid.isEnabled()) {
      rigid.setTranslation(loadPoint, true)
      rigid.setRotation(loadRotation, true)
      rigid.setEnabled(true)
    }
    rigid.setNextKinematicTranslation(loadPoint)
    rigid.setNextKinematicRotation(loadRotation)
  }
}
const dockColliders = new Map<number, (typeof gantries)[number]>()
function dropGantry(crane: (typeof gantries)[number],causedByPlayer=true) {
  if (crane.age >= 0) return
  travel(crane, worldTime.value, gantries.indexOf(crane))
  detach(crane)
  crane.age = 0
  for (const [handle, owner] of dockColliders)
    if (owner === crane) world.getCollider(handle).setEnabled(false)
  fx.burst(new T.Vector3(690, 20, crane.z), true)
  if(causedByPlayer){crime(35);destruction.objects++;heat.noise=1}
}
function blastDocks(p: T.Vector3, radius: number) {
  if (p.x < 665 - radius || p.x > 750 + radius) return
  for (const crane of gantries) {
    if (crane.age >= 0 || Math.abs(p.z - crane.z) > radius + 11) continue
    if (
      crane.beams.some(
        (m) => Math.hypot(m.elements[12] - p.x, m.elements[13] - p.y, m.elements[14] - p.z) < radius,
      )
    )
      dropGantry(crane)
  }
}
export async function init() {
  await R.init()
  world = new R.World({ x: 0, y: -9.81, z: 0 })
  scene.add(strip.root,airSupport.root)
  fx.bind(world)
  world.timestep = step
  body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setGravityScale(0).lockRotations().setCcdEnabled(true),
  )
  world.createCollider(vehCollider(), body)
  titanBody = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
  world.createCollider(
    R.ColliderDesc.cuboid(2.25, 2.24, 7.5).setTranslation(0, 2.35, 0).setRestitution(0.09),
    titanBody,
  )
  titanBody.setEnabled(false)
  bindHeist(world, body)
  initOpponent(world, vehCollider())
  for (const side of [-1, 1]) {
    const c = world.createCollider(
      R.ColliderDesc.cuboid(1.61, 0.12, 0.59)
        .setTranslation(side * 2.68, 0.74, 1.02)
        .setDensity(0)
        .setRestitution(0.18)
        .setEnabled(false),
      body,
    )
    wingBoxes.push(c)
  }
  testWall = world.createCollider(
    R.ColliderDesc.cuboid(16, 19, 10)
      .setTranslation(labX, 19, labZ - 10)
      .setRestitution(0.22)
      .setEnabled(false),
  )
  facades.set(testWall.handle, 'Test tower')
  for (const k of [-1, 1]) {
    world.createCollider(R.ColliderDesc.cuboid(3, 260, 2200).setTranslation((edge + 3) * k, 0, 0))
    world.createCollider(R.ColliderDesc.cuboid(2200, 260, 3).setTranslation(0, 0, (edge + 3) * k))
  }
  world.createCollider(R.ColliderDesc.cuboid(2100, 1, 2100).setTranslation(0, -1, 0))
  function wall(x: number, y: number, z: number, w: number, h: number, d: number, heading = 0, roll=0) {
    return world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setRotation(new T.Quaternion().setFromEuler(new T.Euler(0,heading,roll)))
        .setFriction(0.05),
    )
  }
  for (const box of [...cityWalls,...linkWalls]) districtShapes.push(wall(...box))
  for (let i = 0; i < count; i += 2) {
    const a = highway[i],
      b = highway[Math.min(count, i + 2)]
    const heading = Math.atan2(a.x - b.x, a.z - b.z)
    for (const k of [-1, 1]) {
      const p = at((i + 1) * unit, 10.42 * k)
      const rail = wall(p.x, 0.42, p.z, 0.88, 0.99, unit * 2.42, heading)
      const id = guardId(i, k)
      rails.set(id, rail)
      guards.set(rail.handle, id)
    }
  }

  for (const crane of gantries)
    for (const beam of crane.beams) {
      const size = new T.Vector3(),
        point = new T.Vector3(),
        q = new T.Quaternion()
      beam.decompose(point, q, size)
      const shape = world.createCollider(
        R.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2)
          .setTranslation(point.x, point.y, point.z)
          .setRotation(q)
          .setFriction(0.12),
      )
      dockColliders.set(shape.handle, crane)
    }
  for (const crane of gantries) {
    const rigid = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    world.createCollider(R.ColliderDesc.cuboid(5, 1.5, 1.5).setFriction(0.32), rigid)
    rigid.setEnabled(false)
    cargoBodies.push(rigid)
  }
  clockWall = wall(-16.25, 24.6, -20, 9.6, 9.6, 0.6)
  wall(652, 0.4, 0, 1, 1, 1258)
  for (const k of [-1, 1]) wall(652, 0.4, k * 1326, 1, 1, 1350)
  wall(beacon.x, 46, beacon.z, 11, 96, 11)
  for (const d of [381, 581, span - 566, span - 356]) {
    for (let h = 4; h < 56; h += 4)
      for (const k of [-1, 1]) {
        const p = at(d, k * (11.8 - (h - 1) * 0.194))
        wall(p.x, h + 2, p.z, 2.6, 4, 2.9, highway[Math.round(d / unit)].angle)
      }
    const p = at(d)
    wall(p.x, 47, p.z, 9, 2.4, 2.7, highway[Math.round(d / unit)].angle)
  }
  for (const a of patrols) {
    a.rigid = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    world.createCollider(vehCollider(), a.rigid)
    a.rigid.setEnabled(false)
    forces.set(a.rigid.handle, a.unit)
  }
  for (const a of bayTraffic) {
    a.rigid = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    world.createCollider(vehCollider(), a.rigid)
  }
  for (const a of traffic) {
    a.rigid = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    const length = a.root.userData.length
    world.createCollider(
      length
        ? R.ColliderDesc.cuboid(1.12, 1.31, length)
            .setTranslation(0, 1.35, 0)
            .setFriction(0.12)
            .setRestitution(0.13)
        : vehCollider(),
      a.rigid,
    )
  }
  response=emergency(scene,world)
  initSlide(scene,world)
  initFreight(world,scene)
  reset(false, 247, portStart)
}
// Stream solid cores for the settled heaps. Only add them after the wreckage
// lands, and leave space around any car already crossing the lot.
const heaps = new Map<string, R.Collider>()
function rubbleContacts() {
  for (const [id, c] of heaps) {
    const q = c.translation()
    if (Math.abs(q.x - pos.x) > 110 || Math.abs(q.z - pos.z) > 110) {
      world.removeCollider(c, false)
      heaps.delete(id)
    }
  }
  if (!ruins.size) return
  for (const s of ruins.values()) {
    if (s.kind !== 'tower' || Math.abs(s.x - pos.x) > 92 || Math.abs(s.z - pos.z) > 92) continue
    const f = failures.get(s.id)
    if (f && fx.time() - f.start < 2) continue
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const id = s.id + '/' + a + '/' + b
        if (heaps.has(id)) continue
        const x = s.x + a * 12,
          z = s.z + b * 12
        if (Math.hypot(x - pos.x, z - pos.z) < 10) continue
        const h = clamp(s.h * 0.011, 0.68, 1.48)
        const shape = world.createCollider(
          R.ColliderDesc.cuboid(3.35, h, 3.35).setTranslation(x, h, z).setFriction(0.56),
        )
        heaps.set(id, shape)
      }
  }
}
const pos = player.root.position
const fixed = new Map<string, R.RigidBody>()
// Keep the overlapping 3x3 physics neighborhood while crossing lanes.
let blockX = NaN,
  blockZ = NaN
function collisionCell(v: number, previous: number) {
  return v > previous * grid - 12 && v < (previous + 1) * grid + 12 ? previous : Math.floor(v / grid)
}
function collisionBlocks() {
  if (trip.map) return
  const i = collisionCell(pos.x, blockX),
    j = collisionCell(pos.z, blockZ)
  if (i === blockX && j === blockZ) return
  blockX = i
  blockZ = j
  const live = new Set<string>()
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      if (a > 4) continue
      const key = a + ',' + b
      live.add(key)
      if (fixed.has(key)) continue
      const block = world.createRigidBody(R.RigidBodyDesc.fixed())
      fixed.set(key, block)
      const x = (a + 0.5) * grid,
        z = (b + 0.5) * grid
      let parcel: { site: Site; shapes: R.Collider[] } | undefined
      function attach(desc: R.ColliderDesc, kind: string) {
        const shape = world.createCollider(desc.setFriction(0.1), block)
        if (kind && parcel) {
          facades.set(shape.handle, kind)
          locations.set(shape.handle, parcel.site)
          parcel.shapes.push(shape)
        }
      }
      function box(X: number, Y: number, Z: number, w: number, h: number, d: number, kind = '') {
        attach(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(X, Y, Z), kind)
      }
      for (const { site, w, h, d } of portBuildings) {
        if (Math.floor(site.x / grid) !== a || Math.floor(site.z / grid) !== b || ruins.has(site.id))
          continue
        parcel = { site, shapes: [] }
        parcels.set(site.id, parcel)
        box(site.x, site.h - h / 2, site.z, w, h, d, 'Tower')
      }
      const zone = district(x, z)
      if (a < 4)
        for (const cell of towers(x, z)) {
          const { x: X, z: Z, w, d, h, tier } = cell,
            site = lot(X, Z, h + tier)
          site.mainHeight = h
          site.width = w
          site.bodyDepth = d
          if (X === wheelLot.x && Z === wheelLot.z && !ruins.has(site.id)) {
            Object.assign(site, { h: 49, width: 42, mainHeight: 49, depth: 5, bodyDepth: 10 })
            parcel = { site, shapes: [] }
            parcels.set(site.id, parcel)
            box(X, 2, Z, 32, 4, 10, 'Midway')
            for (let k = -3; k <= 3; k++) {
              box(X + k * 6, 28, Z, 6, 2 * Math.sqrt(22 ** 2 - (k * 6) ** 2), 5, 'Wheel')
            }
          }
          if (ruins.has(site.id) || plaza(x, z, X, Z)) continue
          parcel = { site, shapes: [] }
          parcels.set(site.id, parcel)
          // Three contiguous shops share a plinth with the tower above.
          groundFloor(parcel, block)
          box(X, 9.68, Z, 43.1, 9.68, 43.1, 'Building')
          if (terminus(X, Z)) {
            const { floor, length, depth, height, z } = stationTerrace
            box(X, floor + height / 2, z, length, height, depth, 'Building')
            box(Math.sign(X) * 15.4, 4.17, Z, 2.7, .29, 14, 'Building')
          }
          // Projecting Kasumi rooms start above the shops. Keep the
          // pavement open, but stop aerial traffic and camera rays at the glass.
          if (Math.abs(X) === 38 && Math.abs(Z) === 38) {
            const sx = Math.sign(X), sz = Math.sign(Z)
            if (X > 0 && Z < 0) {
              box(15.3, 9.8, -25, 2.6, 9.4, 12, 'Building')
              box(25, 9.8, -15.3, 12, 9.4, 2.6, 'Building')
              // The other three quadrants are inside the flat wings and tower.
              attach(R.ColliderDesc.cylinder(4.7, 5).setTranslation(19, 9.8, -19), 'Building')
            } else {
              box(15.2 * sx, 9.5, 22.5 * sz, 2.8, 9.3, 17, 'Building')
              box(22.5 * sx, 9.5, 15.2 * sz, 17, 9.3, 2.8, 'Building')
            }
          }
          const design=signature(X,Z)
          if(design){
            for(const p of design){
              if(!p.solid)continue
              const half=p.yaw*.5
              attach(R.ColliderDesc.cuboid(p.w/2,p.h/2,p.d/2)
                .setRotation({x:0,y:Math.sin(half),z:0,w:Math.cos(half)})
                .setTranslation(X+p.x,p.y,Z+p.z),'Tower')
            }
            continue
          }
          box(X, (h + 14.52) / 2, Z, w, h - 14.52, d, 'Tower')
          if (zone === 'FOUNDRY') {
            for (const k of [-1, 1]) box(X + k * w * 0.26, h + 10.5, Z, 3.5, 21, 3.5, 'Tower')
          } else {
            box(X, h + tier / 2 + 0.5, Z, w * 0.7, tier + 1, d * 0.7, 'Tower')
            if ((zone === 'KASUMI' || zone === 'HIKARI') && (cell.accent === 3 || cell.accent === 6))
              box(X, h + tier + 4.5, Z, w * 0.54, 9, d * 0.53, 'Tower')
          }
        }
      const rx = a * grid,
        rz = b * grid - 38
      function spanBox(id: string, X: number, Z: number, h: number, radius: number, depth: number) {
        if (ruins.has(id)) return false
        parcel = { site: { id, x: X, z: Z, h, kind: 'span', radius, depth }, shapes: [] }
        parcels.set(id, parcel)
        return true
      }
      const center = a === 4 ? 606 : rx,
        length = a === 4 ? 92 : 160
      if (
        !noSpan(rx, rz) &&
        !inArcade(rx + 75, rz) &&
        !inArcade(rx - 75, rz) &&
        spanBox(railId(rx, rz), center, rz, 13, length / 2, 5.15)
      ) {
        box(center, 11.4, rz, length, 2.3, 10.3, 'Rail')
        if (rx === 0 && rz === stationZ) {
          box(0, 13.7, stationZ, 32, 8.8, 11, 'Station')
          for (const k of [-1, 1])
            for (const j of [-1, 1])
              box(k * 15.6, 10, stationZ + j * 4.8, 1.2, 20, 1.2, 'Pillar')
        } else for (const k of [-1, 1])
          if (rx + k * 11.9 < 639) box(rx + k * 11.9, 5, rz, 1.5, 11, 3.5, 'Pillar')
      }
      if (
        !specialBlock(rx, z) &&
        a < 4 &&
        a % 3 === 1 &&
        spanBox(tunnelId(rx, z), rx, z, 9.4, halfSpan, halfRun)
      ) {
        for(const p of roofPanels){
          attach(R.ColliderDesc.cuboid(p.length/2,.29,halfRun)
            .setRotation({x:0,y:0,z:Math.sin(p.roll/2),w:Math.cos(p.roll/2)})
            .setTranslation(rx+p.x,p.y-.16,z),'Tunnel')
        }
        for(const k of [-1,1]){
          box(rx+halfSpan*k,eave/2,z,1,eave,halfRun*2,'Tunnel')
          box(rx,7.46,z+k*halfRun,12.3,1.64,.41,'Tunnel')
        }
      }
    }
  for (const [key, o] of fixed)
    if (!live.has(key)) {
      for (let k = 0; k < o.numColliders(); k++) {
        const handle = o.collider(k).handle
        const site = locations.get(handle)
        if (site) parcels.delete(site.id)
        locations.delete(handle)
        facades.delete(handle)
      }
      world.removeRigidBody(o)
      fixed.delete(key)
    }
}
function canLand() {
  if (trip.map) return !obstacles.some((a) => Math.hypot(a.x - pos.x, a.z - pos.z) < a.r + 3)
  for (const c of heaps.values()) {
    const q = c.translation()
    if (Math.abs(q.x - pos.x) < 6 && Math.abs(q.z - pos.z) < 6) return false
  }
  if ((onPad(pos.x, pos.z)||onRunway(pos.x,pos.z)) && pos.y >= pad.y - 1) return true
  if (inHills(pos.x, pos.z)) return !covered(pos.x, pos.z) && onRidge(pos.x, pos.z)
  if (inArcade(pos.x, pos.z)) return !covered(pos.x, pos.z) && Math.abs(pos.x + 240) < 4
  if (onRoad(pos.x, pos.z)) return true
  if (!trip.map && covered(pos.x, pos.z)) return false
  for (const lot of ruins.values())
    if (lot.kind === 'tower' && Math.abs(lot.x - pos.x) < 18 && Math.abs(lot.z - pos.z) < 18) return true
  return false
}
function plunge(x: number, z: number, air: boolean) {
  player.body.rotation.set(0, 0, 0)
  clearRoll()
  startFall(pos, state.yaw, x, z, air)
  if (trip.map === 1) {
    if (activeRun()) loseRun('Lost in the river')
    sinking.angle = Math.atan2(riverX(pos.z) - pos.x, 0)
  }
  body.setEnabled(false)
  keys.clear()
  heat.free = false
  power.left = 0
  state.folded = state.flying = state.manual = state.boost = state.drift = false
  state.climb = state.target = 0
}
export function recover() {
  burnout.reset()
  if (!sinking.active) return
  keys.clear()
  clearShot()
  resetSlide()
  resetStunt()
  player.root.rotation.set(0, 0, 0, 'YXZ')
  stopFall()
  heat.free = true
  body.setEnabled(true)
  repair()
  if (trip.map === 1) {
    let dist = Infinity
    const target = new T.Vector3()
    for (const lane of sideRoads)
      for (let k = 0; k < lane.length - 1; k++) {
        const q = lane[k],
          d = Math.hypot(pos.x - q.x, pos.z - q.z)
        if (d < dist) {
          dist = d
          target.copy(q)
          state.yaw = Math.atan2(q.x - lane[k + 1].x, q.z - lane[k + 1].z)
        }
      }
    pos.copy(target)
    player.root.rotation.y = state.yaw
    state.speed = state.steer = state.lift = state.impact = state.shake = 0
    player.body.position.y = pitchRate = rollRate = heave = 0
    body.setTranslation(pos, true)
    body.setRotation(player.root.quaternion, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    return
  }
  const lane = 1.87
  if (paradise.active) {
    paradise.left = Math.max(0, paradise.left - 8)
    paradise.tows++
    if (gap(sinking.tow, 8)) sinking.tow += 48
  }
  let s = sinking.tow
  // Tow to an unoccupied stretch, leaving traffic, ruins and pursuit intact.
  for (let i = 0; i < 20; i++) {
    const candidate = clamp(sinking.tow + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 9, 30, span - 30)
    const target = at(candidate, lane)
    if (
      !gap(candidate, 8) &&
      !bayTraffic.some((c) => c.root.position.distanceToSquared(target) < 64) &&
      !units.some((u) => u.active && u.root.position.distanceToSquared(target) < 64)
    ) {
      s = candidate
      break
    }
  }
  pos.copy(at(s, lane))
  state.yaw = player.root.rotation.y = highway[Math.round(s / unit)].angle
  state.speed = state.steer = state.lift = state.impact = state.shake = 0
  player.body.rotation.set(0, 0, 0)
  player.body.position.y = pitchRate = rollRate = heave = 0
  body.setTranslation(pos, true)
  body.setRotation(player.root.quaternion, true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
}
export function rollAvailable() {
  return (
    heat.free &&
    state.flying &&
    !state.folded &&
    !dive.active &&
    !sinking.active &&
    !adrenaline.active &&
    !activeRun() &&
    !rush.active &&
    trip.stage < 0 &&
    !track.active &&
    state.damage < 100
  )
}
export function barrelRoll() {
  if (!rollAvailable()) return ''
  if (roll.cooldown > 0) return 'Roll charging'
  if (state.lift < 0.9 || pos.y < 12 || !state.target) return 'Climb above 12 m'
  if (state.speed < 12) return 'Reach 44 km/h to roll'
  if (chaos.emp) return 'EMP • Roll offline'
  startRoll(keys.has('KeyA') || (!keys.has('KeyD') && state.steer > 0.2))
  return ''
}
const axisZ = new T.Vector3(0, 0, 1),
  bankRotation = new T.Quaternion()
let lastBank = 0
function bankHitboxes(angle: number) {
  if (lastBank === angle) return
  lastBank = angle
  bankRotation.setFromAxisAngle(axisZ, angle)
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  body.collider(0).setRotationWrtParent(bankRotation)
  for (let i = 0; i < wingBoxes.length; i++) {
    const arm = (i ? 1 : -1) * 2.68
    wingBoxes[i].setTranslationWrtParent({
      x: arm * cos - 0.06 * sin,
      y: 0.68 + arm * sin + 0.06 * cos,
      z: 1.02,
    })
    wingBoxes[i].setRotationWrtParent(bankRotation)
  }
}
function clearRoll() {
  trails.clear()
  resetRoll()
  bankHitboxes(0)
  if (stunt.index < 0) pivot.rotation.z = 0
}
export function foldWings() {
  if(invasion.active)return 'Keep wings deployed'
  if (dive.active) return 'Surface first'
  const s = state
  if (!heat.free || !s.flying || sinking.active) return ''
  if (s.folded) {
    s.folded = false
    s.target = clamp(pos.y + 5, 12, 235)
    return 'Wings deployed'
  }
  if (pos.y < 5) return 'Climb above 5 m'
  s.folded = true
  s.climb = Math.min(s.climb, 4)
  s.manual = false
  s.target = pos.y
  return 'Free fall  /  Open wings to pull up'
}
export function flight() {
  if(invasion.active)return 'Stay airborne'
  if(hunt.active)return 'Storm Hunters · Ground only'
  if(meteor.active)return "Evacuation · Ground only"
  if(death.active)return 'Death Highway · Ground only'
  if (stripRun.crew>=0) return 'Street race · Flight locked'
  if (outbreakLive()) return 'Ground rescue only'
  if (trainLive()) return 'Board the train with Pulse'
  if (paradise.active && paradise.blackout) return 'Ground escape only'
  if (volcanoLive()) return 'Ground escape · stay on the freight road'
  if (floodActive() && !readyForFlight()) return 'Activate all three shoreline sirens first'
  if (dive.active) {
    dive.rising = true
    return 'Surfacing'
  }
  const leavingRoof = roof.active
  if (roof.active) {
    if (state.damage >= 100) return 'Repair required'
    if (roof.duration) return 'Finish the jump first'
    roof.active=false
    roof.exit=true
    roof.display=0
    pivot.rotation.set(0,0,0)
  }
  if (stunt.index >= 0) return 'Finish the jump first'
  if (sinking.active) return 'Recovery in progress'
  const s = state
  if (s.folded) return foldWings()
  if (s.damage >= 100) return 'Repair required'
  if (!s.flying) {
    if (!trip.map && !leavingRoof && covered(pos.x, pos.z)) return 'Move clear of the overpass'
    s.flying = true
    s.target = floodActive() ? 88 : pos.x > shore ? 128 : Math.min(230, pos.y + 42)
    return 'Lift off  /  ' + s.target + ' m'
  }
  if (s.target === 0) {
    s.target = Math.max(pos.y, 12)
    return 'Landing canceled'
  }
  if(!trip.map&&onRunway(pos.x,pos.z)&&pos.y>=pad.y){
    s.target=0
    return 'Landing · Runway 36'
  }
  const distance = trip.map ? -1 : padApproach(pos)
  if (distance > 0) return 'Pad 03  /  Move over the circle'
  if (distance === 0) {
    s.target = 0
    return 'Landing · Skyport 03'
  }
  if (heat.free && (trip.map === 1 ? inGorge(pos.x, pos.z) : deepWater(pos.x, pos.z))) {
    const v = body.linvel()
    plunge(v.x, v.z, true)
    return 'Diving'
  }
  if (!canLand()) return 'Land above an open street'
  s.target = 0
  return 'Landing'
}
export function repair() {
  impactSpin = secondaryHit = 0
  strip.flat = 0
  state.damage = state.shake = state.impact = 0
  restore()
}

export function leaveLab() {
  track.hit = track.active = false
  track.kmh = track.broken = 0
  lab.visible = false
  testWall.setEnabled(false)
}
export function startLab() {
  reset()
  clearReplay()
  track.active = lab.visible = true
  track.broken = track.kmh = 0
  track.hit = false
  for (const screen of screens) screen.visible = true
  testWall.setEnabled(true)
  pos.x = labX
  body.setTranslation(pos, true)
}
let courseBody: R.RigidBody | undefined
export const route = cityRoute()
export const raidHooks={clear:()=>{}}
export function meteorBurst(point:T.Vector3){fx.burst(point,true)}
export function raidImpact(point:T.Vector3,hit:boolean){
  fx.burst(point.clone().setY(1),true)
  if(!hit){fx.pulse(point,39);return}
  const v=body.linvel()
  body.setLinvel({x:v.x*.45,y:v.y,z:v.z*.45},true)
  state.damage=Math.min(100,state.damage+23)
  state.shake=.26
}
export let driveSession = 0
export function reset(
  bay = false,
  location = 247,
  spawn?: { x: number; z: number; yaw?: number; loop?: boolean; altitude?: number; rooftop?: boolean },
  map = 0,
  stage = -1,
  hard = false,
) {
  burnout.reset()
  driveSession++
  resetRoof(!map && spawn?.rooftop === true)
  // A fresh spawn must not inherit a partial physics step from the last drive.
  ridgeAlert.pending=false
  raidHooks.clear()
  resetRockfall()
  stopFreight()
  response?.clear()
  evacuationSent = false
  fires.clear()
  sampleStorm(0,0,0,0,false)
  stormFrame(pos,0,0)
  clearSignals()
  lantern.active=false
  skyRun.active=false
  stripRun.active=false
  stripRun.showcase=0
  stripRun.countdown=0
  stripRun.crew=-1
  accumulator = 0
  clearRoll()
  clearParadise()
  titanBody.setEnabled(false)
  clearHeistPhysics()
  resetChaos()
  stopOpponent()
  route.reset()
  setGoal(null)
  crossing.id = crossing.cooldown = crossing.age = 0
  clearRun()
  beginWorld(map, stage, hard)
  for (const c of districtShapes) if (c.isEnabled() === !!map) c.setEnabled(!map)
  resetBasin(world, scene, map === 1 && stage < 0 && spawn?.loop === true)
  resetTrial(spawn === portStart && !bay)
  loadPark()
  if (courseBody) {
    for (let i = 0; i < courseBody.numColliders(); i++) facades.delete(courseBody.collider(i).handle)
    world.removeRigidBody(courseBody)
    courseBody = undefined
  }
  if (map) {
    courseBody = world.createRigidBody(R.RigidBodyDesc.fixed())
    if (map === 1) {
      const fixed = (x: number, y: number, z: number, w: number, h: number, d: number) => {
        const c = world.createCollider(
          R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z),
          courseBody!,
        )
        facades.set(c.handle, 'Rock')
      }
      fixed(153, 17.4, railZ, 716, 1.36, 5)
      for (const x of trestles) fixed(x, 8.5, railZ, 3.9, 17, 4.6)
      for (const { x, z } of cabins) fixed(x, 2.65, z, 15, 5.3, 10)
      for (const [x, z] of [
        [189, 434],
        [-174, 390],
      ])
        fixed(x, 10, z, 5.5, 20, 5.5)
      for (const z of bridges)
        for (const side of [-1, 1]) fixed(riverX(z), 0.54, z + 7.94 * side, 121, 1.08, 0.28)
      for (const [x, w] of [
        [-199, 38],
        [509, 38],
        [-110.5, 51],
      ]) {
        for (const s of [-1, 1]) fixed(x, 15, railZ + 12 * s, w, 30, 16)
        fixed(x, 34, railZ, w, 18, 12)
        fixed(x, 8, railZ, w, 16, 15)
      }
    }
    for (const o of obstacles) {
      const hull = o.hull && R.ColliderDesc.convexHull(o.hull)
      const c = world.createCollider(
        (hull || R.ColliderDesc.cylinder(o.h / 2, o.r))
          .setTranslation(o.x, hull ? 0 : o.h / 2 + elevation(map, o.x), o.z)
          .setFriction(0.15),
        courseBody,
      )
      facades.set(c.handle, 'Rock')
    }
    for (const s of [-1, 1]) {
      world.createCollider(R.ColliderDesc.cuboid(1, 260, 640).setTranslation(632 * s, 0, 0), courseBody)
      world.createCollider(R.ColliderDesc.cuboid(640, 260, 1).setTranslation(0, 0, 632 * s), courseBody)
    }
    for (const a of fleet) {
      a.root.visible = false
      a.rigid!.setEnabled(false)
    }
  }
  clearShot()
  resetSlide()
  resetStunt()
  player.root.rotation.set(0, 0, 0, 'YXZ')
  stopFall()
  body.setEnabled(true)
  for (const id of brokenRail.keys()) rails.get(id)?.setEnabled(true)
  brokenRail.clear()
  for (const [id, crane] of dockColliders) if (crane.age >= 0) world.getCollider(id).setEnabled(true)
  for (const crane of gantries) crane.age = -1
  for (const rigid of cargoBodies) rigid.setEnabled(false)
  endDive()
  power.left = power.cooldown = 0
  shock.radius = 0
  shock.hits.clear()
  resetCharge()
  resetPolice()
  for (const craft of flying) craft.userData.hit = 0
  heat.free = true
  pivot.position.y = 0.68
  pedestrians.reset()
  clearWindows()
  rebuild()
  fx.clear()
  for (const c of heaps.values()) world.removeCollider(c, false)
  heaps.clear()
  clockWall.setEnabled(!map)
  for (const item of patrols) item.rigid!.setEnabled(false)
  for (const [key, block] of fixed) {
    for (let k = 0; k < block.numColliders(); k++) {
      const id = block.collider(k).handle
      locations.delete(id)
      facades.delete(id)
    }
    world.removeRigidBody(block)
  }
  fixed.clear()
  blockX = blockZ = NaN
  parcels.clear()
  for (const item of fleet) {
    wrecks.delete(item.root)
    item.root.userData.hazards = false
    item.root.rotation.x = item.root.rotation.z = 0
  }
  traffic.forEach(
    (a) => (a.root.rotation.y = (a.horizontal ? -Math.PI / 2 : Math.PI) + (a.dir === 1 ? 0 : Math.PI)),
  )
  leaveLab()
  glass.clear()
  for (const c of wingBoxes) c.setEnabled(false)
  repair()
  pickupHold = state.stopAssist = false
  state.pickupDistance = Infinity
  pitchRate = rollRate = heave = 0
  player.body.rotation.set(0, 0, 0)
  pos.set(spawn?.x ?? 2.55, 0, spawn?.z ?? 57)
  player.root.rotation.y = 0
  Object.assign(state, {
    yaw: 0,
    guide: 0,
    speed: 0,
    steer: 0,
    fuel: 100,
    damage: 0,
    boost: false,
    impact: 0,
    shake: 0,
    target: 0,
    folded: false,
    flying: false,
    climb: 0,
    lift: 0,
    manual: false,
  })
  pos.y = roof.active ? floorY : elevation(map, pos.x)
  if (bay) {
    pos.copy(at(location, 1.87))
    state.yaw = player.root.rotation.y = highway[Math.round(location / unit)].angle
    bayTraffic.forEach(
      (a, i) =>
        (a.s =
          (location +
            [22, 69, 76, 120, 199, -83, -168, 295, 430, 381, 540, 750, 814, 960, 1180, 1320][i] +
            span) %
          span),
    )
  }
  if (!map && spawn?.altitude) {
    state.flying = true
    state.target = pos.y = spawn.altitude
  }
  if (!map && spawn && spawn.x === pad.x && spawn.z === pad.z + 49) {
    state.flying = true
    state.target = pos.y = 87
  }
  if (!map && onRidge(pos.x, pos.z)) pos.y = ridge(pos.z).y
  if ((map === 1 || map === 0) && spawn?.yaw != null && stage < 0) {
    state.yaw = player.root.rotation.y = spawn.yaw
  }
  if (map && stage >= 0 && stage % 2) state.yaw = player.root.rotation.y = Math.PI
  body.setTranslation(pos, true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  resetSignals()
  for (const a of traffic) {
    a.street = Infinity
    a.restart = 0
    a.speed = a.cruise
  }
}
type Traffic = {
  restart: number
  root: T.Group
  rigid?: R.RigidBody
  street: number
  offset: number
  dir: number
  horizontal: boolean
  speed: number
  cruise: number
}
export const traffic: Traffic[] = Array.from({ length: mobile ? 24 : 30 }, (_, i) => {
  const kind = [6, 21].includes(i)
    ? 'bus'
    : [2, 13, 26].includes(i)
      ? 'delivery'
      : i === 9
        ? 'rescue'
        : null
  const standard = kind
    ? null
    : car(
        i % 4 === 0
          ? '#d4902c'
          : ['#235569', '#922137', '#b4bbce', '#30323b', '#ede6db', '#343948'][i % 6],
        false,
        i,
      )
  if (standard) batch(standard.body)
  const root = standard?.root ?? serviceVehicle(kind!)
  root.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent) o.layers.enable(2)
  })
  scene.add(root)
  const dir = i % 2 ? 1 : -1,
    horizontal = i >= 15
  root.rotation.y = (horizontal ? -Math.PI / 2 : Math.PI) + (dir === 1 ? 0 : Math.PI)
  return {
    root,
    dir,
    horizontal,
    street: Infinity,
    restart: 0,
    speed: 8 + ((i * 7) % 11),
    cruise: 8 + ((i * 7) % 11),
    offset: i === 7 ? -77 : i === 6 ? -55 : (i % 5) * 87 - 172,
  }
})
export const bayTraffic: TrafficWithPath[] = Array.from({ length: 16 }, (_, i) => {
  const vehicle = car(
    i % 4 === 0 ? '#e9a129' : ['#464f60', '#cbd2db', '#c8bfb2', '#8a3235', '#1d2d3e'][i % 5],
    false,
    i,
  )
  const { root, body } = vehicle
  const tail = basic('#fff1ca'),
    stop = basic('#ff0926')
  for (const side of [-1, 1]) {
    const light = new T.Mesh(new T.BoxGeometry(0.38, 0.138, 0.066), tail)
    light.position.set(side * 0.653, 0.516, -2.272)
    body.add(light)
    const back = new T.Mesh(new T.BoxGeometry(0.376, 0.102, 0.068), stop)
    back.position.set(side * 0.644, 0.66, 2.284)
    body.add(back)
  }
  if (i % 5 === 2) {
    const cargo = new T.Mesh(
      new T.BoxGeometry(2.14, 2.26, 3.6),
      new T.MeshStandardMaterial({ color: '#737477', roughness: 0.79 }),
    )
    cargo.position.set(0, 1.74, 0.54)
    body.add(cargo)
    for (const side of [-1, 1]) {
      const red = new T.Mesh(new T.BoxGeometry(0.39, 0.155, 0.06), stop)
      red.position.set(side * 0.78, 0.58, 2.389)
      body.add(red)
    }
    const hinges = basic('#474857')
    for (const k of [-1, 1]) {
      for (const y of [0.8, 2.55]) {
        const mark = new T.Mesh(new T.BoxGeometry(0.2, 0.065, 0.058), tail)
        mark.position.set(k * 0.905, y, 2.369)
        body.add(mark)
      }
    }
    for (let a = -4; a <= 4; a++) {
      const rib = new T.Mesh(new T.BoxGeometry(0.03, 2, 0.033), hinges)
      rib.position.set(a * 0.232, 1.76, 2.35)
      body.add(rib)
    }
  }
  batch(body)
  root.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent) o.layers.enable(2)
  })
  scene.add(root)
  return { root, s: i * 100, lane: [6.48, -2.3, 6.56, -5.6][i % 4], speed: 12 + (i % 2) * 3 }
})
type TrafficWithPath = { root: T.Group; s: number; lane: number; speed: number; rigid?: R.RigidBody }
const wrecks = new Map<T.Group, { age: number; v: T.Vector3; spin: number; roll: number; floor: number }>()
export function strikeEscort(car:TrafficWithPath,origin:T.Vector3){
  if(!car.root.visible || !car.root.userData.convoy || wrecks.has(car.root))return false
  wreckCar(car,origin,T.MathUtils.clamp(state.speed*.65,22,46))
  return true
}
function wreckCar(car: (typeof fleet)[number], origin = pos, severity = 26) {
  if (wrecks.has(car.root)) return
  const p = car.root.position
  const m = collisionMotion(car.root.rotation.y, car.speed, p.x-origin.x, p.z-origin.z,
    severity, car.root.userData.length ?? 2.4)
  const v = new T.Vector3(m.x,m.lift,m.z)
  wrecks.set(car.root, { age: 0, v, spin:m.spin, roll:m.roll, floor:p.y })
  if(severity>=19 && canBurn(p)){
    fires.ignite(car.root,p)
    if (Math.max(Math.abs(p.x),Math.abs(p.z)) <= 110) response.dispatch(p.x,p.z)
  }
  car.root.userData.hazards = true
  car.root.userData.braking = false
  serviceBrake(car.root,false)
  car.rigid!.setEnabled(false)
  fx.burst(p)
  heat.wrecks++
  crime(12)
}
function slide(car: (typeof fleet)[number], dt: number) {
  const w = wrecks.get(car.root)
  if (!w) return false
  const p = car.root.position
  w.age += dt
  w.v.y -= 9.81 * dt
  // Sweep the leading edge against fixed walls so the car cannot glide
  // through a shop after its normal lane controller has been disabled.
  const speed = Math.hypot(w.v.x,w.v.z)
  if (speed > .8 && p.distanceToSquared(pos)<100**2) {
    const dx=w.v.x/speed, dz=w.v.z/speed
    const yaw = car.root.rotation.y
    const reach = Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))*(car.root.userData.length??2.4)
      + Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))
    const ray = new R.Ray({x:p.x,y:p.y+.85,z:p.z},{x:dx,y:0,z:dz})
    const wall = world.castRayAndGetNormal(ray, reach+speed*dt, false, R.QueryFilterFlags.ONLY_FIXED)
    if (wall) {
      const n=wall.normal
      const normalSpeed=n.x*w.v.x+n.z*w.v.z
      if(normalSpeed<-.3){
        w.v.x=(w.v.x-1.31*normalSpeed*n.x)*.77
        w.v.z=(w.v.z-1.31*normalSpeed*n.z)*.77
        w.spin*= -.46
        const site = locations.get(wall.collider.handle)
        if (heat.free && !trip.map && site?.kind === 'tower' && !ruins.has(site.id) &&
            normalSpeed < -9 && Math.abs(n.y) < .25) {
          const contact = new T.Vector3(p.x+dx*wall.timeOfImpact,p.y+.85,p.z+dz*wall.timeOfImpact)
          const outward = new T.Vector3(n.x,n.y,n.z)
          const mass = Math.min(2.4, (car.root.userData.length ?? 2.4)/2.4)
          const energy = (normalSpeed ** 2 - 81) * mass * .85
          const total = (stress.get(site.id) ?? 0) + energy
          stress.set(site.id,total)
          glass.chip(contact,outward,-normalSpeed)
          fx.burst(contact)
          const ratio = loadSupport(site,contact,energy,total)
          if (ratio >= 1) breakSite(site,contact)
          else weaken(site,contact,outward,ratio,fx.time())
        } else if(normalSpeed< -6)fx.burst(p)
      }
    }
  }
  p.addScaledVector(w.v, dt)
  if (p.y <= w.floor) {
    p.y = w.floor
    w.v.y = w.v.y < -1.2 ? -w.v.y * .23 : 0
    const friction = 8.2 - climate.wetness.value * 3.35
    const retain = Math.max(0, 1 - dt * friction / Math.max(.01,Math.hypot(w.v.x,w.v.z)))
    w.v.x *= retain
    w.v.z *= retain
    w.spin *= Math.exp(-dt*1.94)
  }
  // Momentum transfers to a second car or a patrol caught in the slide.
  if (heat.free && w.age > 0.11 && w.age < 1.5 && w.v.lengthSq() > 54) {
    for (const other of fleet) {
      if (!other.root.visible || wrecks.has(other.root) || other.root.position.distanceToSquared(p) > 10)
        continue
      wreckCar(other, p)
      wrecks.get(other.root)!.v.multiplyScalar(0.48).addScaledVector(w.v, 0.34)
      w.v.multiplyScalar(0.32)
      heat.noise = Math.max(0.46, heat.noise)
      break
    }
    for (const u of units)
      if (u.active && u.root.position.distanceToSquared(p) < 10) {
        disableUnit(u, p)
        fx.burst(p)
        w.v.multiplyScalar(0.32)
        break
      }
  }
  car.root.rotation.y += w.spin * dt
  car.root.rotation.z = w.roll * Math.sin(w.age * 7) * Math.exp(-w.age * 2.5)
  if (w.age > 5 && (p.distanceTo(pos) > 90 || w.age > 24)) {
    fires.forget(car.root)
    wrecks.delete(car.root)
    car.root.userData.hazards = false
    car.root.rotation.z = 0
    if ('street' in car) {
      car.street = Infinity
      car.restart = 0
      car.speed = car.cruise
      car.root.rotation.y = (car.horizontal ? -Math.PI / 2 : Math.PI) + (car.dir === 1 ? 0 : Math.PI)
    } else car.s = (car.s + 245) % span
    return false
  }
  return true
}
function cityDamage() {
  return heat.free && !trip.map && trip.stage < 0 && !heat.mission && !chaos.active &&
    !paradise.active && !track.active && !rush.active && !outbreakLive() && !activeRun() && !adrenaline.active
}
function canBurn(p:T.Vector3){
  return heat.free && !trip.map && !track.active && !rush.active && !outbreakLive()
    && (Math.max(Math.abs(p.x),Math.abs(p.z))<=110 || (cityDamage() && p.x < shore && p.distanceToSquared(pos)<125**2)) && p.y<4
}
function blast(p:T.Vector3,vehicle:boolean){
  fx.burst(p,true)
  pedestrians.alarm(p.x,p.z)
  state.shake=Math.max(state.shake,.23*Math.max(0,1-p.distanceTo(pos)/38))
  if(vehicle || cityDamage()){
    for(const a of traffic){
      if(!a.root.visible||wrecks.has(a.root)||a.root.position.distanceToSquared(p)>(vehicle ? 8 : 6.5)**2)continue
      wreckCar(a,p,20)
    }
  }
  if (Math.max(Math.abs(p.x),Math.abs(p.z)) > 110) return
  for(const parcel of parcels.values()){
    const {site,shapes}=parcel
    if(site.kind!=='tower'||ruins.has(site.id))continue
    const block=shapes[0]?.parent()
    if(!block)continue
    for(const [side,[nx,nz]] of faces.entries()){
      const dx=p.x-site.x,dz=p.z-site.z
      const depth=dx*nx+dz*nz-front,along=dx*nz-dz*nx
      if(Math.abs(depth)>8||Math.abs(along)>17||!frontFace(site.x,site.z,side))continue
      const mask=shatter(site.id,side,along,vehicle?4.9:5.2)
      if(!mask)continue
      groundFloor(parcel,block)
      const normal=new T.Vector3(nx,0,nz)
      for(let i=1;i<8;i++)if(mask&(1<<i)){
        const offset=(i-4)*bayWidth
        const point=new T.Vector3(site.x+nx*front+nz*offset,1.4,site.z+nz*front-nx*offset)
        glass.opening(point,normal,bayWidth)
        glass.burst(point,normal,19,bayWidth)
      }
      if(vehicle)fires.ignite(site.id,new T.Vector3(p.x-nx*(depth-.86),1.18,p.z-nz*(depth-.86)))
    }
  }
}
function warnSupport({point,normal,stage}: {point:T.Vector3;normal:T.Vector3;stage:number}) {
  if (point.distanceToSquared(pos) > 130 ** 2) return
  const crack = point.clone()
  crack.y += stage * .68
  glass.chip(crack, normal, 15 + stage * 9)
  fx.burst(crack)
  state.shake = Math.max(state.shake, .036 * stage * Math.max(0, 1 - point.distanceTo(pos)/38))
}
function breakSite(site: Site, hit?: T.Vector3) {
  if (!collapse(site)) return
  const tower = site.kind === 'tower'
  const p = new T.Vector3(site.x, 1, site.z)
  if (tower || site.kind === 'span') {
    for (const c of parcels.get(site.id)?.shapes ?? []) c.setEnabled(false)
    if (site.id === lotId(-38, -38)) clockWall.setEnabled(false)
    glass.removeAt(site.x, site.z)

    const corner = new T.Vector3(
      T.MathUtils.clamp(pos.x, site.x - site.radius, site.x + site.radius),
      Math.min(pos.y + 1.6, site.h),
      T.MathUtils.clamp(
        pos.z,
        site.z - (site.depth ?? site.radius),
        site.z + (site.depth ?? site.radius),
      ),
    )
    fail(site, hit ?? corner, fx.time())
    fx.impact(hit ?? corner, site, world)
    if (hit) glass.burst(hit, new T.Vector3(0, 1, 0), 37, 5)
  } else fx.burst(p)
  crime(tower ? 19 : site.kind === 'span' ? 15 : 1)
  heat.noise = Math.max(heat.noise, tower ? 1 : 0.25)
}
// Select one intact tower ahead and use the regular fracture/collision path.
export function quake(side: number) {
  const sin = chaos.active || paradise.escort ? Math.sin(state.yaw) : 0,
    cos = chaos.active || paradise.escort ? Math.cos(state.yaw) : 1
  let best: Site | undefined,
    distance = 140
  for (const { site } of parcels.values()) {
    const dx = site.x - pos.x,
      dz = site.z - pos.z
    if (
      site.kind !== 'tower' ||
      ruins.has(site.id) ||
      dx * sin + dz * cos > -30 ||
      (dx * cos - dz * sin) * side < 0
    )
      continue
    const d = Math.hypot(dx + sin * 100, dz + cos * 100)
    if (d < distance) {
      best = site
      distance = d
    }
  }
  if (best) breakSite(best)
  return !!best
}
function smashCraft(craft: T.Group) {
  craft.visible = false
  craft.userData.hit = 12
  heat.wrecks++
  fx.burst(craft.position, true)
  glass.burst(craft.position, new T.Vector3(0, 1, 0), 45, 4)
  crime(20)
  heat.noise = 0.85
}
// A folded-wing strike sends a pressure front out over the surface.
// A rooftop hit stays at roof level. Each target crosses the front only once.
const shock = { origin: new T.Vector3(), radius: 0, age: 0, hits: new Set<unknown>() }
function skyfall(speed: number) {
  shock.origin.copy(pos)
  shock.age = 0
  shock.radius = clamp((speed - 14) * 1.92, 12, 55)
  shock.hits.clear()
  lightTank(pos, shock.radius)
  blastBasin(pos, shock.radius)
  if (trip.map) detonate(pos, shock.radius)
  fx.pulse(pos, shock.radius, true)
  fx.burst(pos, true)
  heat.noise = 1
  heat.cooldown = Math.max(heat.cooldown, 1.5)
  crime(12, 0)
}
function advanceShock(dt: number) {
  const { origin: o, radius, hits } = shock
  shock.age += dt
  const front = Math.min(radius, 1 + shock.age * 2.3 * radius)
  function crossed(id: unknown, d: number) {
    if (d > front || hits.has(id)) return false
    hits.add(id)
    return true
  }
  for (const { site: s } of parcels.values()) {
    if (ruins.has(s.id)) continue
    const x = Math.max(0, Math.abs(o.x - s.x) - s.radius)
    const z = Math.max(0, Math.abs(o.z - s.z) - (s.depth ?? s.radius))
    const dist = Math.hypot(x, z, Math.max(0, o.y - s.h))
    if (!crossed(s.id, dist)) continue
    const energy = (stress.get(s.id) ?? 0) + Math.max(0, radius * radius * 1.75 - dist * dist * 1.22)
    stress.set(s.id, energy)
    if (energy > 810)
      breakSite(
        s,
        o
          .clone()
          .clamp(
            new T.Vector3(s.x - s.radius, 1, s.z - (s.depth ?? s.radius)),
            new T.Vector3(s.x + s.radius, s.h, s.z + (s.depth ?? s.radius)),
          ),
      )
  }
  if (!trip.map)
    for (const s of streets.values())
      if (!ruins.has(s.id) && crossed(s.id, Math.hypot(s.x - o.x, s.z - o.z, Math.max(0, o.y - s.h))))
        breakSite(s)
  for (const car of fleet)
    if (car.root.visible && crossed(car.root, car.root.position.distanceTo(o))) wreckCar(car, o)
  for (const u of units)
    if (u.active && crossed(u, u.root.position.distanceTo(o))) {
      fx.burst(u.root.position)
      disableUnit(u, o, 33)
    }
  for (const c of flying) if (c.visible && crossed(c, c.position.distanceTo(o))) smashCraft(c)
  if (strip.root.visible && crossed(strip, strip.root.position.distanceTo(o))) strip.root.visible = false
  if (radius >= 30) blastDocks(o, front)
  if (front === radius) {
    shock.radius = 0
    hits.clear()
  }
}
export function pulse() {
  if (stripRun.crew>=0) return false
  if (heistDrive.below || dive.active || !heat.free || heat.cooldown > 0 || state.damage >= 100)
    return false
  collisionBlocks()
  const taking = vault.phase === 'intercept' && vault.contact
  const over = runPulse(pos, state)
  if (vault.phase === 'intercept' && !over) {
    heat.cooldown = 0.65
    return true
  }
  if (airSupport.root.visible) {
    airSupport.interrupt()
    heat.airLock = false
  }
  if (taking) crime(Math.max(0, 140 - heat.points), 0)
  if (over) {
    state.fuel = 100
    heat.jam = Math.max(heat.jam, 3)
    trip.dash = 1.35
    trip.show = 1.65
    trip.message = 'Overload · full nitro + 3 s jam'
  }
  const extra = boostLevel(0) * 4 + (over ? 27 : 0)
  heat.cooldown = 5 - 0.38 * boostLevel(0)
  heat.noise = 1
  if (cityDamage() && !steering.baySprint && pos.x > 733 && pos.y < 6) {
    const road = nearest(pos.x, pos.z)
    if (road.dist < 13 && fractureDeck(road.s)) {
      crime(44)
      fx.burst(at(road.s, 9, 0.5), true)
      fx.burst(at(road.s, -9, 0.5), true)
    }
  }
  lightTank(pos, 39 + extra)
  blastBasin(pos, 39 + extra)
  tuneCrystal(pos)
  fx.pulse(pos, 39 + extra)
  if (trip.map) detonate(pos, 39 + extra)
  blastDocks(pos, 39 + extra)
  if (strip.root.visible && strip.root.position.distanceTo(pos) < 39 + extra) {
    fx.burst(strip.root.position)
    strip.root.visible = false
    crime(10)
  }
  state.shake = Math.max(state.shake, 0.075)
  crime(4, 0)
  for (const { site } of parcels.values()) {
    const dx = Math.max(0, Math.abs(site.x - pos.x) - site.radius)
    const dz = Math.max(0, Math.abs(site.z - pos.z) - (site.depth ?? site.radius))
    if (Math.hypot(dx, dz, Math.max(0, pos.y - site.h)) < 37 + extra) breakSite(site)
  }
  if (!trip.map)
    for (const s of streets.values())
      if (Math.hypot(s.x - pos.x, s.z - pos.z, Math.max(0, pos.y - s.h)) < 39 + extra) breakSite(s)
  for (const item of fleet)
    if (item.root.visible && item.root.position.distanceTo(pos) < 36 + extra) wreckCar(item)
  for (const craft of flying) if (craft.visible && craft.position.distanceTo(pos) < 37) smashCraft(craft)
  for (const u of units)
    if (u.active && u.root.position.distanceTo(pos) < 29 + extra) {
      if (Math.abs(state.speed) > 14 && u.root.position.distanceTo(pos) < 12) {
        const q = u.root.position
        const side = (q.x - pos.x) * Math.cos(state.yaw) - (q.z - pos.z) * Math.sin(state.yaw)
        beginShot('patrol', -side, q)
      }
      fx.burst(u.root.position)
      disableUnit(u, pos)
    }
  return true
}
const eye = new T.Vector3(),
  rayDir = new T.Vector3()
export function sight(a: T.Vector3, b: T.Vector3) {
  eye.copy(a)
  eye.y += 1.28
  rayDir.subVectors(b, a)
  const dist = rayDir.length()
  return (
    dist < 1 ||
    !world.castRay(new R.Ray(eye, rayDir.normalize()), dist, true, R.QueryFilterFlags.ONLY_FIXED)
  )
}
function patrol(dt: number) {
  if (pursuit(dt, pos, state.yaw, state.speed, sight, fleet)) {
    if (paradise.active) paradise.busted = true
    if (activeRun()) loseRun('Busted')
    if (trip.stage >= 0) trip.busted = true
    repair()
    keys.clear()
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  }
  for (const { unit: u, rigid } of patrols) {
    if (u.active && u.root.position.y < 1.5 && u.root.position.x > 733) {
      const road = nearest(u.root.position.x, u.root.position.z)
      if (road.dist < 12 && gap(road.s)) {
        u.active = u.root.visible = false
        u.wait = 4
        heat.wrecks++
        fx.burst(u.root.position)
      }
    }
    const r = rigid!
    if (!u.active) {
      if (r.isEnabled()) r.setEnabled(false)
      continue
    }
    if (!r.isEnabled()) {
      r.setTranslation(u.root.position, true)
      r.setRotation(u.root.quaternion, true)
      r.setEnabled(true)
    }
    r.setNextKinematicTranslation(u.root.position)
    r.setNextKinematicRotation(u.root.quaternion)
  }
}
function ai(dt: number) {
  patrol(dt)
  trafficLighting.litCars.value=0
  if (!death.active && !trip.map && !paradise.active && pos.x > 733) {
    for (const b of spans) if (b.age >= 0 && b.age < delay && at(b.center).distanceToSquared(pos) < 85 ** 2)
      heat.warning = 'Bridge failing · Fly now · ' + (delay - b.age).toFixed(1) + 's'
  }
  clearSignals()
  if (trip.map) return
  const alert = crossingAlert()
  if (!alert) evacuationSent = false
  if (alert && !evacuationSent && Math.hypot(pos.x,pos.z)<125) {
    response.dispatch(-42,7,true)
    evacuationSent = response.evacuation
  }
  if (response.evacuation && !cityDamage()) response.clear()
  response.update(dt,pos)
  fires.tick(dt,response.nozzle,blast)
  if (heat.level || heat.mission) for (const u of units) {
    if (!u.active || !u.root.visible || u.wings.visible) continue
    const q = u.root.position
    broadcast(q.x,q.y,q.z,u.root.rotation.y,u.speed,u.lamps[0].visible,q.distanceToSquared(pos))
  }
  for (const a of bayTraffic) {
    if (slide(a, dt)) continue
    const r = a.rigid!,
      prev = a.s,
      dir = a.lane < 0 ? -1 : 1
    let room = bridgeClearance(a.s, dir)
    if (room < 140) {
      for (const other of bayTraffic) {
        const ahead = (other.s - a.s) * dir
        if (other.lane === a.lane && ahead > 0 && !wrecks.has(other.root))
          room = Math.min(room, Math.max(0, ahead - 8))
      }
    }
    const rate = Math.min(a.speed, Math.sqrt(9 * room))
    if (a.root.userData.braking !== (rate < a.speed)) {
      a.root.userData.braking = rate < a.speed
      serviceBrake(a.root, rate < a.speed)
    }
    a.s = (a.s + dir * Math.min(room, rate * dt) + span) % span
    const p = a.root.position.copy(at(a.s, a.lane))
    a.root.rotation.y = highway[Math.round(a.s / unit)].angle + (dir < 0 ? Math.PI : 0)
    a.root.visible =
      !paradise.active &&
      (!steering.baySprint || !!a.root.userData.convoy) &&
      !gap(a.s) &&
      p.distanceToSquared(pos) < 440 ** 2 &&
      a.s > 7 &&
      a.s < span - 7
    if (a.root.visible !== r.isEnabled()) r.setEnabled(a.root.visible)
    if (!a.root.visible) continue
    if (Math.abs(a.s - prev) > 10 || p.distanceToSquared(r.translation() as T.Vector3) > 8) {
      r.setTranslation(p, true)
      r.setRotation(a.root.quaternion, true)
    }
    r.setNextKinematicTranslation(p)
    r.setNextKinematicRotation(a.root.quaternion)
  }

  advanceSignals(dt, alert)
  traffic.forEach((a, i) => {
    if (slide(a, dt)) return
    const { horizontal: h, dir: d, root, rigid } = a
    const street = (Math.round((h ? pos.z : pos.x) / grid) + Math.floor((i % 15) / 5) - 1) * grid
    const center = h ? pos.x : pos.z,
      p = root.position
    let along = h ? p.x : p.z
    const nominal = street + (h ? 1 : -1) * d * (i % 3 || i === 6 ? 7.55 : 2.5)
    const current=h?p.z:p.x
    const bypass=response.lane(h,d,street,along,nominal)
    const urgency=street===a.street && bypass===nominal && !wrecks.has(root)
      ? rearSiren(h,d,along,nominal,p.y,a.speed) : 0
    // Stay in the original lane and inside the kerb. Dispatch diversions
    // and occupied crossings take precedence over the shoulder manoeuvre.
    const clearance=root.userData.length>3 ? .62 : .96
    const desired=bypass+Math.sign(nominal-street)*urgency*clearance
    // Bound lateral motion when a road closes or reopens around an existing car.
    let across=street===a.street?current+clamp(desired-current,-dt*3.6,dt*3.6):nominal
    const signal = street === 0 && along * d < 0 && along * d >= -grid ? centralLight(h) : lightFor(h)
    const length = root.userData.length ?? 2.4
    const line = ((grid - ((d * along) % grid)) % grid) - 15 - length
    const rain = climate.precipitation.value
    const heavy = length > 3
    const stopDistance = a.speed * .36 + a.speed ** 2 / ((heavy ? 7 : 9.2) * (1 - .28 * rain))
    // Only commit to the amber when a comfortable stop is no longer possible.
    let gap =
      (signal === 'red' || (signal === 'amber' && line >= stopDistance)) && line >= 0 ? line : Infinity
    let room = Infinity
    for (const other of traffic) {
      if (
        other === a ||
        !other.root.visible ||
        other.horizontal !== h ||
        other.dir !== d ||
        other.street !== street || wrecks.has(other.root)
      )
        continue
      const q = other.root.position
      const adjacent=h?q.z:q.x
      const headway = ((h ? q.x : q.z) - along) * d
      if(desired!==nominal && Math.abs(adjacent-desired)<2.4 &&
         Math.abs(adjacent-current)>2.3 && Math.abs(headway)<length+(other.root.userData.length??2.4)+2){
        across=current
        gap=0
      }
      if (Math.abs(adjacent - across) > 2.35) continue
      if (headway > 0) {
        const clear = Math.max(0, headway - length - (other.root.userData.length ?? 2.4) - 1.7)
        gap = Math.min(gap, clear)
        if (other.speed < 2) room = Math.min(room, clear)
      }
    }
    if (!state.flying && Math.abs((h ? pos.z : pos.x) - across) < 1.95) {
      const headway = ((h ? pos.x : pos.z) - along) * d
      if (headway > 0) {
        const clear = Math.max(0, headway - length - 4.3)
        gap = Math.min(gap, clear)
        if (Math.abs(state.speed) < 2) room = Math.min(room, clear)
      }
    }
    const harbourGap = !h && street === 640 ? quayClearance(along + d * length, d, gantries) : Infinity
    const flood = floodGap(h,d,street,along+d*length)
    let incident = Number.isFinite(harbourGap) || flood < stopDistance + 9
    room = Math.min(room, harbourGap, flood)
    if (failures.size) for (const f of failures.values()) {
      const s = f.site
      const ahead = ((h ? s.x : s.z) - along) * d
      const edge = Math.abs((h ? s.z : s.x) - across) - (h ? s.depth ?? s.radius : s.radius)
      if (edge > 13 || ahead <= 0 || ahead > 85) continue
      const extent = h ? s.radius : s.depth ?? s.radius
      room = Math.min(room,Math.max(0,ahead-extent-length-6))
      incident = true
    }
    for (const [vehicle, wreck] of wrecks) {
      const q = vehicle.position
      if (q.y > 2 || !vehicle.visible || wreck.floor > 1) continue
      const ahead = ((h ? q.x : q.z) - along) * d
      const reach = vehicle.userData.length ?? 2.4
      const side = Math.abs(h ? Math.cos(vehicle.rotation.y) : Math.sin(vehicle.rotation.y))
      if (ahead <= 0 || ahead > 65 || Math.abs((h ? q.z : q.x)-across) > 2.2 + side*reach) continue
      room = Math.min(room, Math.max(0,ahead-length-reach-2))
      incident = true
    }
    gap = Math.min(gap, boxGap(line, room, length),
      pedestrians.streetUsers.clearance(h,d,along + d*length,across))
    let yielding = urgency>.08
    for (const q of signals) {
      if (Math.abs(q.y - p.y) > 2) continue
      const dist = ((h ? q.x : q.z) - along) * d
      if (dist > 0 && Math.abs((h ? q.z : q.x) - across) < 2.3)
        gap = Math.min(gap, Math.max(0, dist - length - 3.6))
      const hold = crossingGap(q, h, d, along, across, length, a.speed)
      if (hold < gap) {
        yielding = true
        gap = hold
      }
    }
    // Marshalled crossings on a timed run hold cars outside the avenue.
    const timedStreet = rush.active ? course().street : 0
    const marshalled = chaos.wanted || steering.reserveLane || (rush.active && rush.route !== 2)
    if (marshalled && h && (timedStreet - along) * d > 0)
      gap = Math.min(gap, Math.max(0, (timedStreet - along) * d - 18))
    if (heat.free && h && street >= 320 && street <= 1760 && (avenue - along) * d > 0)
      gap = Math.min(gap, Math.max(0, (avenue - along) * d - 17))
    const peak = rushHour(localTime.hour)
    // Stop at the SkyRail bus bay, holding the vehicles behind it.
    if (root.name === 'bus' && !h && street === -320 && d < 0 && elapsed % 24 < 12 && along >= -338)
      gap = Math.min(gap, along + 338)
    const inSurge = p.y < .3 && floodDepth(p.x,p.z) > .18
    const cruise = (inSurge ? .32 : 1) * (1-.48*urgency) * a.cruise * (peak ? 0.83 : 1) * (1 - 0.17 * rain)
    const previous = a.speed
    if (gap < .14 && previous < .22) a.restart = .28 + (i % 5) * .078 + (heavy ? .23 : 0)
    else a.restart = Math.max(0,a.restart-dt)
    a.speed = a.restart > 0 ? 0 : approach(previous,gap,cruise,rain,dt,heavy)
    root.userData.braking = a.speed < previous - .05*dt || a.speed < .4
    root.userData.yielding = yielding
    root.userData.hazards = inSurge || yielding || incident && (a.speed < 1 || Math.min(flood, harbourGap) < stopDistance)
    serviceBrake(root,root.userData.braking)
    along += Math.min(gap, a.speed * dt) * d
    let jump = street !== a.street || Math.abs(center - along) > 238
    if (jump) {
      a.restart = 0
      const range = peak ? 185 : 228
      along = street !== a.street ? center + a.offset : center + Math.sign(center - along) * range
      if (Math.abs(along - center) < 28) along += 50
      if (street === 0 && Math.abs(along) < 26) along = -d * 33
      a.street = street
      across=response.lane(h,d,street,along,nominal)
    }

    const upper = h && street===-320 && Math.abs(across+320)<5
    p.set(h ? along : across, upper ? linkHeight(along) : 0, h ? across : along)
    root.rotation.order="YXZ"
    root.rotation.x=upper ? Math.atan(d*linkSlope(along)) : 0
    const reserved =
      marshalled && !h && (rush.active ? street === timedStreet && d === -1 : Math.abs(across - 2.55) < 2)
    root.visible =
      !(root.name === 'rescue' && !heat.level && state.damage < 12) &&
      !inHills(p.x, p.z) &&
      !track.active &&
      !paradise.escort &&
      !paradise.tsunami &&
      !paradise.blackout &&
      !outbreakLive() &&
      !steering.circuit &&
      !(heat.free && !h && street === avenue && d === -1 && along >= 300 && along < 1800) &&
      !((hunt.active || chaos.wanted) && Math.abs(p.x) < 14) &&
      !(freight.active && !h && street===640 && d===-1) &&
      !reserved &&
      p.x < (h ? 646 : shore - 1.5) &&
      Math.max(Math.abs(p.x), Math.abs(p.z)) < edge
    if (rigid!.isEnabled() !== root.visible) rigid!.setEnabled(root.visible)
    if (jump || (root.visible && p.distanceToSquared(rigid!.translation() as T.Vector3) > 16)) {
      rigid!.setTranslation(p, true)
      rigid!.setRotation(root.quaternion, true)
    }
    rigid!.setNextKinematicTranslation(p)
  })
  if(!heistDrive.below)collectLights(fleet,pos,mobile?2:4)
}
const headlights = beams(scene),
  fleet = [...traffic, ...bayTraffic]
let elapsed = 0
let pitchRate = 0,
  rollRate = 0,
  heave = 0
export function tyreGrip(speed: number) {
  return state.flying ? 1 : contactGrip(speed,pos.x,pos.z,state.yaw)*squall.grip
}
function resistance(speed: number, drifting: boolean) {
  return speed * (0.022 + 0.0017 * speed + (drifting ? 0.19 : 0))
}
// Integrate the same drag and grip curves as the fixed-step solver.
export function brakingDistance(speed: number) {
  let distance = 0
  const interval = 0.06
  while (speed > 0.4) {
    const next = Math.max(0, speed - interval * (22 * tyreGrip(speed) + resistance(speed, state.drift)))
    distance += (speed + next) * interval * 0.5
    speed = next
  }
  return distance
}
// Use the manifold rather than the centre of the vehicle for off-centre hits.
function locateImpact(delta: T.Vector3, incoming: T.Vector3) {
  const normal = delta.clone().normalize().negate()
  const contactNormal = normal.clone()
  const site = impactSite
  site.side = 0
  site.building = false
  site.kind = 'Impact'
  site.speed = Math.round(Math.max(0, -incoming.dot(normal)) * 3.6)
  const local = normal.clone().applyQuaternion(player.root.quaternion.clone().invert())
  site.point
    .set(-local.x * 1.04, 0.66 - local.y * 0.64, -local.z * 2.34)
    .applyQuaternion(player.root.quaternion)
    .add(pos)
  let best = 0.1,
    hit: R.Collider | undefined
  for (let i = 0; i < body.numColliders(); i++) {
    const part = body.collider(i)
    if (!part.isEnabled()) continue
    world.contactPairsWith(part, (other) => {
      world.contactPair(part, other, (m) => {
        if (!m.numSolverContacts()) return
        const n = m.normal()
        const alignment = Math.abs(normal.dot(new T.Vector3(n.x, n.y, n.z)))
        if (alignment <= best) return
        best = alignment
        hit = other
        contactNormal.set(n.x, n.y, n.z)
        if (contactNormal.dot(normal) < 0) contactNormal.negate()
        let count = 0
        const center = new T.Vector3()
        for (let j = 0; j < m.numSolverContacts(); j++) {
          const pt = m.solverContactPoint(j)
          if (pt) {
            center.x += pt.x
            center.y += pt.y
            center.z += pt.z
            count++
          }
        }
        if (count) site.point.copy(center.multiplyScalar(1 / count))
        site.side = part === wingBoxes[0] ? -1 : part === wingBoxes[1] ? 1 : 0
        const wall = facades.get(other.handle)
        site.kind =
          wall ||
          (other.parent()?.isKinematic()
            ? 'Traffic'
            : trip.map === 1 && other.parent()?.isDynamic()
              ? 'Rockfall'
              : 'Structure')
        site.building = !!wall
        if (wall && wall !== 'Rock' && other.shapeType() === R.ShapeType.Cuboid) {
          const p = other.translation(),
            h = other.halfExtents()!
          if (Math.abs(contactNormal.x) > 0.8) site.point.x = p.x + Math.sign(contactNormal.x) * h.x
          if (Math.abs(contactNormal.z) > 0.8) site.point.z = p.z + Math.sign(contactNormal.z) * h.z
        }
      })
    })
  }
  const place = hit && locations.get(hit.handle)
  if (site.building) {
    normal.copy(contactNormal)
    site.speed = Math.round(Math.max(0, -incoming.dot(normal)) * 3.6)
  }
  if (site.kind === 'Rock') {
    fx.burst(site.point)
    cliffStrike(world, site.point, normal, delta.length())
  } else if (site.building && Math.abs(normal.y) < 0.4 && !(heat.free && place?.kind === 'tower')) {
    glass.hit(site.point, normal, delta.length())
  }
  if (track.active && site.kind === 'Test tower' && !track.hit) {
    track.hit = true
    track.kmh = site.speed
  }
  if (!heat.free || !hit) return false
  if (opponentHit(hit)) {
    site.kind = 'Rival'
    site.speed = Math.round(delta.length() * 3.6)
    fx.burst(site.point)
    if (delta.length() > 12) beginShot('traffic', local.x, site.point)
    return false
  }
  const cargo = cargoBodies.indexOf(hit.parent()!)
  if (cargo >= 0) {
    site.kind = 'Freight'
    if (delta.length() > 25) dropGantry(gantries[cargo])
    return false
  }
  const dock = dockColliders.get(hit.handle)
  if (dock) {
    site.kind = 'Gantry'
    if (delta.length() > 25) dropGantry(dock)
    return false
  }
  const guard = guards.get(hit.handle)
  if (
    guard &&
    !state.flying &&
    pos.x > 733 &&
    islandHeight(pos.x, pos.z) < -18.5 &&
    site.speed > 38 &&
    deepWater(pos.x + incoming.x * 1.55, pos.z + incoming.z * 1.55)
  ) {
    for (const id of [guard - 1, guard, guard + 1]) {
      rails.get(id)?.setEnabled(false)
      brokenRail.set(id, fx.time())
    }
    site.kind = 'Barrier breach'
    fx.burst(site.point, true)
    plunge(incoming.x * 0.68, incoming.z * 0.68, false)
    return true
  }
  if (place && !ruins.has(place.id)) {
    const tower = place.kind === 'tower'
    const severity = tower ? Math.max(0, -incoming.dot(normal)) : delta.length()
    const verticalWall = Math.abs(normal.y) < 0.25
    const side = faces.findIndex(([x, z]) => normal.x * x + normal.z * z > 0.98)
    const [nx, nz] = faces[side] ?? [0, 0]
    const along = (site.point.x - place.x) * nz - (site.point.z - place.z) * nx
    const depth = (site.point.x - place.x) * nx + (site.point.z - place.z) * nz
    const shop =
      site.kind === 'Storefront' &&
      side >= 0 &&
      frontFace(place.x, place.z, side) &&
      Math.abs(depth - front) < 0.06 &&
      Math.abs(along) < bayWidth * 3.5 &&
      site.point.y < 3.45
    const core = site.kind === 'Shop interior'
    const paneHit =
      shop && severity > 8 && !site.side
        ? shatter(place.id, side, along, Math.min(3, 0.97 + severity * 0.043))
        : 0
    if (tower && verticalWall) {
      if (shop && !paneHit) site.kind = 'Cracked glass'
      if (paneHit) {
        const parcel = parcels.get(place.id)!
        groundFloor(parcel, hit.parent()!)
        if(severity>=12 && canBurn(site.point)){
          const source=site.point.clone().addScaledVector(normal,.86)
          source.y=1.18
          fires.ignite(place.id,source)
          response.dispatch(source.x,source.z)
        }
        site.kind = 'Glass breach'
        site.shattered = true
        // The inner wall can be reached within the first camera shake.
        secondaryHit = 0.45
        glass.removeAtPoint(site.point, 5)
        for (let i = 1; i < 8; i++)
          if (paneHit & (1 << i)) {
            const point = site.point
              .clone()
              .addScaledVector(new T.Vector3(nz, 0, -nx), (i - 4) * bayWidth - along)
            point.y = 1.3
            glass.opening(point, normal, bayWidth)
            glass.burst(point, normal, severity, bayWidth)
          }
      } else if (shop || site.kind === 'Tower' || site.kind === 'Building') {
        glass.hit(site.point, normal, severity)
      } else {
        glass.chip(site.point, normal, severity)
      }
      if (!paneHit && !site.side) {
        // Integrate the moment of the wall impulse about the centre of mass.
        // The body is rotation-locked for steering, so yaw is applied next tick.
        const arm = (site.point.z - pos.z) * normal.x - (site.point.x - pos.x) * normal.z
        impactSpin = clamp(impactSpin + arm * severity * 0.095, -3.9, 3.9)
      }
    }
    // Glass gives way before the core. The same energy can't be counted
    // twice. An upper-floor strike damages cladding more than foundations.
    const weight = !tower
      ? 1
      : paneHit
        ? 0.075
        : site.side
          ? 0.11
          : site.point.y > 14
            ? 0.24
            : core
              ? 1
              : 0.82
    const energy =
      Math.max(0, severity * severity - 10 * 10) *
      weight *
      (state.boost ? 1.65 : 1) *
      (armoured() ? 4 : 1)
    const total = (stress.get(place.id) ?? 0) + energy
    stress.set(place.id, total)
    const ratio = tower ? loadSupport(place,site.point,energy,total) : total / (31 * 31 - 12 * 12)
    if (tower && heat.free && !trip.map && verticalWall && !paneHit && !site.side && site.point.y < 14)
      weaken(place,site.point,normal,ratio,fx.time())
    if (ratio >= 1 && !paneHit) {
      site.kind = 'Breakthrough'
      breakSite(place, site.point)
      return true
    }
    if (paneHit) {
      crime(Math.max(2, Math.floor(severity * 0.24)))
      return true
    }
    if (severity > 12) {
      fx.burst(site.point)
      if (tower && verticalWall && severity > 19 && !core && !shop && site.kind !== 'Storefront') {
        const tangent = new T.Vector3(-normal.z, 0, normal.x)
        for (const dir of [-1, 1])
          glass.hit(site.point.clone().addScaledVector(tangent, dir * 2.6), normal, severity * 0.62)
      }
    }
    crime(Math.max(2, Math.floor(severity * 0.48)))
  }
  const parent = hit.parent()
  if (parent?.isKinematic()) {
    const u = forces.get(parent.handle)
    if (u) {
      if (delta.length() > 10) {
        fx.burst(u.root.position)
        disableUnit(u, pos, delta.length())
        beginShot('patrol', local.x, u.root.position)
        site.kind = 'Patrol disabled'
        return true
      }
    } else {
      const car = fleet.find((item) => item.rigid?.handle === parent.handle)
      if (car && delta.length() > 13) {
        if (delta.length() > 18) beginShot('traffic', local.x, car.root.position)
        wreckCar(car, pos, delta.length())
        return true
      }
      if (car) crime(4)
    }
  }
  return false
}
function freightAccident(){dropGantry(gantries[1],false)}
function simulate(dt: number) {
  power.left = Math.max(0, power.left - dt)
  power.cooldown = Math.max(0, power.cooldown - dt)
  const model = cars[heat.free ? currentCar() : 0]
  const guard = armoured()
  const theme = themeFor(trip.map)
  trip.dash = Math.max(0, trip.dash - dt)
  if (opponent.active)
    steerOpponent(
      dt,
      pos,
      state.yaw,
      state.speed,
      trip.started || keys.has('KeyW') || Math.abs(state.speed) > 1,
    )
  const surge =
    (activePower(1) ||
      activePower(12) ||
      activePower(15) ||
      activePower(16) ||
      activePower(5) ||
      activePower(8) ||
      (activePower(9) && state.flying) ||
      ((trip.dash > 0 || adrenaline.surge > 0 || opponent.wake.boost > 0) &&
        keys.has('KeyW') &&
        !keys.has('KeyS'))) &&
    !state.folded &&
    state.damage < 100
  if (
    activeRun() &&
    !vault.started &&
    (keys.has('KeyW') || keys.has('KeyS') || state.flying || Math.abs(state.speed) > 1)
  )
    vault.started = true
  if (trip.map === 1) {
    if (basin.hunt && !basin.started && (keys.has('KeyW') || Math.abs(state.speed) > 1 || state.flying)) {
      basin.started = true
      crime(Math.max(0, 365 - heat.points), 0)
    }
    updateBasin(
      world,
      pos,
      state.yaw,
      state.speed,
      state.drift,
      activeRun() && !vault.started ? 0 : dt,
      (collider, at) => {
        const u = forces.get(collider.parent()?.handle ?? -1)
        if (!u?.active || u.speed < 5) return false
        disableUnit(u, at, u.speed)
        return true
      },
    )
  }
  if (trainLive()) {
    const before = trainRun.cuts,
      air = trainRun.air
    ride(dt, keys.has('KeyW') && !keys.has('KeyS'))
    if (trainRun.aboard) {
      // Guided roof traversal uses the train's moving frame instead of the road suspension.
      if (body.isEnabled()) body.setEnabled(false)
      const oldX = pos.x
      pos.set(trainRun.x, trainRun.y, trainRun.z)
      state.speed = (pos.x - oldX) / dt
      state.yaw = -Math.PI / 2
      state.boost = state.drift = false
      state.steer = 0
      state.shake = Math.max(0, state.shake - dt)
      player.root.rotation.set(trainRun.pitch, state.yaw, 0, 'YXZ')
      if (air > 0 && !trainRun.air) state.shake = 0.13
      if (trainRun.brake >= 0) state.shake = 0.06 * (2 - trainRun.brake)
      if (before < trainRun.cuts)
        fx.burst(new T.Vector3(engine() - chargeCars[before] * 10.5, 22, railZ), true)
      world.step()
      return
    }
  }
  if (trip.map && trip.stage < 0 && heat.free && !state.flying && Math.abs(state.speed) > 9)
    chargeDrift(dt, handling.intensity)
  if (activeRun()) {
    const action = runFrame(dt, pos, state, trainX(basin.time), heat.jam > 0, guard, sight)
    if (
      vault.ally &&
      vault.shots &&
      vault.shotTime <= 0 &&
      vault.phase !== 'lost' &&
      vault.phase !== 'won'
    ) {
      const victim = droneStrike(units, sight)
      if (victim) {
        fx.burst(vault.shot)
        disableUnit(victim, vault.drone)
      }
    }
    if (action === 'escalate') crime(Math.max(0, 365 - heat.points), 0)
    if (action === 'gate' || action === 'escalate') {
      heat.cooldown = 0
      fx.pulse(pos, 12)
    }
    if (action === 'shock') {
      heat.noise = 0.6
      fx.pulse(pos, 5)
    }
    if (vault.phase === 'won' || vault.phase === 'lost') return
  }
  if (activePower(4)) {
    heat.capture = 0
    heat.jam = Math.max(heat.jam, power.left)
    if (heat.level) heat.search += dt
  }
  ai(activePower(10) ? dt * 0.3 : dt)
  if (dive.active) {
    if (!activePower(11)) dive.rising = true
    const done = pilot(scene, pos, state, keys, dt)
    player.root.rotation.y = state.yaw
    world.step()
    if (done) surface()
    return
  }
  if (guard) strip.flat = 0
  if (shock.radius > 0) advanceShock(dt)
  if (sinking.active) {
    world.step()
    if (trip.map === 1 && sinking.wet < 0 && pos.y < 1) {
      // Follow the sloping bank into the channel instead of sinking in rock.
      const dx = riverX(pos.z) - pos.x
      if (Math.abs(dx) > 17)
        sinking.velocity.x = Math.sign(dx) * Math.max(14, Math.abs(sinking.velocity.x))
    }
    fall(dt, player.root)
    state.lift = T.MathUtils.damp(state.lift, 0, 4, dt)
    state.speed = Math.hypot(sinking.velocity.x, sinking.velocity.z)
    if (sinking.impact) {
      state.shake = 0.45
      heat.noise = Math.min(1, sinking.impact / 19)
      state.damage = Math.min(100, state.damage + sinking.impact * 1.6)
      sinking.impact = 0
    }
    state.shake = Math.max(0, state.shake - dt)
    if (sinking.wet > 4.7) recover()
    return
  }
  const v = body.linvel(),
    s = state
  const wreck = s.damage >= 100
  const staged = stripRun.countdown>0 || stripRun.showcase>0
  const throttle = wreck || staged ? 0 : +keys.has('KeyW'),
    brake = staged ? 0 : +keys.has('KeyS')
  const old = -Math.sin(s.yaw) * v.x - Math.cos(s.yaw) * v.z
  const sp = Math.abs(old)
  if (!trainLive() && !outbreakLive() && heat.free && !rush.active && !track.active) trialStep(dt, pos, s)
  const pass = !trip.map && onRidge(pos.x, pos.z)
  const apron = !trip.map && (onPad(pos.x, pos.z)||onRunway(pos.x,pos.z)) && pos.y > pad.y - 1
  const link = trip.map ? 0 : deckAt(pos.x,pos.y,pos.z)
  const base = roof.active ? floorY : heistDrive.below
    ? depth
    : apron
      ? pad.y
      : pass
        ? ridge(pos.z).y
        : link || elevation(trip.map, pos.x)
  const grounded = !s.flying && !roof.duration && stunt.index < 0 && !wreck && pos.y < base + 0.15
  if(burnout.locked && brake && !throttle)pickupHold=true
  burnout.step(dt,grounded && !staged && !chaos.emp && !sinking.active,Math.hypot(v.x,v.z),!!throttle,!!brake)
  const handbrake = grounded && !roof.active && keys.has('Space') && old > 6
  s.boost =
    !chaos.emp &&
    !stunt.duration && !roof.duration &&
    (surge || (!s.folded && !wreck && keys.has('ShiftLeft') && s.fuel > 0.5 && old > 1))
  s.fuel = clamp(
    s.fuel +
      dt *
        (s.boost && !surge
          ? -28 + garage.levels[1] * 3.2
          : (heat.free && garage.chaosWins ? 5 : 4) + boostLevel(2) * 1.4),
    0,
    100,
  )
  s.steer = T.MathUtils.damp(s.steer, staged ? 0 : +keys.has('KeyA') - +keys.has('KeyD'), 8, dt)
  const normalTurn =
    ((activePower(14) ? 1.27 : 1) *
      model.turn *
      (s.folded ? 0.25 : 1) *
      (s.steer * (s.flying ? 1 : clamp(old * 0.18, -1, 1)) * 1.57)) /
    (1 + sp * 0.017)
  const region =
    !trip.map && heat.free && !rush.active && !track.active && grounded
      ? boroughAt(pos.x, pos.z)
      : undefined
  const gravelPath=pass && trailLane(pos.x,pos.z)
  const grip =
    (gravelPath?.78:1)*
    (region?.id === 2 ? 0.78 : region?.id === 4 ? 0.86 : 1) *
    (basin.loose ? 0.65 : basin.gravel ? 0.84 : 1) *
    trial.grip *
    (trip.map === 2 ? 0.73 : trip.map ? (theme?.grip ?? 1) : 1) * (grounded ? tyreGrip(sp)*tyres.grip : 1) *
    (1 + boostLevel(3) * 0.044) *
    (activePower(14) ? 1.4 : activePower(16) ? 1.25 : 1)
  const swing=burnout.swing(dt,s.steer,grip)
  const turn = rotation(
    dt,
    normalTurn,
    s.steer,
    old,
    Math.cos(s.yaw) * v.x - Math.sin(s.yaw) * v.z,
    handbrake,
    !!throttle,
    !!brake,
    grip,
    grounded,
  )
  secondaryHit = Math.max(0, secondaryHit - dt)
  if (!stunt.duration && !roof.duration) s.yaw += (impactSpin + (grounded ? tyres.pull*clamp(old/16,-1,1) : 0)) * dt
  impactSpin *= Math.exp(-dt * (s.flying ? 4.6 : 5.8))
  s.drift = handling.loose > 0.08
  if (!stunt.duration && !roof.duration)
    s.yaw += (swing + (burnout.locked ? 0 : turn) + (strip.flat > 0 && !s.flying ? 0.115 * Math.min(1, sp / 12) : 0)) * dt
  // Follow the local tangent and hold the nearest lane while the player isn't steering.
  let assist = 0
  if (
    !apron &&
    (s.guide || (!s.flying && steering.assisted)) &&
    !s.drift &&
    pos.x > shore + 2 &&
    old > 1
  ) {
    const path = nearest(pos.x, pos.z),
      sign = Math.cos(s.yaw - path.angle) > 0 ? 1 : -1
    const next = highway[clamp(Math.round((path.s + sign * sp * 0.108) / unit), 0, count)]
    const lane = Math.sign(path.offset) * (Math.abs(path.offset) > 4.34 ? 6.07 : 2.12)
    const correction = Math.atan2((path.offset - lane) * sign, Math.max(8, sp * 0.39))
    const heading = next.angle + (sign < 0 ? Math.PI : 0) + correction
    const delta = Math.atan2(Math.sin(heading - s.yaw), Math.cos(heading - s.yaw))
    if (Math.abs(delta) < 1.16) {
      assist = 1 - Math.abs(s.steer) * 0.93
      s.yaw += delta * Math.min(1, dt * 13) * assist
    }
  }
  if (pass && steering.assisted && grounded && !s.drift && old > 1) {
    const direction = Math.cos(s.yaw) > 0 ? 1 : -1
    const look = clamp(old * 0.55, 10, 23)
    const ahead=pos.z-direction*look
    const x = ridge(ahead).x+(gravelPath?trailOffset(ahead):0)
    const delta = Math.atan2(pos.x - x, direction * look) - s.yaw
    s.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 8) * (1 - Math.abs(s.steer))
  }
  // Settle the heading after a lane change without steering toward the gold zone.
  if (
    (stripRun.crew>=3 || roof.active || invasion.active || hunt.active || rush.active || outbreakLive() || (paradise.active && paradise.blackout)) &&
    steering.assisted &&
    !s.drift &&
    !stunt.duration &&
    old > 3 &&
    !keys.has('KeyA') &&
    !keys.has('KeyD')
  ) {
    const heading = Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw))
    if (Math.abs(heading) < 0.85) s.yaw -= heading * (1 - Math.exp(-dt * 8))
  }
  if (
    (volcanoLive() || trainLive()) &&
    steering.assisted &&
    grounded &&
    old > 1 &&
    !s.drift &&
    !keys.has('KeyA') &&
    !keys.has('KeyD')
  ) {
    const look = clamp(old * 0.36, 8, 17)
    const delta = Math.atan2(-look, pos.z - roadZ(pos.x + look)) - s.yaw
    s.yaw += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 1.8, dt * 1.8)
    assist = 1
  }
  // In the evacuation corridor, guide a hands-off approach. Steering
  // and boost still allow the driver to take a manual line.
  const approach =
    floodActive() &&
    s.flying &&
    !s.folded &&
    readyForFlight() &&
    steering.assisted &&
    !keys.has('KeyA') &&
    !keys.has('KeyD')
  const remaining = approach ? Math.hypot(pos.x - pad.x, pos.z - pad.z) : Infinity
  if (approach && remaining > 6 && pos.y > 32) {
    const heading = Math.atan2(pos.x - pad.x, pos.z - pad.z) - s.yaw
    s.yaw += clamp(Math.atan2(Math.sin(heading), Math.cos(heading)), -dt * 1.4, dt * 1.4)
  }
  const sin = Math.sin(s.yaw),
    cos = Math.cos(s.yaw)
  const { forward, side } = traction(
    dt,
    -sin * v.x - cos * v.z,
    cos * v.x - sin * v.z,
    grip,
    assist,
    !!throttle,
  )
  // Tyres share a finite traction budget between cornering, throttle and braking.
  const corner = grounded ? clamp(Math.abs(turn * forward) / (27 * grip), 0, 1) : 0
  const reserve = Math.sqrt(1 - 0.44 * corner * corner)
  const launch = grounded ? 1 - 0.14 * (1 - T.MathUtils.smoothstep(sp, 0, 9)) * (1.38 - grip) : 1
  const drive =
    wreck || s.folded
      ? 0
      : (old < -0.4 ? 19 : (11 * model.accel + garage.levels[0] * 0.85) * (1 - s.damage * 0.006)) *
          (grounded && brake && old>=0 ? 0 : throttle) *
          reserve *
          launch -
        (old > 0.4 ? 22 * grip * reserve : 6) * brake
  const accel =
    drive +
    (grounded && sp > 0.8 ? 9.81 * sin * (link ? linkSlope(pos.x) : slope(trip.map, pos.x)) : 0) -
    (trial.drag + (grounded ? tyres.drag + squall.drag : 0) + (basin.loose ? 0.14 : 0)) * forward -
    (strip.flat > 0 && !s.flying ? forward * 0.78 : 0) +
    (chaos.emp ? -forward * 0.32 : surge ? 27 : s.boost ? 15 : 0) -
    Math.sign(forward) * resistance(Math.abs(forward), handbrake)
  // Keep the car stopped through the pickup confirmation until the pedal is released.
  if (!brake || throttle || s.flying) pickupHold = false
  else if (s.stopAssist && old >= -0.1 && old <= 0.42) pickupHold = true
  let speed = burnout.locked || pickupHold
    ? 0
    : wreck
      ? forward * Math.exp(-5 * dt)
      : clamp(forward + (accel + 8*burnout.launch*grip) * dt, -13, surge ? 111 : Math.max(94, forward - dt * 6))
  // Bridge lane assist eases off for bends. Manual steering retains full throttle.
  if((meteor.active||raid.active||death.active) && assist>.8 && forward>38){
    const path=nearest(pos.x,pos.z)
    const bend=highway[Math.min(count,Math.round((path.s+52)/unit))].angle-path.angle
    const limit=58-20*Math.min(1,Math.abs(Math.sin(bend))*2)
    speed=Math.min(speed,Math.max(limit,forward-16*dt))
  }
  if (outbreakLive() && grounded && throttle && !brake && !s.boost) {
    const gap = pos.z - outbreak.bossZ
    const limit = outbreak.bossHP && gap > 0 && gap < 84 ? 13 : 34
    speed = Math.min(speed, Math.max(forward - dt * 26, limit))
  }
  if (paradise.active && paradise.skyjack && s.flying && throttle && !s.boost && !brake)
    speed = Math.min(speed, Math.max(forward - dt * 23, approachLimit(pos.z, s.yaw)))
  if ((trainLive() || volcanoLive()) && grounded && throttle && !s.boost && !brake) {
    const limit = pos.x > 92 && pos.x < 230 ? 28 : 41
    speed = Math.min(speed, Math.max(forward - 22 * dt, limit))
  }
  if (titanLive() && grounded && throttle && !s.boost && !brake && titan.core) {
    const road = nearest(pos.x, pos.z)
    const gap = titan.s - road.s
    if (gap > 0 && road.dist < 14 && Math.cos(s.yaw - road.angle) > 0.6) {
      const limit = titan.speed + (gap - 23) * 0.58
      speed = Math.min(speed, Math.max(forward - 24 * dt, limit))
    }
  }
  // Escort cruise limiter. Nitro overrides it for catching the convoy.
  if (paradise.active && paradise.escort && grounded && throttle && !s.boost && !brake) {
    const distance = pos.x < shore ? pos.x : shore + nearest(pos.x, pos.z).s
    speed = Math.min(speed, Math.max(forward - dt * 18, targetSpeed(convoy.distance - distance)))
  }
  // Once the driver follows a pickup prompt, taper braking on approach.
  // The assist never accelerates, and full braking takes over inside the box.
  if (brake && !throttle && !wreck && old > 0 && s.pickupDistance < Infinity) {
    if (s.pickupDistance > 15) {
      const decel = (old * old) / (2 * Math.max(1, s.pickupDistance - 2))
      speed = Math.max(speed, old - dt * decel)
    } else if (speed < 0.45) {
      speed = 0
      pickupHold = true
    }
  }
  const f =
    throttle || brake || s.boost || s.folded
      ? speed
      : Math.sign(speed) * Math.max(0, Math.abs(speed) - dt * 1.7)
  const wasRolling = roll.active
  const lateral = rollStep(dt, s.flying && !s.folded && !wreck && pos.y > 6 && !!s.target)
  const lateralSpeed = wasRolling ? lateral : side
  bankHitboxes(roll.angle)
  let vx = -sin * f + cos * lateralSpeed + trial.wind * dt,
    vz = -cos * f - sin * lateralSpeed
  if(invasion.active && invasion.lock>0){
    const drag=Math.exp(-dt*.72)
    vx*=drag
    vz*=drag
  }
  vx += squall.gustX * dt
  vz += squall.gustZ * dt
  if (
    region?.id === 1 &&
    sp > 6 &&
    Math.abs(pos.x - region.x) < 18 &&
    Math.abs(pos.z - region.gate.z) < 16
  )
    vx += dt * 14 * Math.sin(elapsed * 1.2)
  if (s.folded && pos.x > shore && pos.y < Math.max(7, islandHeight(pos.x, pos.z) + 6)) {
    const road = nearest(pos.x, pos.z)
    if (road.dist > 10.6) {
      // Hand off just above the invisible road plane, keeping fall velocity.
      if (
        pos.x > 718 &&
        !(pos.x < 728 && pos.z > -352.5 && pos.z < 21.5) &&
        islandHeight(pos.x, pos.z) < -17.5 &&
        Math.abs(pos.z) < 1955 &&
        (Math.abs(pos.z) < 660 || pos.x > 805) &&
        !(pos.x < 806 && [44, 135, -860].some((z) => Math.abs(pos.z - z) < 48))
      ) {
        if (pos.y < 1.8) {
          const descent = s.climb
          plunge(vx, vz, true)
          sinking.velocity.y = Math.min(-6, descent)
          world.step()
          return
        }
      } else foldWings()
    }
  }
  if (s.flying && !s.folded) {
    const change = s.guide && !s.target ? 0 : +keys.has('KeyE') - +keys.has('KeyQ')
    if (change && !wreck) s.target = clamp(pos.y + change * 23, s.guide ? 74 : 4, 235)
    if (!change && s.manual) s.target = clamp(pos.y + s.climb * 0.12, 4, 235)
    s.manual = !!change
    if (!s.target && !canLand()) s.target = Math.max(16, pos.y)
    if (s.target && pos.x > 940) {
      const floor = islandHeight(pos.x, pos.z) + 6
      if (floor > 4 && nearest(pos.x, pos.z).dist > 13) s.target = Math.max(s.target, floor)
    }
  }
  const desired = s.flying
    ? clamp(
        ((s.target || base) - pos.y) * 3,
        -23 - 4 * boostLevel(1),
        (activePower(9) ? 52 : 29) + 5 * boostLevel(1),
      )
    : 0
  s.climb = invasion.active && invasion.lock>0 ? 11 : s.folded
    ? Math.max(-62, s.climb - (trip.map === 9 ? 3.2 : trip.map === 10 ? 5 : 9.81) * dt)
    : T.MathUtils.damp(s.climb, desired, 8, dt)
  if (!s.target && pos.y < base + 0.09) {
    s.flying = false
    s.climb = 0
    if (Math.abs(pos.y - base) > 0.005) body.setTranslation({ x: pos.x, y: base, z: pos.z }, true)
  }
  if (s.target === 0 && s.flying && pos.y - base < 4) s.climb = Math.max(-3, s.climb)
  if (apron && s.flying && !s.target) {
    vx *= Math.exp(-dt * 4)
    vz *= Math.exp(-dt * 4)
  }
  if (approach && !s.boost && remaining < 220) {
    const limit = Math.max(0, (remaining - 4) * 0.62)
    const scale = Math.min(1, limit / Math.max(0.01, Math.hypot(vx, vz)))
    vx *= scale
    vz *= scale
  }
  if (roof.exit) {
    roof.display=Math.max(0,roof.display-dt)
    if (!roof.display && (pos.y<floorY-6 || Math.abs(pos.x-roofStart.x)>310 || pos.z<900 || pos.z>1980)) resetRoof()
  }
  const roofRun = roof.active
  if (roofRun) {
    const airborne = !!roof.duration
    if (airborne) { vx=roof.vx; vz=roof.vz }
    const target = roofStep(pos.x,pos.z,vx,vz,dt,keys.has('Space'),keys.has('ShiftLeft') && s.fuel>=15)
    s.climb=(target-pos.y)/dt
    if (roof.exit) {
      s.flying=true
      s.target=floorY+26
      pivot.rotation.set(0,0,0)
    } else if (roof.reward) {
      earn(roof.reward)
      s.fuel=Math.min(100,s.fuel+30)
      heave=-1.25
      s.shake=.09
    } else if (roof.duration && roof.air >= roof.duration*.19 && roof.air-dt < roof.duration*.19) {
      beginShot('jump',roof.index ? -1 : 1)
    }
  }
  const climb = roofRun ? undefined : stuntStep(
    pos.x,
    pos.y,
    pos.z,
    vx,
    vz,
    dt,
    keys.has('Space'),
    !trip.map && heat.free && !wreck && !s.flying && !track.active,
    keys.has('ShiftLeft') && s.fuel >= 15,
  )
  if (
    stunt.duration &&
    !stunt.failed &&
    stunt.elapsed >= stunt.duration * 0.27 &&
    stunt.elapsed - dt < stunt.duration * 0.27
  )
    beginShot('jump', stunt.index % 2 ? 1 : -1)
  if (climb !== undefined) {
    s.climb = climb
    if (stunt.duration) {
      vx = stunt.vx
      vz = stunt.vz
      if (stunt.landing) {
        body.setTranslation({ x: pos.x, y: 0, z: pos.z }, true)
        s.climb = 0
      }
    }
  }
  if (s.lift < 0.002 && (!s.flying || s.folded)) s.lift = 0
  s.lift = T.MathUtils.damp(
    s.lift,
    s.flying && !s.folded ? clamp((pos.y - base - 1.5) / 6, 0, 1) : 0,
    s.folded ? 10 : 6,
    dt,
  )
  for (const c of wingBoxes) if (c.isEnabled() !== s.lift > 0.78) c.setEnabled(s.lift > 0.78)
  player.root.rotation.y = s.yaw
  body.setRotation(player.root.quaternion, true)
  if(!trip.map && advanceSlide(dt,pos,pass && !s.flying))ridgeAlert.pending=true
  chaseStep(dt,pos,s.speed,freightAccident)
  if(burnout.locked){
    // Sweep around the braked front axle (1.47 m ahead of the body).
    // Feed the chord velocity to Rapier so obstacles still resist the slide.
    const halfAngle=swing*dt*.5
    const lateral=dt>0 ? 2*1.47*Math.sin(halfAngle)/dt : 0
    vx=lateral*Math.cos(s.yaw-halfAngle)
    vz=-lateral*Math.sin(s.yaw-halfAngle)
  }
  body.setLinvel({ x: vx, y: s.climb, z: vz }, true)
  world.step()
  if (opponent.active) syncOpponent(world, body)
  const vel = body.linvel(),
    p = body.translation()
  const oldZ = pos.z
  pos.set(p.x, heistDrive.below ? depth : Math.max(0, p.y), p.z)
  const deck = trip.map ? 0 : deckAt(p.x,p.y,p.z)
  if (!heistDrive.below && (trip.map || deck || link || onRidge(p.x, p.z)) && !stunt.duration) {
    const ground = trip.map ? elevation(trip.map, p.x) : deck || (link ? 0 : ridge(p.z).y)
    if (!s.flying || p.y < ground) {
      pos.y = ground
      body.setTranslation(pos, true)
      if (s.flying && trip.map && s.folded) {
        // A hard landing on raised ground must generate the same impulse as the flat floor.
        vel.y = 0
        body.setLinvel({ x: vel.x, y: 0, z: vel.z }, true)
      } else if (s.flying) {
        s.target = s.climb = 0
        s.folded = s.flying = false
      }
    }
  }
  if (trip.map === 1 && pos.y < 0.18 && !s.flying && inGorge(pos.x, pos.z)) {
    plunge(vx, vz, false)
    // Limit horizontal carry across the narrow channel.
    sinking.velocity.x = clamp(vx * 0.15, -7, 7)
    sinking.velocity.z = clamp(vz * 0.24, -11, 11)
    return
  }
  if (track.active && !track.hit) {
    for (const [i, screen] of screens.entries()) {
      if (
        screen.visible &&
        oldZ - 2.4 >= panes[i] &&
        p.z - 2.4 < panes[i] &&
        Math.abs(p.x - labX) < 7.9
      ) {
        screen.visible = false
        track.broken++
        glass.burst(new T.Vector3(p.x, 1.07, panes[i]), new T.Vector3(0, 0, -1), sp, 6)
        s.fuel = Math.min(100, s.fuel + 22)
      }
    }
  }
  s.speed = burnout.locked ? 0 : -sin * vel.x - cos * vel.z
  const impact = Math.hypot(vel.x - vx, vel.y - s.climb, vel.z - vz)
  if (roll.active && impact > 4) {
    roll.active = false
    roll.angle = 0
    bankHitboxes(0)
  }
  if (grounded && !guard && heat.warning && !heat.hitTimer && s.speed > 10 && impact < 10) {
    world.contactPairsWith(body.collider(0), (other) => {
      const unit = forces.get(other.parent()?.handle ?? -1)
      if (!unit?.attack) return
      world.contactPair(body.collider(0), other, (m) => {
        if (!m.numSolverContacts()) return
        const spin = pitContact(unit, pos, s.yaw)
        if (!spin) return
        handling.spin = spin
        handling.loose = 1
        s.shake = 0.21
        s.damage = Math.min(100, s.damage + 3 * model.armor)
        fx.burst(unit.root.position.clone().lerp(pos, 0.52))
      })
    })
  }
  const extreme = stunt.extreme
  const landed = contact(impact, p.x, p.y, s.speed)
  if (landed) {
    heave = -1.35
    s.shake = Math.max(s.shake, 0.1)
    if (landed > 0) {
      s.fuel = Math.min(100, s.fuel + landed)
      if (chaos.active) {
        chaos.tricks++
        if (extreme) chaos.extra++
        s.damage = Math.max(0, s.damage - (extreme ? 15 : 6))
        chaos.notice = extreme ? 'EXTREME  /  +15 HULL' : 'CLEAN LANDING  /  +6 HULL'
        chaos.noticeTime = 2
      }
    }
  }
  const dy = s.climb - vel.y
  s.climb = heistDrive.below ? 0 : vel.y
  const touchdown = s.folded && p.y < elevation(trip.map, p.x) + 0.12 && dy < -1
  if (touchdown) {
    s.flying = s.folded = false
    s.target = s.climb = 0
    body.setLinvel({ x: vel.x, y: 0, z: vel.z }, true)
  }
  if (s.flying && !s.folded && Math.abs(dy) > 3) s.target = clamp(p.y - Math.sign(dy) * 2, 3, 235)
  if (s.folded && dy < -1 && dy >= -5) foldWings()
  if (impact > 5 && (s.shake < 0.08 || secondaryHit > 0 || touchdown || (s.folded && dy < -5))) {
    secondaryHit = 0
    const smashed = locateImpact(
      new T.Vector3(vx - vel.x, dy, vz - vel.z),
      new T.Vector3(vx, vel.y + dy, vz),
    )
    if ((touchdown || s.folded) && dy < -5) {
      if (!touchdown && !smashed) foldWings()
      if (-dy >= 20) skyfall(-dy)
      if (touchdown) impactSite.kind = -dy >= 20 ? 'Skyfall' : 'Hard landing'
    }
    const breach = impactSite.kind === 'Glass breach'
    const impulse = breach ? Math.min(11, impact * 0.22) : impact
    const damage =
      (smashed && !breach ? 0.42 : 1) *
      impulse *
      (0.93 - garage.levels[2] * 0.12) *
      (impactSite.side ? 0.65 : 1)
    s.damage = Math.min(100, s.damage + damage * model.armor * (guard ? 0.09 : 1))
    if (!guard) {
      const incoming = new T.Vector3(vx, vel.y, vz)
      if (track.active && impactSite.kind === 'Test tower')
        recordContact(vx - vel.x, dy, vz - vel.z, impulse, incoming)
      collide(vx - vel.x, dy, vz - vel.z, impulse, incoming)
    }
    if (sinking.active) return
    const lateral = cos * (vx - vel.x) - sin * (vz - vel.z)
    pitchRate += (breach ? 0.18 : 1) * clamp(((vz - vel.z) * cos + (vx - vel.x) * sin) * 0.085, -3.4, 3.4)
    if (!breach && !s.flying && impactSite.side && impact > 9) {
      handling.spin = clamp(handling.spin + lateral * 0.018, -1.12, 1.12)
      handling.loose = Math.max(0.23, handling.loose)
    }
    rollRate += (breach ? 0.18 : 1) * clamp(lateral * 0.12, -3, 3)
    if (touchdown) heave = -1.6
    if (breach) {
      // Carry most momentum through the pane, preserving travel along the wall.
      const through = Math.sqrt(Math.max(0, (impactSite.speed / 3.6) ** 2 - 7 ** 2)) * 0.91
      const ratio = through / impact
      body.setLinvel({ x: vel.x + (vx - vel.x) * ratio, y: vel.y, z: vel.z + (vz - vel.z) * ratio }, true)
    } else if (smashed) {
      body.setLinvel({ x: vx * 0.52, y: vel.y, z: vz * 0.52 }, true)
    } else if (impactSite.building && impact > 12) {
      const recoil = clamp(impact * 0.062, 0.48, 3.6) / impact
      body.setLinvel(
        { x: vel.x - (vx - vel.x) * recoil, y: vel.y, z: vel.z - (vz - vel.z) * recoil },
        true,
      )
    }
    if (heat.free && impact > 21) {
      if (touchdown) beginShot('drop', 1)
      else if (impactSite.building) beginShot('wall', lateral)
    }
    if (impulse >= 9 && p.y < 4 && !trip.map) {
      pedestrians.alarm(p.x,p.z)
      if(heat.free && !track.active && !outbreakLive() && !rush.active)response.dispatch(p.x,p.z)
    }
    s.impact = impulse
    s.shake = breach ? 0.122 : 0.34
  }
  if (!trip.map && !s.flying && p.x > 733 && !sinking.active) {
    const road = nearest(p.x, p.z)
    if (road.dist < 13 && gap(road.s)) {
      plunge(vel.x * 0.24, vel.z * 0.24, false)
      sinking.velocity.y = 4.2
      return
    }
  }
  if (heat.free && !s.flying && brokenRail.size && p.x > 733 && islandHeight(p.x, p.z) < -18.5) {
    const path = nearest(p.x, p.z)
    const id = guardId(Math.round(path.s / unit), Math.sign(path.offset))
    if (
      Math.abs(path.offset) > 11 &&
      (brokenRail.has(id) || brokenRail.has(id - 1) || brokenRail.has(id + 1))
    ) {
      plunge(vel.x, vel.z, false)
      return
    }
  }
  s.shake = Math.max(0, s.shake - dt)
  const b = player.body
  const bank = grounded ? (deck ? linkSlope(pos.x) : slope(trip.map, pos.x)) : 0
  const grade =
    pass && !s.flying ? Math.atan((ridge(pos.z - cos).y - ridge(pos.z + cos).y) * 0.5) : -bank * sin
  // Fit chassis attitude to the four remaining ride heights. Feed the
  // spring targets so the shell settles over time and unloads in flight.
  let sag=0, sideSag=0, axleSag=0
  if (grounded) for(const w of player.wheels) {
    const drop=.373*(1-(w.userData.radius ?? 1))+.065*Math.abs(w.rotation.z)
    sag+=drop*.25
    sideSag+=drop*Math.sign(w.position.x)*.26
    axleSag+=drop*Math.sign(w.position.z)/6
  }
  pitchRate +=
    dt *
    (accel * 0.133 + s.climb * (s.folded ? 1.18 : 0.5) - (b.rotation.x - grade - axleSag) * 110 - pitchRate * 13)
  rollRate += dt * (-turn * f * 0.13 - (b.rotation.z - bank * cos + sideSag) * 96 - rollRate * 12)
  heave +=
    dt *
    ((Math.sin(p.x * 2 + p.z * 3) * 0.004 +
      Math.exp(-Math.abs(Math.abs(lane(p.z)) - 12)) * 0.021 -
      b.position.y - sag) *
      150 -
      heave * 13)
  b.rotation.x += pitchRate * dt
  b.rotation.z += rollRate * dt
  b.position.y += heave * dt
  if (track.active) recordLab(s.speed, s.steer, s.boost, s.damage, track.broken, track.hit)
}
// Ground shocks follow the actual floor contacts. A single tower can
// weaken a neighbour, but cascading failure needs accumulated damage.
function transferLoads() {
  if (!cityDamage()) return
  for (const f of failures.values()) {
    const source = f.site
    if (source.kind !== 'tower' || f.waves >= 2 || f.landed < (f.waves ? 16 : 4)) continue
    f.waves++
    if (Math.hypot(pos.x-source.x, pos.z-source.z) > 125) continue
    let target: Site | undefined
    let best = 46
    for (const { site } of parcels.values()) {
      if (site.kind !== 'tower' || ruins.has(site.id)) continue
      const dx = site.x - source.x, dz = site.z - source.z
      const distance = Math.hypot(dx,dz)
      if (!distance) continue
      const separation = distance - source.radius - site.radius
      const alignment = (dx*f.nx + dz*f.nz) / distance
      const score = separation + (1-alignment)*4
      if (score >= best) continue
      best = score
      target = site
    }
    if (!target) continue
    const normal = new T.Vector3(source.x-target.x, 0, source.z-target.z).normalize()
    const contact = new T.Vector3(target.x,1.2,target.z).addScaledVector(normal,target.radius)
    const energy = Math.min(840, source.h * 7) * (1 - Math.max(0,best)/60)
    const total = (stress.get(target.id) ?? 0) + energy
    stress.set(target.id,total)
    const ratio = loadSupport(target,contact,energy,total)
    fx.stage(contact,normal.x,normal.z,.65)
    glass.chip(contact,normal,17)
    if (ratio >= .83) weaken(target,contact,normal,Math.min(.999,ratio),fx.time())
  }
}
// A slab that has actually hit the street can knock down nearby fixtures or
// throw a vehicle. Rapier resolves direct car contact and the rebound.
function slabImpact(point: T.Vector3, speed: number) {
  if (!heat.free) return
  const reach = Math.min(4.3, speed * 0.19)
  if (!trip.map)
    for (const s of streets.values()) {
      if (!ruins.has(s.id) && Math.hypot(s.x - point.x, s.z - point.z) < reach + s.radius) breakSite(s)
    }
  for (const car of fleet)
    if (car.root.visible && car.root.position.distanceTo(point) < reach + 1.1)
      wreckCar(car, point, clamp(speed * 1.3, 12, 48))
  for (const u of units)
    if (u.active && u.root.position.distanceTo(point) < reach + 1.1) disableUnit(u, point, speed*1.3)
  const dist = pos.distanceTo(point)
  if (dist < reach + 5) {
    const force = Math.max(0, 1 - dist / (reach + 5)) * Math.min(speed, 25)
    state.shake = Math.max(state.shake, force * 0.011)
    state.damage = Math.min(100, state.damage + force * (armoured() ? 0.04 : 0.33))
    const kick = pos
      .clone()
      .sub(point)
      .setY(0)
      .normalize()
      .multiplyScalar(force * 1.6)
    body.applyImpulse(kick, true)
  }
}
function lightTank(p: T.Vector3, radius: number) {
  if (!paradise.active || paradise.escort) return
  let pick = -1,
    best = radius
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i]
    if (t.age >= 0 || t.fuse >= 0) continue
    const d = p.distanceTo(t.position)
    if (d <= best) {
      pick = i
      best = d
    }
  }
  if (pick >= 0) ignite(pick)
}
export function blastTank(i: number) {
  const p = new T.Vector3().copy(targets[i].position).setY(1.7)
  fx.burst(p, true)
  heat.noise = 1
  crime(paradise.cascade ? 27 : 12)
  const dist = pos.distanceTo(p)
  if (paradise.cascade && dist < 27 && !sinking.active) {
    const v = body.linvel(),
      force = (1 - dist / 27) * (armoured() ? 2 : 7)
    const normal = new T.Vector3().subVectors(pos, p).setY(0).normalize()
    body.setLinvel({ x: v.x + force * normal.x, y: v.y, z: v.z + force * normal.z }, true)
  }
  if (dist < 65) state.shake = Math.max(state.shake, 0.28 * (1 - dist / 65))
  if (dist < 10 && !sinking.active && !armoured()) {
    const v = body.linvel()
    body.setLinvel({ x: v.x * 0.91, y: v.y, z: v.z * 0.91 }, true)
    state.damage = Math.min(100, state.damage + 5)
  }
  for (const u of units) if (u.active && u.root.position.distanceTo(p) < 24) disableUnit(u, p)
  for (const car of fleet) if (car.root.visible && car.root.position.distanceTo(p) < 20) wreckCar(car, p)
  if (p.x < shore) {
    for (const { site } of parcels.values())
      if (Math.hypot(site.x - p.x, site.z - p.z) < 58) breakSite(site, p)
    for (const site of streets.values()) if (Math.hypot(site.x - p.x, site.z - p.z) < 26) breakSite(site)
  }
}
function dropSpan(i: number) {
  const bridge = spans[i]
  for (let j = bridge.first; j < bridge.end; j += 2)
    for (const side of [-1, 1]) {
      const key = guardId(j, side)
      rails.get(key)?.setEnabled(false)
      brokenRail.set(key, fx.time())
    }
  const center = at(bridge.center)
  fx.burst(center, true)
  if (pos.distanceTo(center) < 105) state.shake = Math.max(0.22, state.shake)
}
function deckCrack(s: number, side: number) {
  const p = at(s, side * 9.4, 0.65)
  fx.burst(p, true)
  if (p.distanceToSquared(pos) < 75 ** 2) state.shake = Math.max(state.shake, 0.13)
}
function paradisePhysics(dt: number) {
  if (!sinking.active) {
    if (Math.abs(state.speed) > 1 || (state.flying && !paradise.skyjack)) paradise.started = true
    if (
      !paradise.escort &&
      !paradise.skyjack &&
      !paradise.titan &&
      !paradise.tsunami &&
      !paradise.volcano &&
      !paradise.blackout &&
      !paradise.train &&
      !paradise.outbreak
    )
      // Oriented contact test, including the player's nose and the rear of the tank.
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i]
        if (t.age >= 0 || t.fuse >= 0 || pos.y > 3) continue
        const dx = pos.x - t.position.x,
          dz = pos.z - t.position.z
        const c = Math.cos(t.angle),
          s = Math.sin(t.angle)
        if (Math.abs(dx * c - dz * s) < 2.36 && Math.abs(dx * s + dz * c) < 7.35) ignite(i)
      }
  }
  if (volcanoLive()) {
    const damage = stepVolcano(dt, pos.x, pos.z)
    if (damage) {
      fx.burst(pos.clone().setY(1.1), true)
      state.damage = Math.min(100, state.damage + damage)
      state.shake = 0.29
      const v = body.linvel()
      body.setLinvel({ x: v.x * 0.68, y: v.y, z: v.z * 0.68 }, true)
    }
  }
  if (floodActive()) {
    stepFlood(dt, pos)
    if (paradise.started && !tide.collapse) {
      tide.collapse = 0.45
      for (const { site } of parcels.values()) {
        if (site.kind !== 'tower' || ruins.has(site.id) || site.x < 545 || Math.abs(site.z - pos.z) > 180)
          continue
        if (shoreline(site.z) > site.x + site.radius + 26) continue
        breakSite(site, new T.Vector3(site.x + site.radius, 5, site.z))
        tide.collapse = 1.2
        break
      }
    }
  }
  if (titanLive()) {
    const damage = stepTitan(dt, pos.distanceTo(titan.position))
    if (damage) {
      fx.burst(pos.clone().setY(pos.y + 1))
      state.damage = Math.min(100, state.damage + damage)
      state.shake = 0.3
    }
    if (!titan.core) titanBody.setEnabled(false)
    else {
      if (!titanBody.isEnabled()) {
        titanBody.setTranslation(titan.position, true)
        titanBody.setRotation(titan.rotation, true)
        titanBody.setEnabled(true)
      }
      titanBody.setNextKinematicTranslation(titan.position)
      titanBody.setNextKinematicRotation(titan.rotation)
    }
    if (!titan.core) return
  }
  advanceBlasts(travelStep(dt), blastTank, dropSpan)
}
function deckSplash(dt: number) {
  for (const b of spans)
    if (b.age >= delay + 1.82 && b.age - dt < delay + 1.82 && !sinking.active) {
      const p = at(b.center)
      splash.value.set(p.x, p.z, 0, 1.45)
    }
}
export function drive(dt: number) {
  sampleStorm(pos.x,pos.y,pos.z,state.speed,cityDamage() && !sinking.active && !dive.active)
  stormFrame(pos,state.speed,climate.flash.value,state.yaw)
  pedestrians.start.copy(pos)
  collisionBlocks()
  rubbleContacts()
  moveFreight()
  accumulator += dt
  while (accumulator >= step) {
    if (paradise.active) paradisePhysics(step)
    else if (!trip.map) advanceDeck(step, deckCrack, dropSpan)
    if (!trip.map) deckSplash(step)
    simulate(step)
    accumulator -= step
  }
  if (!heistDrive.below && !trip.map && heat.free && Math.abs(state.speed) > 3.6) {
    if (state.flying)
      for (const craft of flying)
        if (craft.visible && craft.position.distanceTo(pos) < 3.8) {
          smashCraft(craft)
          state.shake = 0.3
          state.damage = Math.min(100, state.damage + 6)
        }
    const cos = Math.cos(state.yaw),
      sin = Math.sin(state.yaw)
    for (const site of streets.values()) {
      const x = site.x - pos.x,
        z = site.z - pos.z
      if (Math.abs(x) > 7 || Math.abs(z) > 7 || pos.y > site.h || ruins.has(site.id)) continue
      if (
        Math.abs(x * cos - z * sin) < 1.18 + site.radius + state.lift * 3 &&
        Math.abs(z * cos + x * sin) < 2.6 + site.radius + Math.abs(state.speed) * dt * 0.5
      ) {
        breakSite(site)
        state.shake = Math.max(state.shake, 0.065)
      }
    }
  }
  if (!sinking.active && splash.value.z < 10) splash.value.z += dt
  for (const crane of gantries)
    if (crane.age >= 0 && crane.age < 4) {
      const before = crane.age
      crane.age += dt
      if (before < crane.impact && crane.age >= crane.impact) {
        fx.burst(new T.Vector3(crane.landX, 0.4, crane.z), true)
        const distance = Math.hypot(pos.x - crane.landX, pos.z - crane.z, pos.y)
        if (distance < 95) state.shake = Math.max(state.shake, (1 - distance / 95) * 0.17)
      }
      if (before < 2.55 && crane.age >= 2.55) {
        if (!sinking.active) splash.value.set(741, crane.z, 0, 1)
        fx.burst(new T.Vector3(702, 0, crane.z), true)
      }
    }
  if (trip.map && !heistDrive.below)
    parkStep(
      pos,
      dt,
      elapsed,
      state,
      (point) => {
        fx.burst(point, true)
        blastBasin(point, 22)
        crime(6)
        heat.noise = Math.max(heat.noise, 0.58)
        if (point.distanceToSquared(pos) < 16) {
          state.damage = Math.min(100, state.damage + (armoured() ? 0.25 : 3))
          state.shake = Math.max(state.shake, 0.065)
        }
      },
      () => {
        heat.jam = Math.max(heat.jam, 4)
      },
      () => fx.pulse(pos, 48),
      trip.map === 10 && (heat.level || heat.mission)
        ? (point) => {
            fx.burst(point, true)
            if (point.distanceToSquared(pos) < 36) {
              state.damage = Math.min(100, state.damage + (armoured() ? 0.5 : 4))
              state.shake = Math.max(state.shake, 0.09)
            }
          }
        : undefined,
    )
  advanceSupports(fx.time(), warnSupport, breakSite)
  fx.update(dt, pos, cam, slabImpact)
  if (failures.size) transferLoads()
  elapsed += dt
  const contactSpeed = pedestrians.update(
    dt,
    pos,
    state.yaw,
    lantern.active || stripRun.active || outbreakLive() || heistDrive.below || track.active || !!trip.map || inHills(pos.x, pos.z),
    heat.free && !rush.active && !sinking.active && !stunt.duration,
    worldTime.value,
    cam.position,
  )
  if (contactSpeed) {
    pedestrianAlert(contactSpeed)
    const v = body.linvel()
    const loss = contactSpeed > 8 ? 0.95 : 0.98
    body.setLinvel({ x: v.x * loss, y: v.y, z: v.z * loss }, true)
    state.speed *= loss
    state.shake = Math.max(state.shake, Math.min(0.14, contactSpeed * 0.004))
    pitchRate -= Math.min(0.55, contactSpeed * 0.017)
    heat.noise = Math.max(heat.noise, Math.min(0.58, contactSpeed * 0.022))
  }
  headlights(fleet, pos, elapsed)
  effects(dt, state.damage, state.speed, !state.flying && stunt.index<0 && !sinking.active && Math.abs(pos.y)<.15)
  const bodyBank = player.body.rotation.z
  kit.effect(currentCar(), power.left > 0, elapsed)
  // The sidewalk and the shop floor sit above the driving plane. Let the
  // suspension climb the curb without changing the physics or flight altitude.
  const kerb =
    basin.loose || basin.gravel
      ? Math.min(0.045, Math.abs(state.speed) * 0.0016) *
        (Math.sin(pos.x * 1.7 + pos.z * 2) + 0.46 * Math.cos(pos.z * 3 - pos.x))
      : !trip.map && pos.x < 629 && !state.flying && pos.y < 0.1 && !stunt.duration
        ? 0.238 *
          T.MathUtils.smoothstep(Math.min(Math.abs(lane(pos.x)), Math.abs(lane(pos.z))), 10.65, 12.48)
        : 0
  pivot.position.y = T.MathUtils.damp(pivot.position.y, 0.68 + kerb, 24, dt)
  if (stunt.index < 0) pivot.rotation.z = roll.angle
  trails.step(pos, state.yaw, dt)
  poseStunt()
  if (roof.active) {
    const t = roof.duration ? roof.air/roof.duration : 0
    const turn = Math.PI*2*T.MathUtils.smoothstep(t,0,1)
    const extra = roof.bonus && roof.duration ? Math.PI*2*T.MathUtils.smoothstep(t,roof.trigger,1) : 0
    pivot.rotation.set(roof.pitch*(1-t)+(roof.index===1?turn:0),
      roof.spin ? turn : 0,(roof.index===0?turn:0)+extra,'YXZ')
  }
  player.pose(state.speed, -state.steer, state.lift, state.boost, elapsed, dt, keys.has('KeyS'),burnout.spin)
  player.wings.forEach((w, i) => {
    w.rotation.z += (i ? -1 : 1) * wingWear[i]
  })
  player.body.rotation.z = T.MathUtils.lerp(bodyBank, player.body.rotation.z, state.lift)
}
// Retract the chase camera before it passes through a wall or bridge deck.
export function clearView(camera: T.Vector3) {
  const eye = pos.clone()
  eye.y += 1.08
  const vector = camera.clone().sub(eye)
  const reach = vector.length()
  const ray = new R.Ray(eye, vector.normalize())
  const wall = world.castRay(ray, reach, true, R.QueryFilterFlags.ONLY_FIXED)
  let limit = wall?.timeOfImpact ?? reach + 0.3
  for (const side of [-0.23, 0.23]) {
    ray.origin = { x: eye.x + side * vector.z, y: eye.y, z: eye.z - side * vector.x }
    const corner = world.castRay(ray, reach, true, R.QueryFilterFlags.ONLY_FIXED)
    if (corner) limit = Math.min(limit, corner.timeOfImpact)
  }
  if (limit < reach + 0.28) camera.copy(eye).addScaledVector(vector, Math.max(0.13, limit - 0.28))
}

// Apply the same velocity loss to the Rapier chassis as the displayed hit.
export function hazardImpact(index: number, side: number) {
  const v = body.linvel()
  const water = index === 1
  const keep = water ? 0.62 : 0.78
  body.setLinvel({ x: v.x * keep - side * (water ? 1 : 2), y: v.y, z: v.z * keep }, true)
  state.damage = Math.min(100, state.damage + (water ? 4 : 10))
  state.shake = Math.max(state.shake, 0.19)
  heat.noise = 0.8
  if (index === 2 || index === 4) state.fuel = Math.max(0, state.fuel - 32)
}

export function windPull(x: number, z: number) {
  const v = body.linvel()
  body.setLinvel({ x: v.x + x, y: v.y, z: v.z + z }, true)
}
