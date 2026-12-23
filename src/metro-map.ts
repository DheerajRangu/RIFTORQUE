import { boroughAt } from './boroughs.ts'
// Metres in the original Neon City coordinate system. The atlas, physics,
// radar, street names and geometry all use these same survey points.
export const pad = { x: 935, z: -72, y: 68 }
export const onPad = (x: number, z: number) => Math.abs(x - pad.x) < 18 && Math.abs(z - pad.z) < 20
export function padApproach({ x, y, z }: { x: number; y: number; z: number }) {
  const distance = Math.hypot(x - pad.x, z - pad.z)
  if (distance > 67 || y < pad.y - 1) return -1
  return onPad(x, z) ? 0 : Math.round(distance)
}
export const inHills = (x: number, z: number) => x < -960 && x > -1920 && z < -960 && z > -1920
export const inOldTown = (x: number, z: number) => Math.abs(x + 320) < 160 && Math.abs(z + 800) < 160
export const inArcade = (x: number, z: number) => Math.abs(x + 240) < 80 && Math.abs(z - 880) < 80
export const specialBlock = (x: number, z: number) =>
  !!boroughAt(x, z) || inHills(x, z) || inOldTown(x, z) || inArcade(x, z)
export const noSpan = (x: number, z: number) => specialBlock(x + 2, z) && specialBlock(x - 2, z)
export function ridge(z: number) {
  const t = Math.max(0, Math.min(1, (-960 - z) / 960))
  const s = Math.sin(t * Math.PI) ** 2
  return { x: -1440 + s * (106 * Math.sin(t * 12) + 43 * Math.sin(t * 24)), y: 91 * s }
}
export const mountainLine = Array.from({ length: 193 }, (_, i) => {
  const z = -960 - i * 5
  return { ...ridge(z), z }
})
export const onRidge = (x: number, z: number) => inHills(x, z) && Math.abs(x - ridge(z).x) < 11.5
export const districts = [
  { name: 'Kasumi Grand Crossing', x: 2.55, z: 38, tip: 'Watch the pedestrian signal' },
  { name: 'Underground Neon', x: -240, z: 951, tip: 'Park inside the garage on the right' },
  { name: 'Royal Marina', x: 646.4, z: 446, tip: 'Follow the yacht promenade' },
  { name: 'SkyRail', x: -317.45, z: -305, tip: 'Watch for the elevated express' },
  { name: 'Industrial Harbour', x: 642.55, z: -77, tip: 'Freight run · pass the next two cranes' },
  { name: 'Mountain Heights', x: -1436, z: -988, tip: 'Follow the ridge to the north exit' },
  { name: 'Skyport International', x: pad.x, z: pad.z + 49, tip: 'Brake over 03 and tap Land' },
  { name: 'Old Town', x: -317.45, z: -661, tip: 'Look for the temple gate' },
]
export function metroName(x: number, z: number) {
  if (inHills(x, z)) return 5
  if (inOldTown(x, z)) return 7
  if (inArcade(x, z)) return 1
  if (Math.abs(x) < 70 && Math.abs(z) < 85) return 0
  if (Math.abs(x + 320) < 85 && Math.abs(z + 320) < 97) return 3
  if (x > 598 && x < 730 && z > 233 && z < 555) return 2
  if (x > 600 && x < 785 && z < -52 && z > -360) return 4
  if (Math.abs(x - pad.x) < 87 && Math.abs(z - pad.z) < 92) return 6
  return -1
}
export const rushHour = (h: number) => (h >= 7 && h < 10) || (h >= 17 && h < 20)
export const localTime = { hour: 18.5 }

// One-off Free Drive objectives. Progress follows the car even if the driver
// reaches a district by road instead of using the map.
export const cityJobs = [
  { district: 1, name: 'Night garage', reward: 60 },
  { district: 4, name: 'Freight run', reward: 100 },
  { district: 5, name: 'Ridge run', reward: 150 },
  { district: 6, name: 'Skyport landing', reward: 90 },
]
export function cityRoute() {
  let cargo = 0,
    climb = 0,
    approach = false
  function reset() {
    cargo = climb = 0
    approach = false
  }
  function visit({ x, y, z }: { x: number; y: number; z: number }, air: boolean, speed: number) {
    if (air) approach = onPad(x, z) && y > pad.y
    else if (approach) {
      approach = false
      if (onPad(x, z) && Math.abs(y - pad.y) < 0.18) return 6
    }
    if (air) {
      cargo = climb = 0
      return -1
    }
    if (y < 1 && x > -231 && x < -214 && Math.abs(z - 915) < 4 && Math.abs(speed) < 1) return 1
    if (y > 1 || Math.abs(x - 640) > 11 || z > 0 || z < -305) cargo = 0
    else if (z > -138) cargo = 1
    else if (cargo === 1 && Math.abs(z + 157) < 5) cargo = 2
    else if (cargo === 2 && Math.abs(z + 282) < 5) {
      cargo = 0
      return 4
    }
    if (!onRidge(x, z)) climb = 0
    else if (z > -1020) climb = 1
    else if (climb === 1 && y >= 90) climb = 2
    else if (climb === 2 && z < -1900) {
      climb = 0
      return 5
    }
    return -1
  }
  return { visit, reset }
}
