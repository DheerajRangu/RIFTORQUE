// Map and prize IDs are persistent. Each crew opens on a free destination.
export const crews = [
  {
    name: 'Glass Tigers',
    maps: [0, 1, 2, 3],
    drivers: ['Jun', 'Axle', 'Nori', 'Rei'],
    den: 'Lantern Works',
    skill: 'Launch',
    color: '#ff9869',
  },
  {
    name: 'Ash Union',
    maps: [6, 4, 5, 7],
    drivers: ['Flux', 'Koi', 'Briar', 'Cinder'],
    den: 'Kiln Nine',
    skill: 'Corner grip',
    color: '#aae97b',
  },
  {
    name: 'Zero Orbit',
    maps: [9, 8, 10, 11],
    drivers: ['Lynx', 'Fuse', 'Vega', 'Kepler'],
    den: 'Dock Zero',
    skill: 'Sector boosts',
    color: '#79e7ff',
  },
  {
    name: 'Night Shift',
    maps: [12, 13, 14],
    drivers: ['Tide', 'Roxy', 'Vesper'],
    den: 'The Last Lift',
    skill: 'Late surge',
    color: '#ef97ff',
  },
]
export const prizeBase = 12
export const crewIndex = (map: number) => crews.findIndex((c) => c.maps.includes(map))
export function contract(map: number) {
  const group = crewIndex(map),
    team = crews[group],
    rank = team.maps.indexOf(map)
  const boss = rank === team.maps.length - 1
  const fee = boss ? 800 : 250 + 100 * group
  return {
    group,
    team,
    rank,
    boss,
    fee,
    driver: team.drivers[rank],
    prize: prizeBase + group,
    previous: team.maps[rank - 1],
    base: boss ? 3000 : 1400 + group * 150,
  }
}
export function cleared(times: number[], map: number) {
  return times[map] > 0
}
export function accessible(times: number[], map: number) {
  if (crewIndex(map) < 0) return false
  const { team, rank } = contract(map)
  return team.maps.slice(0, rank).every((m) => cleared(times, m))
}
export function award(map: number, first: boolean, stake: boolean, perfect: number) {
  const { base, fee } = contract(map)
  return (first ? base : Math.floor(base / 4)) + (stake ? fee * 3 : 0) + perfect * 25
}
// Base pace is independent of player speed. Each crew has a different
// acceleration profile and brakes in anticipation of the next bend.
export function pace(
  group: number,
  rank: number,
  boss: boolean,
  t: number,
  bend: number,
  stake: boolean,
) {
  const boost = [t < 0.27 ? 1.18 : 1, 1, (t * 4) % 1 > 0.72 ? 1.25 : 1, t > 0.68 ? 1.36 : 1][group]
  const top = (boss ? 47 : 39) + group * 2 + rank * 1.5
  return top * boost * (stake ? 1.12 : 1) * Math.max(0.48, 1 - bend * (group === 1 ? 0.32 : 0.55))
}
