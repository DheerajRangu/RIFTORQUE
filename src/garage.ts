import { company, readCompany } from './syndicate-rules.ts'
import { ledger, restoreLedger } from './takeover-rules.ts'
import { stock, restoreStock } from './arsenal-rules.ts'
import { stampMask } from './boroughs.ts'
import { worldCount } from './realms.ts'
const key = 'neon.city.garage.1'
export const parts = ['Motor', 'Boost tank', 'Armour']
export const cars = [
  {
    name: 'Kestrel',
    type: 'Street coupe',
    cost: 0,
    power: 'Pulse',
    color: '#e26227',
    accent: '#6efaff',
    accel: 1,
    turn: 1,
    armor: 1,
    duration: 0,
    cooldown: 5,
    detail:
      'Balanced handling. Pulse clears nearby cars and buildings. All models include Pulse and folding wings.',
  },
  {
    name: 'Vanta R',
    type: 'Sprint prototype',
    cost: 550,
    power: 'Surge',
    color: '#9133ff',
    accent: '#ed86ff',
    accel: 1.19,
    turn: 1.07,
    armor: 1.15,
    duration: 3,
    cooldown: 13,
    detail:
      'Launch from rest or outrun patrols with 3 seconds of extra thrust. No nitro needed. Lightweight body takes more damage.',
  },
  {
    name: 'Bastion',
    type: 'Armoured ram',
    cost: 950,
    power: 'Guard',
    color: '#f6891b',
    accent: '#ffb455',
    accel: 0.92,
    turn: 0.89,
    armor: 0.67,
    duration: 5,
    cooldown: 18,
    detail:
      'Brace for 5 seconds to absorb collision damage, smash walls harder and roll through spike strips.',
  },
  {
    name: 'Spectre',
    type: 'Electronic warfare',
    cost: 1450,
    power: 'Jam',
    color: '#0c5964',
    accent: '#65ffe0',
    accel: 1.06,
    turn: 1.22,
    armor: 0.96,
    duration: 5,
    cooldown: 21,
    detail:
      'Block police tracking for 5 seconds. Turn down a side street while patrols search your last known position.',
  },
  {
    name: 'Phantom X',
    type: 'Stealth interceptor',
    cost: 2100,
    power: 'Cloak',
    color: '#232243',
    accent: '#b79aff',
    accel: 1.14,
    turn: 1.25,
    armor: 0.94,
    duration: 8,
    cooldown: 24,
    detail: 'Vanish from police radar for 8s. Break an arrest and accelerate the search countdown.',
  },
  {
    name: 'Titan V12',
    type: 'Siege truck',
    cost: 2600,
    power: 'Ram',
    color: '#716a43',
    accent: '#ffc354',
    accel: 1.07,
    turn: 0.91,
    armor: 0.52,
    duration: 5,
    cooldown: 19,
    detail:
      'Charge through barricades with reinforced armour, powered ramming and spike protection for 5s.',
  },
  {
    name: 'Spectre Rift',
    type: 'Phase runner',
    cost: 3100,
    power: 'Blink',
    color: '#023c87',
    accent: '#79eeff',
    accel: 1.2,
    turn: 1.2,
    armor: 1,
    duration: 0.6,
    cooldown: 9,
    detail: 'Jump up to 42 m ahead on level streets or in flight. Solid obstacles shorten the jump.',
  },
  {
    name: 'Vortex',
    type: 'Seismic coupe',
    cost: 3500,
    power: 'Quake',
    color: '#9c2044',
    accent: '#ff719d',
    accel: 1.1,
    turn: 1.15,
    armor: 0.8,
    duration: 1,
    cooldown: 20,
    detail: 'Send a 55 m expanding shockwave through traffic, patrols and destructible structures.',
  },
  {
    name: 'Reaper',
    type: 'Salvage racer',
    cost: 4000,
    power: 'Drain',
    color: '#30352b',
    accent: '#caff42',
    accel: 1.21,
    turn: 1.12,
    armor: 0.93,
    duration: 4,
    cooldown: 18,
    detail: 'Convert up to 35 hull damage into repairs, nitro and 4s of thrust. Requires a damaged car.',
  },
  {
    name: 'Valkyrie',
    type: 'Jet interceptor',
    cost: 4500,
    power: 'Jet',
    color: '#e9e5db',
    accent: '#ff973d',
    accel: 1.16,
    turn: 1.24,
    armor: 0.86,
    duration: 6,
    cooldown: 19,
    detail:
      'Launch into flight with 6s of afterburner thrust and faster climbing. Clear overhead cover first.',
  },
  {
    name: 'Chronos',
    type: 'Time bender',
    cost: 5200,
    power: 'Warp',
    color: '#985810',
    accent: '#ffe491',
    accel: 1.15,
    turn: 1.3,
    armor: 0.84,
    duration: 6,
    cooldown: 23,
    detail:
      'Slow road traffic and pursuing patrols to 30% speed for 6s. Your car and race clock stay at normal speed.',
  },
  {
    name: 'Leviathan',
    type: 'Submersible',
    cost: 6000,
    power: 'Dive',
    color: '#00655f',
    accent: '#42fff1',
    accel: 1.1,
    turn: 1.1,
    armor: 0.69,
    duration: 24,
    cooldown: 32,
    detail:
      'Fly over deep water in Neon City. Dive for 24s, steer and adjust depth with altitude controls. Tap again to surface.',
  },
  {
    name: 'Kitsune',
    type: 'Glass Tigers',
    cost: 0,
    power: 'Flash',
    color: '#e45122',
    accent: '#ffc185',
    accel: 1.27,
    turn: 1.16,
    armor: 0.95,
    duration: 2.8,
    cooldown: 12,
    detail: 'Launch with instant thrust and refill 40 nitro. Win Torii Vale and enter Lantern Works.',
  },
  {
    name: 'Anvil GT',
    type: 'Ash Union',
    cost: 0,
    power: 'Forge',
    color: '#597033',
    accent: '#bdff72',
    accel: 1.09,
    turn: 1.08,
    armor: 0.6,
    duration: 4,
    cooldown: 22,
    detail: 'Repair 18 hull and shield against impacts for 4s. Win Prism Hollow and enter Kiln Nine.',
  },
  {
    name: 'Apogee',
    type: 'Zero Orbit',
    cost: 0,
    power: 'Vector',
    color: '#1962ad',
    accent: '#70f6ff',
    accel: 1.21,
    turn: 1.19,
    armor: 0.85,
    duration: 6,
    cooldown: 18,
    detail: 'Increase steering response and grip for 6s. Win Halo Station and enter Dock Zero.',
  },
  {
    name: 'Nocturne',
    type: 'Night Shift',
    cost: 0,
    power: 'Ghost',
    color: '#60298e',
    accent: '#ff89e6',
    accel: 1.24,
    turn: 1.24,
    armor: 0.8,
    duration: 4,
    cooldown: 23,
    detail: 'Jam patrols and surge for 4s. Win Midnight Grid and enter The Last Lift.',
  },
  {
    name: 'Akari RS', type: 'Midnight champion', cost: 0, power: 'Redline',
    color: '#a61935', accent: '#ffbd59', accel: 1.29, turn: 1.13, armor: .96,
    duration: 3, cooldown: 16,
    detail: 'Win all three Akari midnight races. Redline delivers three seconds of thrust and extra grip.',
  },
]
export const garage = {
  tunnelTimes:[0,0,0],
  vault46:false,
  midnightTimes: [0,0,0],
  heldCar: 0,
  heldBy: 0,
  crewTimes: Array<number>(worldCount).fill(0),
  worlds: [0],
  overtimeWins: 0,
  overtimeBest: 0,
  company: company(),
  territory: ledger(),
  arsenal: stock(),
  bossTimes: [0, 0, 0],
  rescueTimes: [0, 0, 0, 0],
  heistTimes: [0, 0, 0],
  skyBest: 0,
  titanBest: 0,
  tsunamiBest: 0,
  volcanoBest: 0,
  blackoutBest: 0,
  trainBest: 0,
  outbreakBest: 0,
  truckBest: [0, 0],
  truckParts: [0, 0, 0],
  escortBest: 0,
  paradiseBest: 0,
  wantedWins: 0,
  wantedBest: 0,
  chaosWins: 0,
  chaosBest: 0,
  discoveries: 0,
  nightBays: 0,
  lanternBest:[0,0],
  sprintTime:0,
  stripTimes: [0,0],
  marinaBest: 0,
  streetTimes: [0,0,0],
  districtBest: 0,
  cityJobs: 0,
  visits: 0,
  cityStamps: 0,
  vaultTimes: Array<number>(worldCount * 2).fill(0),
  vaultClears: 0,
  rings: Array<number>(worldCount).fill(0),
  mods: Array<number>(6).fill(0),
  times: Array<number>(worldCount * 2).fill(0),
  highs: [0, 0, 0],
  medals: [0, 0, 0],
  mileBest: 0,
  bonus: 0,
  credits: 0,
  owned: [0],
  selected: 0,
  levels: [0, 0, 0],
  drift: 0,
}
try {
  const data = JSON.parse(localStorage.getItem(key) || '{}')
  if (Array.isArray(data.crewTimes))
    garage.crewTimes = garage.crewTimes.map((_, i) => {
      const t = data.crewTimes[i]
      return Number.isFinite(t) && t > 0 ? t : 0
    })
  if (Number.isSafeInteger(data.overtimeWins) && data.overtimeWins > 0)
    garage.overtimeWins = data.overtimeWins
  if (Number.isFinite(data.overtimeBest) && data.overtimeBest > 0 && data.overtimeBest <= 70)
    garage.overtimeBest = data.overtimeBest
  garage.company = readCompany(data.company)
  garage.territory = restoreLedger(data.territory)
  garage.arsenal = restoreStock(data.arsenal)
  garage.bossTimes.forEach((_, i) => {
    const t = data.bossTimes?.[i]
    if (Number.isFinite(t) && t > 0) garage.bossTimes[i] = t
  })
  garage.rescueTimes.forEach((_, i) => {
    const t = data.rescueTimes?.[i]
    if (Number.isFinite(t) && t > 0) garage.rescueTimes[i] = t
  })
  for (let i = 0; i < garage.heistTimes.length; i++) {
    const t = data.heistTimes?.[i]
    if (Number.isFinite(t) && t > 0) garage.heistTimes[i] = t
  }
  for (const field of ['truckBest', 'truckParts'] as const) {
    garage[field].forEach((_, i) => {
      const n = data[field]?.[i]
      if (Number.isSafeInteger(n) && n >= 0 && (field === 'truckBest' || n <= 3)) garage[field][i] = n
    })
  }
  if (Number.isSafeInteger(data.outbreakBest) && data.outbreakBest > 0)
    garage.outbreakBest = data.outbreakBest
  if (Number.isSafeInteger(data.trainBest) && data.trainBest > 0) garage.trainBest = data.trainBest
  if (Number.isSafeInteger(data.blackoutBest) && data.blackoutBest > 0)
    garage.blackoutBest = data.blackoutBest
  if (Number.isSafeInteger(data.volcanoBest) && data.volcanoBest > 0)
    garage.volcanoBest = data.volcanoBest
  if (Number.isSafeInteger(data.tsunamiBest) && data.tsunamiBest > 0)
    garage.tsunamiBest = data.tsunamiBest
  if (Number.isSafeInteger(data.titanBest) && data.titanBest > 0) garage.titanBest = data.titanBest
  if (Number.isSafeInteger(data.skyBest) && data.skyBest > 0) garage.skyBest = data.skyBest
  if (Number.isSafeInteger(data.escortBest) && data.escortBest > 0) garage.escortBest = data.escortBest
  if (Number.isSafeInteger(data.paradiseBest) && data.paradiseBest > 0)
    garage.paradiseBest = data.paradiseBest
  if (Number.isSafeInteger(data.wantedWins) && data.wantedWins > 0) garage.wantedWins = data.wantedWins
  if (Number.isFinite(data.wantedBest) && data.wantedBest > 0 && data.wantedBest <= 85)
    garage.wantedBest = data.wantedBest
  if (Number.isSafeInteger(data.chaosWins) && data.chaosWins > 0) garage.chaosWins = data.chaosWins
  if (Number.isFinite(data.chaosBest) && data.chaosBest > 0)
    garage.chaosBest = Math.min(180, data.chaosBest)
  if (Number.isInteger(data.cityStamps)) garage.cityStamps = data.cityStamps & stampMask
  if (Number.isInteger(data.visits)) garage.visits = data.visits & 255
  if (Number.isFinite(data.marinaBest) && data.marinaBest > 0) garage.marinaBest=data.marinaBest
  for(let i=0;i<2;i++)if(Number.isSafeInteger(data.lanternBest?.[i])&&data.lanternBest[i]>0)garage.lanternBest[i]=data.lanternBest[i]
  if(Number.isFinite(data.sprintTime)&&data.sprintTime>0&&data.sprintTime<=29)garage.sprintTime=data.sprintTime
  if(Number.isInteger(data.nightBays)) garage.nightBays=data.nightBays&3
  for(let i=0;i<2;i++) if(Number.isFinite(data.stripTimes?.[i])&&data.stripTimes[i]>0) garage.stripTimes[i]=data.stripTimes[i]
  if (Array.isArray(data.streetTimes)) {
    for (let i=0;i<3;i++) {
      const t=data.streetTimes[i]
      if (!Number.isFinite(t) || t<=0) break
      garage.streetTimes[i]=t
    }
  }
  if (Number.isFinite(data.districtBest) && data.districtBest > 0) garage.districtBest = data.districtBest
  if (Number.isInteger(data.cityJobs)) garage.cityJobs = data.cityJobs & 255
  if (Array.isArray(data.vaultTimes))
    garage.vaultTimes = garage.vaultTimes.map((_, i) => {
      const time = data.vaultTimes[i]
      return i >= 2 && Number.isFinite(time) && time > 0 && time <= 110 ? time : 0
    })
  if (Number.isSafeInteger(data.vaultClears) && data.vaultClears > 0)
    garage.vaultClears = data.vaultClears
  if (Number.isSafeInteger(data.discoveries) && data.discoveries >= 0)
    garage.discoveries = data.discoveries & ((1 << worldCount) - 1)
  if (Array.isArray(data.rings))
    garage.rings = garage.rings.map((_, i) => (Number.isInteger(data.rings[i]) ? data.rings[i] & 7 : 0))
  if (Array.isArray(data.worlds))
    garage.worlds = Array.from({ length: worldCount }, (_, i) => i).filter(
      (i) => i === 0 || data.worlds.includes(i),
    )
  for (let i = 0; i < garage.times.length; i++) {
    const level = data.mods?.[i],
      time = data.times?.[i]
    if (i < garage.mods.length && Number.isInteger(level) && level > 0 && level <= 3)
      garage.mods[i] = level
    if (Number.isFinite(time) && time > 0) garage.times[i] = time
  }
  if (Number.isFinite(data.mileBest) && data.mileBest > 0) garage.mileBest = data.mileBest
  if (Number.isSafeInteger(data.bonus) && data.bonus > 0) garage.bonus = data.bonus
  if (Number.isSafeInteger(data.credits) && data.credits >= 0) garage.credits = data.credits
  if (Array.isArray(data.owned))
    garage.owned = cars.map((_, i) => i).filter((i) => i === 0 || data.owned.includes(i))
  garage.midnightTimes.forEach((_,i)=>{
    const tunnel=data.tunnelTimes?.[i]
    if(Number.isFinite(tunnel)&&tunnel>0)garage.tunnelTimes[i]=tunnel
    const t=data.midnightTimes?.[i]
    if (Number.isFinite(t) && t>0) garage.midnightTimes[i]=t
  })
  garage.vault46=data.vault46===true
  if (Number.isInteger(data.heldCar) && data.heldCar>0 && data.heldCar<12 &&
      !garage.owned.includes(data.heldCar) && Number.isInteger(data.heldBy) &&
      data.heldBy>=0 && data.heldBy<6) {
    garage.heldCar=data.heldCar
    garage.heldBy=data.heldBy
  }
  if (garage.owned.includes(data.selected)) garage.selected = data.selected
  for (let i = 0; i < 3; i++) {
    const best = data.highs?.[i],
      medal = data.medals?.[i]
    if (Number.isSafeInteger(best) && best > 0) garage.highs[i] = best
    if (Number.isInteger(medal) && medal >= 0 && medal <= 3) garage.medals[i] = medal
    const rank = data.levels?.[i]
    if (Number.isInteger(rank) && rank >= 0 && rank <= 3) garage.levels[i] = rank
  }
} catch {}
export const price = (i: number) => [250, 480, 740][garage.levels[i]]
export function earn(amount: number) {
  garage.credits += amount
  try {
    localStorage.setItem(key, JSON.stringify(garage))
  } catch {}
}
export function buy(i: number) {
  if (garage.levels[i] >= 3 || garage.credits < price(i)) return
  const cost = price(i)
  garage.levels[i]++
  earn(-cost)
}

export function equip(i: number) {
  if (!Number.isInteger(i) || !cars[i] || (i>0 && i===garage.heldCar)) return false
  if (i >= 12 && !garage.owned.includes(i)) return false
  const cost = garage.owned.includes(i) ? 0 : cars[i].cost
  if (garage.credits < cost) return false
  if (cost) garage.owned.push(i)
  garage.selected = i
  earn(-cost)
  return true
}
