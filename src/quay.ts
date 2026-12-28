// The pier is level with the road. The container is 3 m high, plus skid clearance.
const floor = 1.57
const gravity = 9.81

export function hoist() {
  return { x: 699, y: 10, vx: 0, vy: 0, impact: 0, landX: 699, age: -1 }
}

type Hoist = ReturnType<typeof hoist>

// Sample the same trajectory in the fixed-step simulation and the renderer.
// Store the last intact pose so that the fall starts where the player saw it.
export function travel(load: Hoist, clock: number, index: number) {
  const phase = clock * 0.23 + index * 2.15
  const s = Math.sin(phase),
    c = Math.cos(phase)
  load.x = 701 + 14 * s
  load.vx = 14 * 0.23 * c
  load.y = 11.6 - 5.6 * s * s
  load.vy = -11.2 * s * c * 0.23
}

export function detach(load: Hoist) {
  load.impact = (load.vy + Math.sqrt(load.vy ** 2 + 2 * gravity * (load.y - floor))) / gravity
  load.landX = load.x + load.impact * load.vx
}

export function dropped(load: Hoist, age: number) {
  const t = age - load.impact
  if (t < 0)
    return {
      x: load.x + age * load.vx,
      y: load.y + load.vy * age - (gravity * age ** 2) / 2,
      roll: 0,
    }
  const bounce = (load.impact * gravity - load.vy) * 0.16
  const height = Math.max(0, bounce * t - (gravity * t ** 2) / 2)
  const roll = Math.sin(t * 15) * Math.exp(-7 * t) * 0.057
  return {
    x: load.landX + (load.vx * (1 - Math.exp(-5 * t))) / 5,
    y: floor + height + Math.abs(Math.sin(roll)) * 5,
    roll,
  }
}

// An incident closes only the near approach until the boom settles.
export function quayClearance(
  front: number,
  direction: number,
  cranes: { z: number; age: number }[],
) {
  let gap = Infinity
  for (const crane of cranes) {
    if (crane.age < 0 || crane.age >= 4) continue
    const ahead = (crane.z - front) * direction
    if (ahead >= 10 && ahead < 78) gap = Math.min(gap, Math.max(0, ahead - 19))
  }
  return gap
}
