import * as T from 'three'
import { player, cam } from './scene'
import { glass, collide, restore, impactSite, effects } from './crash'
import { labX, labZ, panes } from './impact-lab'

// Record transforms at the physics tick rate. No second simulation, rewards or video buffer.
const frames = Array.from({ length: 360 }, () => ({
  p: new T.Vector3(),
  yaw: 0,
  pitch: 0,
  heave: 0,
  roll: 0,
  speed: 0,
  steer: 0,
  boost: false,
  damage: 0,
  broken: 0,
  hit: false,
}))
let count = 0,
  impact = -1,
  position = 0,
  previous = 0,
  playing = false
const point = new T.Vector3()
const impulse = new T.Vector3(), incoming = new T.Vector3()
let force = 0
export function recordContact(x:number, y:number, z:number, strength:number, velocity:T.Vector3) {
  if (impact >= 0) return
  force = strength
  impulse.set(x,y,z)
  incoming.copy(velocity)
}
export const replayLens = { angle: 0, half: false }
export const views = ['Orbit', 'Trackside', 'Overhead']
const at = (tick: number) => frames[tick % frames.length]
const outward = new T.Vector3(0, 0, 1)
export function clearReplay() {
  count = 0
  force = 0
  impact = -1
  playing = false
}
export function recordLab(
  speed: number,
  steer: number,
  boost: boolean,
  damage: number,
  broken: number,
  hit: boolean,
) {
  if (impact >= 0 && count - impact > 60) return
  if (hit && impact < 0) {
    impact = count
    point.copy(impactSite.point)
  }
  const f = at(count++)
  f.p.copy(player.root.position)
  f.yaw = player.root.rotation.y
  f.heave = player.body.position.y
  f.pitch = player.body.rotation.x
  f.roll = player.body.rotation.z
  f.speed = speed
  f.steer = steer
  f.boost = boost
  f.damage = damage
  f.broken = broken
  f.hit = hit
}
export const replaying = () => playing
export function beginReplay(screens: T.Group[]) {
  if (impact < 0) return false
  playing = true
  restore()
  glass.clear()
  position = Math.max(0, impact - 193)
  previous = position - 1
  screens.forEach((o, i) => (o.visible = i >= at(position).broken))
  player.root.visible = true
  return true
}
export function stopReplay() {
  playing = false
}
export function playReplay(delta: number, screens: T.Group[], reduced: boolean) {
  const phase = position - impact
  const ease = T.MathUtils.smoothstep
  const rate = reduced ? 1 : 1 - 0.84 * ease(phase, -35, -4) * (1 - ease(phase, 9, 43))
  const dt = delta * rate * (replayLens.half ? .5 : 1)
  position = Math.min(count - 1, position + dt * 90)
  const index = Math.floor(position),
    a = at(index),
    b = at(Math.min(index + 1, count - 1)),
    k = position - index
  const lerp = (x: number, y: number) => T.MathUtils.lerp(x, y, k)
  const p = player.root.position.copy(a.p).lerp(b.p, k)
  player.root.rotation.y = a.yaw + k * Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))
  player.pose(a.speed, -a.steer, 0, a.boost, position / 90, dt)
  player.body.position.y = lerp(a.heave,b.heave)
  player.body.rotation.x = lerp(a.pitch, b.pitch)
  player.body.rotation.z = lerp(a.roll, b.roll)
  for (let i = previous + 1; i <= index; i++) {
    const f = at(i)
    for (let j = i ? at(i - 1).broken : 0; j < f.broken; j++) {
      screens[j].visible = false
      glass.burst(new T.Vector3(f.p.x, 1, panes[j]), new T.Vector3(0, 0, -1), f.speed, 6)
    }
    if (i === impact) {
      // Resolve damage in the recorded contact pose, even if the
      // display frame skipped several physics ticks on a slow phone.
      const yaw = player.root.rotation.y
      player.root.position.copy(f.p)
      player.root.rotation.y = f.yaw
      impactSite.point.copy(point)
      impactSite.side = 0
      impactSite.building = true
      impactSite.kind = 'Test tower'
      glass.hit(point, outward, impulse.length())
      if (force > 0) collide(impulse.x, impulse.y, impulse.z, force, incoming)
      player.root.position.copy(a.p).lerp(b.p,k)
      player.root.rotation.y = yaw
    }
  }
  previous = index
  effects(dt, a.damage, a.speed, true)
  const s = position - impact
  const approach = reduced ? 0 : ease(s, -120, 12)
  const pullback = reduced ? 0 : ease(s, 4, 53)
  const right = point.x > labX + 3 ? -1 : 1
  const portrait = innerWidth < innerHeight
  const angle = reduced ? 0 : replayLens.angle
  const wide = Math.max(1, (portrait ? 1.13 : 1.56) / cam.aspect)
  const fov = portrait ? 77 : 55
  if (angle === 1) {
    // Settle onto a fixed roadside tripod for the final metres.
    const distance = Math.max(0,p.z-labZ)
    cam.position.set(p.x-right*7.6*wide,1.01,labZ+1.25+Math.max(0,distance-11))
    cam.lookAt(p.x,p.y+.72,p.z-.44)
    cam.fov=fov
  } else if (angle === 2) {
    cam.position.set(p.x+right*1.7,p.y+9.4*wide,p.z+2.1)
    cam.lookAt(p.x,p.y,p.z-.53)
    cam.fov=fov-6
  } else {
    const arc = reduced ? 0 : .47 + approach*1.05 - pullback*.74
    const radius = (7.6 - approach*.46 + pullback*2.1)*wide
    cam.position.set(
      p.x + right*radius*Math.sin(arc),
      p.y + (reduced ? 2.4 : 1.45 - .48*approach + pullback*3.1),
      Math.max(labZ+1.6,p.z+radius*Math.cos(arc)),
    )
    cam.lookAt(p.x, p.y+.76, p.z-1.3+approach*.89)
    cam.rotateZ(right*.033*approach*(1-pullback))
    cam.fov=fov+6-approach*8+pullback*5
  }
  cam.updateProjectionMatrix()
  return { finished: index >= count - 1, dt, boost: a.boost, speed: a.speed, hit: index >= impact }
}
