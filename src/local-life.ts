export const venues = [
  {
    name: 'Kasumi Grand Hotel',
    sign: '霞   /   GRAND',
    action: 'Ride glass lift',
    opens: 0,
    closes: 24,
    accent: 0xf3c37a,
  },
  {
    name: 'Akari Ramen',
    sign: '灯   /   らーめん',
    action: 'Refill boost',
    opens: 16,
    closes: 3,
    accent: 0xff804c,
  },
  {
    name: 'Bay Club',
    sign: 'MARINA   /   09',
    action: 'Stay until sunset',
    opens: 9,
    closes: 23,
    accent: 0x85ece4,
  },
  {
    name: 'SkyRail Central',
    sign: '中央駅   /   SKYRAIL',
    action: 'Ride to Kasumi',
    opens: 5,
    closes: 24,
    accent: 0x68dbff,
  },
  {
    name: 'Pier 6 Workshop',
    sign: 'PIER 06   /   SERVICE',
    action: 'Repair car',
    opens: 0,
    closes: 24,
    accent: 0xffb03c,
  },
  {
    name: 'Mountain Lodge',
    sign: '杉   /   LODGE',
    action: 'Stay until dawn',
    opens: 0,
    closes: 24,
    accent: 0xffcb80,
  },
  {
    name: 'Skyport Lounge',
    sign: 'SKYPORT   /   03',
    action: 'Charge and repair',
    opens: 0,
    closes: 24,
    accent: 0x92e1ff,
  },
  {
    name: 'Hana Bakery',
    sign: '花   /   パン工房',
    action: 'Refill boost',
    opens: 6,
    closes: 20,
    accent: 0xffbf9a,
  },
]
export function trading(i: number, h: number) {
  const { opens, closes } = venues[i]
  return opens < closes ? h >= opens && h < closes : h >= opens || h < closes
}
export function visitCount(mask: number) {
  return venues.reduce((n, _, i) => n + ((mask >> i) & 1), 0)
}
export type Solid = { x: number; z: number; w: number; d: number }
export function walkable(x: number, z: number, doors: number, solids: Solid[]) {
  if (Math.abs(x) > 5.62 || z < -5.52 || z > 5.67) return false
  if (Math.abs(z - 2.7) < 0.39 && Math.abs(x) + 0.25 > 1.26 * doors) return false
  for (const b of solids)
    if (Math.abs(x - b.x) < b.w / 2 + 0.25 && Math.abs(z - b.z) < b.d / 2 + 0.25) return false
  return true
}
export function streetActivity(i: number, h: number, rain: number) {
  const dawn = h >= 5 && h < 9
  const meal = (h >= 11.5 && h < 14) || (h >= 18 && h < 21)
  if (rain > 0.62 && i % 3 !== 1) return 'shelter'
  if (dawn && i % 3 === 0 && rain < 0.38) return 'jog'
  if (meal && i % 3 === 1) return 'eat'
  if (h >= 8 && h < 22 && i % 5 === 0) return 'shop'
  return 'walk'
}
// A commuter stops at the end of each leg before reversing. The animation clock
// remains continuous when the weather changes.
export function commute(seconds: number) {
  const leg = seconds % 264
  return Math.min(116, leg, Math.max(0, 248 - leg))
}
