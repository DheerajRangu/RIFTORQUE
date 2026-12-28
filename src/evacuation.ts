import { squall } from './squall.ts'

// Give the crossing a head start before the surge reaches the first kerb.
export function crossingAlert() {
  return squall.intensity > .18 && squall.x === 0 && squall.z < 67
}

// Block approaches, leaving vehicles already in the junction room to exit.
export function floodGap(horizontal: boolean, dir: number, street: number, front: number) {
  const s = squall
  if (s.intensity < .18) return Infinity
  if (horizontal) {
    if (street < s.z - 35 || street > s.waterZ + 79) return Infinity
    const d = (s.x - front)*dir
    // Keep the waiting queue beyond the flooded side street. A car
    // already inside the intersection must still be able to clear it.
    const advance = Math.min(1, Math.max(0, (s.waterZ + 59 - street) / 36))
    const stop = 18 + 49 * advance * advance * (3 - 2 * advance)
    return d > 12 ? Math.max(0,d-stop) : Infinity
  }
  if (street !== s.x) return Infinity
  const d = dir > 0 ? s.z - 28 - front : front - s.waterZ - 59
  if (dir < 0 && front < s.z - 22) return Infinity
  if (dir > 0 && front > s.z - 28) return Infinity
  return Math.max(0,d)
}

// People already on a pavement run away from the water without leaving
// their block or doubling back into a perpendicular lane.
export function escapeAlong(horizontal:boolean, along:number, across:number, block:number) {
  const s=squall
  if (s.intensity < .18) return 0
  const dx=(horizontal ? along : across)-s.x
  const dz=(horizontal ? across : along)-s.z
  if (Math.abs(dx)>52 || dz < -32 || dz > 126) return 0
  const direction = Math.sign(horizontal ? dx : dz-24) || 1
  return (along-block)*direction < 61 ? direction : 0
}

// The case follows the outside hand of the first paramedic after release.
export function handoff(t: number) {
  const smooth = (x:number,a:number,b:number) => {
    const u = Math.min(1,Math.max(0,(x-a)/(b-a)))
    return u*u*(3-2*u)
  }
  const lift = smooth(t, 15, 17)
  const walk = smooth(t, 18, 22)
  const load = smooth(t, 22, 23)
  return {
    x: 5.47 + 1.89 * load,
    z: .25 + 5.6 * walk + 1.5 * load,
    y: .21 + .47 * lift + .31 * load,
  }
}
