import {hunt} from './hunt-rules.ts'
export const skies = [
  'Clear Sky',
  'Sunny',
  'Partly Cloudy',
  'Overcast',
  'Light Drizzle',
  'Moderate Rain',
  'Heavy Rain',
  'Thunderstorm',
  'Extreme Storm',
  'Morning Mist',
  'Dense Fog',
  'After Rain',
  'Dynamic Weather',
]
// Rain, cloud, wind, fog, storm frequency.
const fronts = [
  [0, 0, 0.08, 0, 0],
  [0, 0.08, 0.12, 0, 0],
  [0, 0.35, 0.2, 0.02, 0],
  [0, 0.84, 0.32, 0.11, 0],
  [0.16, 0.68, 0.12, 0.08, 0],
  [0.42, 0.76, 0.24, 0.13, 0],
  [0.74, 0.9, 0.46, 0.22, 0],
  [0.85, 0.94, 0.35, 0.2, 0.55],
  [1, 1, 0.82, 0.34, 0.94],
  [0, 0.38, 0.07, 0.49, 0],
  [0, 0.64, 0.12, 0.93, 0],
  [0, 0.46, 0.14, 0.12, 0],
]
export const quick = [
  'Midnight Rain',
  'Neon Thunderstorm',
  'Rainy Sunset',
  'Morning Drizzle',
  'Mountain Mist',
  'After the Storm',
  'Extreme Rain',
  'Cinematic Rain',
  'Golden Evening',
  'Wet Dusk',
]
export function preset(id: number, hour = 18.5) {
  const [rain, cloud, wind, fog, thunder] = fronts[id] ?? fronts[5]
  return {
    id,
    clock:0,
    hour,
    rain,
    cloud,
    wind,
    fog,
    thunder,
    wet: id === 11 ? 0.92 : Math.min(1, rain * 1.6),
    speed: 1,
    physics: 0,
    reflection: 1,
    volume: 0.8,
    wiper: 5,
    glass: true,
    flash: 1,
  }
}
export const clockNames=['Classic · 26m 40s','Device time','Fast · 6 minutes','Fixed time']
export function deviceHour(now=new Date()){
  return now.getHours()+(now.getMinutes()*60+now.getSeconds()+now.getMilliseconds()/1000)/3600
}
export function advanceHour(hour:number,dt:number,clock:number){
  if(clock===1)return deviceHour()
  return (hour+dt*(clock===2?1/15:clock===3?0:.015))%24
}
export const weather = preset(12)
const key = 'neon.weather.1'
try {
  const saved = JSON.parse(localStorage.getItem(key) || 'null')
  if (saved && Number.isInteger(saved.id) && saved.id >= 0 && saved.id < skies.length)
    for (const k of Object.keys(weather) as (keyof typeof weather)[]) {
      const v = saved[k]
      if (
        (!['id', 'physics', 'wiper', 'flash', 'clock'].includes(k) || Number.isInteger(v)) &&
        typeof v === typeof weather[k] &&
        (typeof v === 'boolean' ||
          (Number.isFinite(v) &&
            v >= 0 &&
            v <= ({ id: 12, clock: 3, hour: 24, physics: 2, speed: 3, wiper: 5, flash: 2 }[k as string] ?? 1)))
      )
        Object.assign(weather, { [k]: v })
    }
} catch {}
export const air = {
  ...weather,
  time: 0,
  nextStrike: 11,
  thunderAt: -1,
  standing: 0.3,
  coat: 0.92,
  cover: false,
  interior: false,
  speedMS: 0,
  seed: 1743,
  locked: false,
  map: 0,
}
export const compatible = (map: number) => ![6, 9, 10, 11, 12].includes(map)
export function selectWeather(v: typeof weather, save = true) {
  Object.assign(weather, v)
  air.time = 0
  air.seed = 1743
  air.nextStrike = 11
  air.thunderAt = -1
  if (v.id === 11 || v.wet === 1) {
    air.wet = v.wet
    air.standing = v.wet * 0.81
  }
  if (save)
    try {
      localStorage.setItem(key, JSON.stringify(weather))
    } catch {}
}
export function randomWeather() {
  air.seed = (Math.imul(1664525, air.seed) + 1013904223) >>> 0
  return air.seed / 4294967296
}
const levels = [1, 0.96, 0.9, 0.83, 0.78]
const sequence = [2, 3, 4, 5, 6, 7, 8, 6, 11, 1, 0]
export function advanceWeather(dt: number, map: number, cover: boolean, locked: boolean) {
  air.time += dt * weather.speed
  air.cover = cover
  air.map = map
  air.locked = locked
  const target = hunt.active ? fronts[8] : weather.id === 12 ? fronts[sequence[Math.floor(air.time / 32) % sequence.length]] : null
  const rate = 1 - Math.exp(-dt * weather.speed * (target ? 0.22 : 1.6))
  air.rain += ((target?.[0] ?? weather.rain) - air.rain) * rate
  air.cloud += ((target?.[1] ?? weather.cloud) - air.cloud) * rate
  air.wind += ((target?.[2] ?? weather.wind) - air.wind) * rate
  air.fog += ((target?.[3] ?? weather.fog) - air.fog) * rate
  air.thunder += ((target?.[4] ?? weather.thunder) - air.thunder) * rate
  const amount = !compatible(map) ? 0 : air.rain * (map === 1 ? 0.19 : map === 5 ? 0.68 : 1)
  const wet = Math.min(
    1,
    Math.max(amount * 1.55, target ? 0 : weather.wet * Math.exp(-air.time * (weather.rain ? 0 : 0.02))),
  )
  air.wet += (wet - air.wet) * (1 - Math.exp(-dt * (wet > air.wet ? 0.28 : 0.025)))
  air.standing +=
    (Math.max(0, (air.wet - 0.42) / 0.58) - air.standing) *
    (1 - Math.exp(-dt * (amount > 0.45 ? 0.14 : 0.046)))
  air.coat +=
    ((cover ? 0 : Math.min(1, amount * 2)) - air.coat) * (1 - Math.exp(-dt * (cover ? 0.012 : 0.21)))
  return cover ? 0 : amount
}
export function pool(x: number, z: number) {
  return (
    air.standing *
    Math.max(
      0,
      Math.min(1, 0.42 + 0.38 * Math.sin(x * 0.72 + z * 0.14) + 0.32 * Math.sin(z * 0.71 - x * 0.26)),
    )
  )
}
export function contactGrip(speed: number, x: number, z: number, yaw: number) {
  if (!weather.physics || air.locked || !compatible(air.map)) return 1
  const a = Math.sin(yaw),
    b = Math.cos(yaw)
  let depth = 0
  for (let i = -1; i <= 1; i += 2)
    for (let j = -1; j <= 1; j += 2) depth += pool(x + i * b + j * 1.54 * a, z - i * a + j * 1.54 * b) * 0.25
  const m = Math.min(4, air.wet * (air.cover ? 1 : 3.3) + depth)
  const g = levels,
    n = Math.min(3, Math.floor(m)),
    grip = g[n] + (g[n + 1] - g[n]) * (m - n)
  return weather.physics === 1
    ? 1 - (1 - grip) * 0.65
    : grip - 0.1 * depth * Math.min(1, Math.max(0, (speed - 29) / 30))
}
