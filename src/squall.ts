import {hunt,eyeX,eyeZ} from './hunt-rules.ts'
import { air, weather } from './forecast.ts'

const clamp = (n: number) => Math.min(1,Math.max(0,n))
const ease = (n: number) => clamp(n)**2 * (3 - 2*clamp(n))

// One front per city block with a soft handoff between passes. World coordinates
// stay fixed when the driver turns around or switches camera.
const streets = [0, 320, -160, 480]
export const squall = {
  x: 0, z: 0, waterZ: 0, intensity: 0, depth: 0, gustX: 0, gustZ: 0,
  distance: Infinity, drag: 0, grip: 1, warning: '',
}
// A side street fills from the junction out. Delay the crest by distance
// from the kerb, then drain before the next 160 m block takes over.
// The vertex shader in squall-view uses these same profiles in metres.
export function floodDepth(x:number, z:number) {
  const s = squall
  if (!s.intensity) return 0
  const dx = Math.abs(x-s.x), dz = z-s.waterZ
  const main = ease((11-dx)/2)*ease((49-Math.abs(dz))/16)
  const junction = Math.round(s.waterZ/160)*160
  const outward = Math.max(0,dx-9)
  const branch = ease((11-Math.abs(z-junction))/2) * ease((64-dx)/32) *
    ease((49-Math.abs(dz+.65*outward))/16) * ease((69-Math.abs(junction-s.waterZ))/16)
  return s.intensity*Math.max(main,branch*(1-.008*outward))
}

export function sampleStorm(x: number, y: number, z: number, speed: number, enabled: boolean) {
  const s = squall
  s.intensity = s.depth = s.gustX = s.gustZ = s.drag = 0
  s.distance = Infinity
  s.grip = 1
  s.warning = ''
  const clock = weather.id === 12 ? air.time % 352 - 192 : air.time
  if(hunt.active){
    s.intensity=1
    s.x=eyeX()
    s.z=eyeZ()
  }else{
    if (!enabled || air.map || air.locked || (weather.id !== 8 && weather.id !== 12)) return
    if (clock < 0 || (weather.id === 12 && clock >= 32)) return
    const phase = clock % 32
    s.intensity = ease(phase/3)*ease((32-phase)/4)*ease((air.thunder-.5)/.38)*ease(air.rain/.85)
    if (!s.intensity) return
    s.x = streets[Math.floor(clock/32)%streets.length]
    s.z = -151 + phase*10
  }
  s.waterZ = s.z+53
  const dx=x-s.x, dz=z-s.z, distance=Math.hypot(dx,dz)
  s.distance=distance
  const depth = floodDepth(x,z)
  s.depth = y > -.5 && y < .3 ? depth : 0
  const exposure = air.cover || y < -.5 ? 0 : ease((88-distance)/74)*ease((160-y)/55)*s.intensity
  if (s.depth>.3) s.warning='FLASH FLOOD'
  else if (exposure>.1) s.warning='TORNADO'
  if ((!hunt.active && !weather.physics) || (hunt.active && hunt.shield>0)) return
  const power = hunt.active && hunt.fury ? 1.28 : weather.physics===2 ? 1 : .52
  const wind = power * exposure * (14+3*Math.sin((hunt.active?hunt.time:clock)*3)) / Math.max(8,distance)
  s.gustX = (-dz-.4*dx)*wind
  s.gustZ = (dx-.4*dz)*wind
  // Flow splits at the junction. Cross-current is weaker on the shallow
  // edge and cannot affect a car in flight or under the hunt shield.
  const split = ease((Math.abs(dx)-8)/8)
  s.gustX += Math.sign(dx)*split*s.depth*power*3.6
  s.gustZ += (1-split)*s.depth*power*1.8
  s.drag = s.depth*power*(.28+.21*ease(Math.abs(speed)/26))
  s.grip = 1 - s.depth*power*(.12+.24*ease((Math.abs(speed)-8)/30))
}
