import { boroughAt } from './boroughs.ts'
// Metres in the original Neon City coordinate system. The atlas, physics,
// radar, street names and geometry all use these same survey points.
export const pad = { x: 935, z: -72, y: 68 }
export const onRunway=(x:number,z:number)=>Math.abs(x-1070)<19.5&&Math.abs(z+198)<149.5
export const onPad = (x: number, z: number) => Math.abs(x - pad.x) < 18 && Math.abs(z - pad.z) < 20
export function padApproach({ x, y, z }: { x: number; y: number; z: number }) {
  const distance = Math.hypot(x - pad.x, z - pad.z)
  if (distance > 67 || y < pad.y - 1) return -1
  return onPad(x, z) ? 0 : Math.round(distance)
}
export const inHills = (x: number, z: number) => x < -960 && x > -1920 && z < -960 && z > -1920
export const inOldTown = (x: number, z: number) =>
  Math.abs(x + 320) < 160 && Math.abs(z + 800) < 160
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
// Both routes share an elevation profile, including through the two merges.
export function trailOffset(z:number){
  if(z>=-1520||z<=-1890)return 0
  return 6+53*Math.sin(Math.PI*(-z-1520)/370)**2
}
export const cedarLine=mountainLine.filter(p=>p.z<=-1520&&p.z>=-1890).map(p=>({...p,x:p.x+trailOffset(p.z)}))
export const eastEdge=(z:number)=>Math.max(11.5,trailOffset(z)+5.5)
export function onRidge(x:number,z:number){
  if(!inHills(x,z))return false
  const dx=x-ridge(z).x
  return dx> -11.5 && dx<eastEdge(z)
}
export function trailLane(x:number,z:number){
  const d=trailOffset(z)
  return d>0 && x-ridge(z).x>Math.max(5,d/2)
}
export const districts = [
  { name: 'Kasumi Grand Crossing', x: 2.55, z: 38, tip: 'Wait for green, then cross north' },
  { name: 'Underground Neon', x: -240, z: 951, tip: 'Park inside the garage on the right' },
  { name: 'Royal Marina', x: 646.4, z: 446, tip: 'Cruise north below 60 km/h' },
  { name: 'SkyRail', x: -317.45, z: -305, tip: 'Stop under the SkyRail sign for 3 s' },
  { name: 'Industrial Harbour', x: 642.55, z: -77, tip: 'Freight run · pass the next two cranes' },
  { name: 'Mountain Heights', x: -1436, z: -988, tip: 'Follow the ridge to the north exit' },
  { name: 'Skyport International', x: pad.x, z: pad.z + 49, tip: 'Brake over 03 and tap Land' },
  { name: 'Old Town', x: -317.45, z: -661, tip: 'Slow to 30 km/h and stop by the shrine' },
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
  { district: 0, name: 'Green light', reward: 75 },
  { district: 1, name: 'Night garage', reward: 60 },
  { district: 2, name: 'Marina cruise', reward: 95 },
  { district: 3, name: 'Last connection', reward: 85 },
  { district: 4, name: 'Freight run', reward: 100 },
  { district: 5, name: 'Ridge run', reward: 150 },
  { district: 6, name: 'Skyport landing', reward: 90 },
  { district: 7, name: 'Temple stop', reward: 80 },
]
export function cityRoute() {
  let cargo = 0,
    climb = 0,
    approach = false
  let gate = 0,
    marina = 0,
    hold = 0,
    temple = false
  const guide = { district: -1, text: '' }
  function hint(district: number, text: string) {
    guide.district = district
    guide.text = text
  }
  function reset() {
    cargo = climb = 0
    approach = false
    gate = marina = hold = 0
    temple = false
    hint(-1, '')
  }
  function visit(
    { x, y, z }: { x: number; y: number; z: number },
    air: boolean,
    speed: number,
    dt = 0,
    green = false,
    safe = true,
  ) {
    hint(-1, '')
    const kmh = Math.abs(speed) * 3.6
    if (air || Math.abs(y) > 1 || !safe) {
      gate = marina = hold = 0
      temple = false
    } else {
      if (x < 0.4 || x > 10 || z > 52 || z < -32) gate = 0
      else {
        if (z >= 17 && kmh < 2 && !green) gate = 1
        if (gate === 1 && z < 17) gate = green ? 2 : 0
        if (gate === 2 && z <= -18) {
          gate = 0
          return 0
        }
        if (z >= 17 || gate)
          hint(
            0,
            gate === 2
              ? 'Clear the crossing'
              : green
                ? 'Cross north on green'
                : 'Wait behind the line',
          )
      }
      if (x < 640 || x > 650 || z > 463 || z < 263 || kmh > 60) marina = 0
      else {
        if (z >= 427) marina = 1
        if (marina === 1 && z <= 365 && z > 337) marina = 2
        if (marina === 2 && z <= 290) {
          marina = 0
          return 2
        }
        if (marina) hint(2, '≤ 60 km/h  ·  ' + Math.max(0, Math.ceil(z - 290)) + ' m')
      }
      const platform = x > -320 && x < -309 && z < -300 && z > -366
      if (!platform || Math.abs(z + 352) > 6 || kmh > 1.8) hold = 0
      else hold += Math.min(0.1, Math.max(0, dt))
      if (hold >= 3) {
        hold = 0
        return 3
      }
      if (platform)
        hint(
          3,
          Math.abs(z + 352) > 6
            ? 'Stop at sign  ·  ' + Math.round(Math.abs(z + 352)) + ' m'
            : 'Hold  ·  ' + (3 - hold).toFixed(1) + ' s',
        )
      if (x < -320 || x > -308 || z > -650 || z < -706 || kmh > 30) temple = false
      else {
        if (z >= -675) temple = true
        if (temple && Math.abs(z + 696) < 5 && kmh < 2) {
          temple = false
          return 7
        }
        if (temple) hint(7, '≤ 30 km/h  ·  Stop in ' + Math.round(Math.abs(z + 696)) + ' m')
      }
    }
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
  return { visit, reset, guide }
}
