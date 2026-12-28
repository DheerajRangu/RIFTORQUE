// Time since pane release, in seconds. Solve impacts analytically so a slow
// frame or a return to the block can't send fragments below the pavement.
export function shardFlight(age: number, height: number, downward: number, rebound: number,
  out: { height: number; travel: number; tumble: number }) {
  const g = 9.81
  const speed = Math.sqrt(downward * downward + 2 * g * height)
  const contact = 2 * height / (speed + downward)
  const t = Math.min(age, contact)
  out.height = Math.max(0, height - t * (downward + .5 * g * t))
  out.travel = out.tumble = t
  if (age <= contact) return
  const up = speed * rebound
  const bounce = Math.min(age - t, 2 * up / g)
  out.height = Math.max(0, bounce * (up - .5 * g * bounce))
  const slide = Math.min(.42, age - t - bounce)
  out.travel += .49 * bounce + .32 * slide * (1 - slide / .84)
  out.tumble += .56 * bounce
}
