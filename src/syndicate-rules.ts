export const drivers = [
  { name: 'Mika', cost: 0, job: 'Night courier', time: 60, pay: 550, skill: 'Jams the closest rival' },
  {
    name: 'Ren',
    cost: 2100,
    job: 'Port delivery',
    time: 90,
    pay: 1100,
    skill: 'Restores 8 hull at gates',
  },
  {
    name: 'Sora',
    cost: 3600,
    job: 'Express escort',
    time: 120,
    pay: 1750,
    skill: 'Refills nitro at gates',
  },
]
export const businesses = [
  { name: 'Tuning shop', cost: 1400, rate: 65 },
  { name: 'Freight yard', cost: 2700, rate: 145 },
  { name: 'Nightclub', cost: 4800, rate: 280 },
]
export const buildCost = [1000, 2500, 4500]
export function company() {
  return { staff: 0, jobs: [0, 0, 0], shops: 0, base: -1, level: 0, wins: 0, seconds: 0 }
}
export type Company = ReturnType<typeof company>
export function readCompany(raw?: Partial<Company>) {
  const s = company()
  if (!raw) return s
  for (const k of ['staff', 'shops', 'level', 'wins', 'base'] as const) {
    const value = raw[k]
    if (
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= { staff: 7, shops: 7, level: 3, wins: 15, base: 5 }[k]
    )
      s[k] = value
  }
  if (!s.level || s.base < 0) {
    s.level = 0
    s.base = -1
  }
  if (typeof raw.seconds === 'number' && raw.seconds >= 0 && raw.seconds < 30) s.seconds = raw.seconds
  drivers.forEach((d, i) => {
    const t = raw.jobs?.[i]
    if (s.staff & (1 << i) && typeof t === 'number' && t > 0 && t <= d.time) s.jobs[i] = t
  })
  s.shops &= (1 << s.level) - 1
  return s
}
export const available = (s: Company) =>
  drivers.flatMap((_, i) => (s.staff & (1 << i) && !s.jobs[i] ? [i] : []))
export const revenue = (s: Company) =>
  businesses.reduce((n, b, i) => n + (s.shops & (1 << i) ? b.rate : 0), 0)
export function buyAsset(
  s: Company,
  type: 'staff' | 'shops' | 'base',
  id: number,
  credits: number,
  secured: number,
) {
  if (!Number.isInteger(id) || id < 0 || !Number.isSafeInteger(credits)) return -1
  if (type === 'base') {
    if (id >= 6 || !(secured & (1 << id))) return -1
    const move = s.level > 0 && s.base !== id
    const price = move ? 0 : buildCost[s.level]
    if (price === undefined || price > credits) return -1
    s.base = id
    if (!move) s.level++
    return price
  }
  const item = (type === 'staff' ? drivers : businesses)[id]
  if (!item || s[type] & (1 << id) || credits < item.cost || (type === 'shops' && s.level <= id))
    return -1
  s[type] |= 1 << id
  return item.cost
}
export function dispatch(s: Company, id: number) {
  if (!available(s).includes(id)) return false
  s.jobs[id] = drivers[id].time
  return true
}
export function advanceCompany(s: Company, dt: number) {
  if (!Number.isFinite(dt) || dt <= 0) return 0
  let earned = 0
  if (s.shops) {
    s.seconds += dt
    earned = Math.floor(s.seconds / 30) * revenue(s)
    s.seconds %= 30
  }
  for (let i = 0; i < drivers.length; i++) {
    if (!s.jobs[i]) continue
    s.jobs[i] = Math.max(0, s.jobs[i] - dt)
    if (!s.jobs[i]) earned += drivers[i].pay
  }
  return earned
}
export const canFight = (s: Company, i: number) =>
  i >= 0 && i < 4 && Number.isInteger(i) && (!i || !!(s.wins & (1 << (i - 1)))) && available(s).length > 0
export const warPay = (s: Company, i: number) => 2800 + 1100 * i + (s.wins & (1 << i) ? 0 : 2500)
