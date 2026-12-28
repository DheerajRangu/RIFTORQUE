import { MathUtils, Vector3 } from 'three'

// The clear dusk panorama looks across the harbour, 28 degrees off the
// avenue. Orient the solar arc to the bright disk, including its water trail.
const east = new Vector3(-0.48, 0, 0.877).normalize()
const noon = new Vector3(-0.274, 0.95, -0.15).normalize()
export function solarDirection(hour: number, target: Vector3) {
  // Extend the low sun into both twilight periods, with a continuous arc
  // through midnight. The small elevation offset keeps dusk above the ridge.
  const angle = ((hour - 12) * Math.PI) / 12
  target.copy(noon).multiplyScalar(Math.cos(angle)).addScaledVector(east, -Math.sin(angle))
  target.y += 0.17
  return target.normalize()
}

export function cityExtinction(
  height: number,
  coast: number,
  rain: number,
  cloud: number,
  mist: number,
) {
  // Haze falls off with altitude. Keep the sea horizon visible in clear air
  // and lose the next few blocks progressively as a front rolls in.
  const ground = Math.exp(-Math.max(0, height) / 114)
  const clear = MathUtils.lerp(0.00255, 0.00088, coast)
  return (
    clear * (0.54 + 0.46 * ground) +
    (0.00135 * cloud + 0.00155 * rain + 0.009 * mist) * (0.34 + 0.66 * ground)
  )
}
