import { realms, themeFor } from './realms.ts'
// The account shares one save with the garage. A purchase and its debit
// are persisted in the same write, including on the offline WebView.
import { garage, earn } from './garage.ts'
import * as T from 'three'
export const worlds = [
  {
    name: 'Neon City',
    cost: 0,
    tag: 'Harbour • Night streets',
    ink: '#9ce8d1',
    note: 'Learn the gates, then bring down two towers. Win both runs to fund your next trip.',
  },
  {
    name: 'Ember Basin',
    cost: 450,
    tag: 'River • Rail • Rockfalls',
    ink: '#ffac62',
    note: 'One drive through Sandstorm, Canyon Valley and Rockfall Pass. Follow the mint arrows or take your own route.',
  },
  {
    name: 'Aurora Pass',
    cost: 850,
    tag: 'Snow • Ice circuit',
    ink: '#91cfff',
    note: 'Find grip on the switchbacks. Cut across the frozen lake or follow the winter road through the forest.',
  },
  ...realms,
]
export const jobs = [
  {
    name: 'First light',
    goal: 'Hold gas and cross all five arches. Boost down the straight.',
    pay: 300,
    limit: 48,
    gold: 18,
    count: 5,
    heat: 0,
  },
  {
    name: 'Power cut',
    goal: 'Hit Pulse near an arch. Bring down two buildings and clear all gates.',
    pay: 400,
    limit: 68,
    gold: 26,
    count: 6,
    heat: 0,
  },
  {
    name: 'Redline',
    goal: 'Follow the canyon loop. Centre hits give a nitro refill.',
    pay: 500,
    limit: 110,
    gold: 49,
    count: 10,
    heat: 0,
  },
  {
    name: 'Chain reactor',
    goal: 'Pulse or ram six power cells and clear the arches under pursuit.',
    pay: 600,
    limit: 112,
    gold: 54,
    count: 9,
    heat: 55,
  },
  {
    name: 'Polar drift',
    goal: 'Clear the ice loop. Brake early and take the tight turns wide.',
    pay: 700,
    limit: 128,
    gold: 58,
    count: 11,
    heat: 0,
  },
  {
    name: 'Last signal',
    goal: 'Break eight cells, clear twelve arches and survive a five-star pursuit.',
    pay: 1200,
    limit: 145,
    gold: 68,
    count: 12,
    heat: 365,
  },
  ...realms.flatMap((m, i) =>
    m.titles.map((name, rev) => ({
      name,
      goal: rev
        ? 'Reverse loop · Break ' + m.cells + ' cells and beat the pursuit.'
        : m.gates +
          ' gates · ' +
          [
            'Cut through the centre to chain nitro.',
            'Brake before the bends, then power out.',
            'Keep a clean line for bonus credits.',
          ][i % 3],
      pay: 500 + 100 * (i % 3) + rev * 350,
      limit: 135 + 10 * (i % 3) + rev * 12,
      gold: 60 + (i % 3) * 7 + rev * 5,
      count: m.gates + rev,
      heat: rev ? m.heat : 0,
    })),
  ),
]
export const advanced = [
  ['Pulse coil', 'Wider shockwave and faster recharge'],
  ['Air jets', 'Faster climb and descent'],
  ['Capacitor', 'Faster nitro recovery'],
  ['Tyres', 'More grip on wet roads and ice'],
  ['Field kit', 'Extra hull repaired at supply drops'],
  ['Tuner', 'Shorter special ability cooldown'],
]
export const expedition = {
  map: 0,
  stage: -1,
  index: 0,
  time: 0,
  perfect: 0,
  chain: 0,
  broken: 0,
  started: false,
  busted: false,
  dash: 0,
  message: '',
  show: 0,
  route: [] as T.Vector3[],
  origin: new T.Vector3(),
  previous: new T.Vector3(),
  hard: false,
}
export const owned = (map: number) => worlds[map]?.cost === 0 || garage.worlds.includes(map)
export const openStage = (id: number) =>
  !!jobs[id] &&
  (id === 0 || (id >= 6 && id % 2 === 0) || garage.times[id - 1] > 0) &&
  owned(Math.floor(id / 2))
// Aftershock champions retain Comet and Elite. New tours have their own finish.
export const champion = () => garage.times.slice(0, 6).every((t) => t > 0)
export const legend = () => garage.times.length === jobs.length && garage.times.every((t) => t > 0)
export function buyWorld(id: number) {
  const w = worlds[id]
  if (!w || owned(id) || garage.credits < w.cost) return false
  garage.worlds.push(id)
  earn(-w.cost)
  return true
}
export function boostLevel(i: number) {
  return garage.mods[i]
}
export const modPrice = (i: number) => [120, 270, 510][garage.mods[i]]
export function buyMod(i: number) {
  const cost = modPrice(i)
  if (!cost || garage.credits < cost) return false
  garage.mods[i]++
  earn(-cost)
  return true
}
export const spawnFor = (map: number) => (map ? { x: 0, z: 410 } : { x: 2.55, z: 1360 })
const outlines = [
  [
    [0, 410],
    [0, 180],
    [12, 6],
    [168, -107],
    [165, -340],
    [0, -452],
    [-237, -394],
    [-422, -205],
    [-348, -26],
    [-457, 205],
    [-251, 422],
    [-43, 486],
  ],
  [
    [0, 410],
    [0, 215],
    [-94, 56],
    [-134, -103],
    [-24, -291],
    [219, -368],
    [424, -215],
    [327, -47],
    [432, 202],
    [310, 423],
    [90, 495],
  ],
  ...realms.map((m) => [[0, 410], ...m.bends]),
]
// The end of each circuit lines up with the launch straight.
const loops = outlines.map((line, i) => {
  const pts = line.map(([x, z]) => new T.Vector3(x, 0, z))
  pts.push(new T.Vector3(0, 0, 465))
  if (!i) pts.splice(pts.length - 2, 1)
  const curve = new T.CatmullRomCurve3(pts, true)
  curve.arcLengthDivisions = 1800
  return curve.getSpacedPoints(360)
})
export const routeFor = (id: number) => loops[id - 1]
export const linkFor = (id: number) =>
  (themeFor(id)?.cut ?? (id === 1 ? [87, 242] : [76, 236])).map((k) => routeFor(id)[k])
export function beginWorld(map: number, stage = -1, hard = false) {
  const e = expedition
  Object.assign(e, {
    map,
    stage,
    index: 0,
    time: 0,
    perfect: 0,
    chain: 0,
    broken: 0,
    started: false,
    busted: false,
    dash: 0,
    message: '',
    show: 0,
    hard,
  })
  e.route = []
  const start = spawnFor(map)
  e.previous.set(start.x, 0, start.z)
  e.origin.copy(e.previous)
  if (stage < 0) return
  const count = jobs[stage].count
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    if (!map) e.route.push(new T.Vector3(2.55, 0, 1360 - (i + 1) * 188))
    else e.route.push(routeFor(map)[Math.round(360 * (stage % 2 ? 1 - t : t))].clone())
  }
}
export const maxTime = () => jobs[expedition.stage].limit * (expedition.hard ? 0.68 : 1)
export const required = (stage: number) =>
  stage === 1
    ? 2
    : stage === 3
      ? 6
      : stage === 5
        ? 8
        : stage % 2 === 1
          ? (themeFor(Math.floor(stage / 2))?.cells ?? 0)
          : 0
export function bankStage() {
  const e = expedition,
    id = e.stage,
    job = jobs[id]
  if (
    !job ||
    e.index < job.count ||
    !openStage(id) ||
    e.broken < required(id) ||
    e.busted ||
    e.time > maxTime()
  )
    return
  const old = garage.times[id],
    last = !champion(),
    final = !legend()
  const time = Math.max(0.01, Math.round(e.time * 100) / 100)
  const best = !old || time < old
  if (best) garage.times[id] = time
  const crown = champion() && last,
    master = final && legend()
  const credits =
    (old ? Math.round(job.pay * 0.36) : job.pay) +
    e.perfect * 20 +
    (e.hard ? 250 : 0) +
    (master ? 3000 : 0)
  garage.bonus = Math.max(garage.bonus, Math.min(300, Math.round(credits / 2)))
  earn(credits)
  e.stage = -1
  return { time, best, crown, master, credits }
}
