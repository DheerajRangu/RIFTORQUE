import * as T from 'three'
import { player, cam } from './scene'
import { glass, collide, restore, impactSite, effects } from './crash'
import { labX, labZ, panes } from './impact-lab'

// Record transforms at the physics tick rate. No second simulation, rewards or video buffer.
const frames = Array.from({ length: 360 }, () => ({
  p: new T.Vector3(),
  yaw: 0,
  pitch: 0,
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
const at = (tick: number) => frames[tick % frames.length]
const outward = new T.Vector3(0, 0, 1)
export function clearReplay() {
  count = 0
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
  previous = position
  screens.forEach((o, i) => (o.visible = i >= at(previous).broken))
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
  const dt = delta * rate
  position = Math.min(count - 1, position + dt * 90)
  const index = Math.floor(position),
    a = at(index),
    b = at(Math.min(index + 1, count - 1)),
    k = position - index
  const lerp = (x: number, y: number) => T.MathUtils.lerp(x, y, k)
  const p = player.root.position.copy(a.p).lerp(b.p, k)
  player.root.rotation.y = lerp(a.yaw, b.yaw)
  player.pose(a.speed, -a.steer, 0, a.boost, position / 90, dt)
  player.body.rotation.x = lerp(a.pitch, b.pitch)
  player.body.rotation.z = lerp(a.roll, b.roll)
  for (let i = previous + 1; i <= index; i++) {
    const f = at(i)
    for (let j = at(i - 1).broken; j < f.broken; j++) {
      screens[j].visible = false
      glass.burst(new T.Vector3(f.p.x, 1, panes[j]), new T.Vector3(0, 0, -1), f.speed, 6)
    }
    if (i === impact) {
      const v = Math.max(9, Math.abs(at(i - 1).speed) * 1.2)
      impactSite.point.copy(point)
      impactSite.side = 0
      glass.hit(point, outward, v)
      collide(0, 0, -v, v)
    }
  }
  previous = index
  effects(dt, a.damage, a.speed)
  const s = position - impact
  const approach = reduced ? 0 : ease(s, -120, 12)
  const pullback = reduced ? 0 : ease(s, 4, 53)
  const right = p.x > labX + 3 ? -1 : 1
  // Start low on the rear quarter, track the nose through the glass,
  // then pull above the debris as playback returns to full speed.
  const arc = reduced ? 0 : 0.32 + approach * 1.35 - pullback * 1.06
  const radius = 7.6 - approach * 1.78 + pullback * 4.35
  cam.position.set(
    p.x + right * radius * Math.sin(arc),
    p.y + (reduced ? 2.4 : 1.2 - 0.48 * approach + pullback * 4.35),
    Math.max(labZ + 1.6, p.z + radius * Math.cos(arc)),
  )
  cam.lookAt(p.x, p.y + 0.78, p.z - 1.65 + pullback * 1.05)
  cam.rotateZ(right * 0.059 * approach * (1 - pullback))
  cam.fov = (innerWidth < innerHeight ? 79 : 63) - approach * 10 + pullback * 9
  cam.updateProjectionMatrix()
  return { finished: index >= count - 1, dt, boost: a.boost, speed: a.speed, hit: index >= impact }
}
