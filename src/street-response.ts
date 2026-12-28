import { Vector2, Vector4 } from 'three'

export const lampHealth = new Vector2(1, 1)
export const strobes = [new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0)]
type Signal = { x: number; z: number; y: number; vx: number; vz: number }
const pool: Signal[] = []
export const signals: Signal[] = []
let first = Infinity,
  second = Infinity
export function clearSignals() {
  signals.length = 0
  first = second = Infinity
  for (const light of strobes) light.w = 0
}
export function signal(
  x: number,
  y: number,
  z: number,
  yaw: number,
  speed: number,
  red: boolean,
  distanceSq: number,
) {
  const i = signals.length
  const s = (pool[i] ??= { x: 0, y: 0, z: 0, vx: 0, vz: 0 })
  s.x = x
  s.y = y
  s.z = z
  s.vx = -Math.sin(yaw) * speed
  s.vz = -Math.cos(yaw) * speed
  signals.push(s)
  if (distanceSq >= second || distanceSq > 105 ** 2 || Math.abs(y) > 2) return
  if (distanceSq < first) {
    second = first
    first = distanceSq
    strobes[1].copy(strobes[0])
    strobes[0].set(x, y + 1.5, z, red ? 1 : -1)
  } else {
    second = distanceSq
    strobes[1].set(x, y + 1.5, z, red ? 1 : -1)
  }
}
export function approaching(x: number, z: number) {
  let best = 32 ** 2,
    target: Signal | undefined
  for (const s of signals) {
    const dx = x - s.x,
      dz = z - s.z,
      d = dx * dx + dz * dz
    if (Math.abs(s.y) > 2 || d >= best || dx * s.vx + dz * s.vz <= 0) continue
    best = d
    target = s
  }
  return target
}
// Compare the times when the cruiser and the full civilian vehicle occupy the lane.
export function crossingGap(
  s: Signal,
  h: boolean,
  d: number,
  along: number,
  across: number,
  length: number,
  speed: number,
) {
  const cross = h ? s.vz : s.vx
  if (Math.abs(cross) < 4) return Infinity
  const t = (across - (h ? s.z : s.x)) / cross
  if (t < -0.2 || t > 3.2) return Infinity
  const dist = ((h ? s.x : s.z) + t * (h ? s.vx : s.vz) - along) * d
  if (
    dist <= length + 2 ||
    dist > 65 ||
    dist + length + 3 < speed * (t - 0.65) ||
    dist - length - 3 > Math.max(5, speed) * (t + 1.15)
  )
    return Infinity
  return Math.max(0, dist - length - 4)
}

// Only give way to a responder catching up along this lane. Cross traffic
// uses crossingGap, which reserves the entire intersection instead.
export function rearSiren(h:boolean,d:number,along:number,across:number,y:number,speed:number){
  let urgency=0
  for(const s of signals){
    const closing=(h?s.vx:s.vz)*d-speed
    if(closing<1 || Math.abs(h?s.vz:s.vx)>5 || Math.abs(s.y-y)>1.8)continue
    const behind=(along-(h?s.x:s.z))*d
    const lateral=Math.abs(across-(h?s.z:s.x))
    if(behind<0 || behind>65 || lateral>2.7)continue
    urgency=Math.max(urgency,Math.min(1,Math.max(0,(4-behind/closing)/2.5)))
  }
  return urgency
}

// Cap relative speed by the stopping distance left between both bumpers.
// Keep the limit outside the attack lane so flankers can still pass.
export function followLimit(rear:number,side:number,forward:number,wet:number){
  if(rear<=0 || Math.abs(side)>2.25)return Infinity
  const room=Math.max(0,rear-5.45)
  return Math.max(0,forward)+Math.min(1.7*room,Math.sqrt(2*(14-4*wet)*room))
}
