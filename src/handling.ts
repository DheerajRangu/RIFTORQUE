import { MathUtils as M } from 'three'

// Signed angle between the chassis and its ground velocity. Positive slip
// means the rear axle is sliding right in a left-hand turn.
const rest = { slip: 0, loose: 0, yawRate: 0, spin: 0, intensity: 0, speed: 0 }
export const slide = { ...rest, revision: 0 }
export function resetSlide() {
  Object.assign(slide, rest)
  slide.revision++
}
export function rotation(
  dt: number,
  normal: number,
  steer: number,
  longitudinal: number,
  lateral: number,
  handbrake: boolean,
  power: boolean,
  brake: boolean,
  grip: number,
  grounded: boolean,
) {
  if (!grounded || longitudinal < 4) {
    Object.assign(slide, rest)
    return normal
  }
  const speed = Math.hypot(longitudinal, lateral)
  const slip = Math.atan2(lateral, longitudinal)
  const counter = Math.max(0, -steer * Math.sign(slip))
  // A tap breaks rear traction. Throttle sustains the slide, while
  // countersteering transfers load back onto the rear tyres.
  const hold = power && !brake && Math.abs(slip) > 0.21 && Math.abs(steer) > 0.18
  const fade = (hold ? 1.2 : 3.4) + counter * 2.8
  slide.loose = M.damp(
    slide.loose,
    handbrake ? M.smoothstep(speed, 6, 14) : 0,
    handbrake ? 10 : fade * grip,
    dt,
  )
  if (slide.loose < 0.008) slide.loose = 0
  const yawLimit = M.clamp(39 / speed, 0.78, 2.05)
  const lock = normal * (1 + slide.loose * (0.88 + 0.32 * counter))
  const restore =
    slip * (1 - slide.loose) * 1.85 + Math.sign(slip) * Math.max(0, Math.abs(slip) - 0.57) * 5
  const request = M.clamp(lock - restore, -yawLimit, yawLimit)
  const sliding = slide.loose > 0 || Math.abs(slide.spin) > 0.01 || slide.intensity > 0
  slide.yawRate = sliding ? M.damp(slide.yawRate, request, 8 + counter * 5, dt) : normal
  slide.spin = M.damp(slide.spin, 0, 3.3 + counter * 4, dt)
  return slide.yawRate + slide.spin
}
export function traction(
  dt: number,
  forward: number,
  side: number,
  grip: number,
  assist: number,
  throttle: boolean,
) {
  const speed = Math.hypot(forward, side)
  const angle = Math.atan2(side, forward)
  const loose = slide.loose
  const cornering = M.lerp(10, throttle ? 1.42 : 1.86, loose) * grip + assist * 24
  // Limit lateral force while sliding. Redirect part of the recovered
  // lateral velocity along the wheels instead of discarding all of it.
  const bound = (24 + 10 * (1 - loose)) * grip * dt
  const damping = side * (1 - Math.exp(-dt * cornering))
  const remaining = side - M.lerp(damping, M.clamp(damping, -bound, bound), loose)
  slide.speed = speed
  slide.slip = loose > 0 && speed > 6 ? angle : 0
  slide.intensity = M.smoothstep(Math.abs(slide.slip), 0.115, 0.55) * M.smoothstep(speed, 6, 17)
  const energy = Math.max(0, side * side - remaining * remaining)
  const recovery = loose * (throttle ? 0.68 : 0.45)
  return {
    forward: recovery && forward > 0 ? Math.sqrt(forward * forward + energy * recovery) : forward,
    side: remaining,
  }
}
