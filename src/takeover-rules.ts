// Street centre followed by finish line on the northbound carriageway.
export const sites = [
  { district: 0, x: 0, z: 40, team: 0, rate: 45, length: 560 },
  { district: 1, x: -160, z: 880, team: 3, rate: 55, length: 640 },
  { district: 2, x: 640, z: 410, team: 2, rate: 65, length: 720 },
  { district: 3, x: -320, z: -300, team: 0, rate: 75, length: 800 },
  { district: 4, x: 640, z: -180, team: 1, rate: 85, length: 880 },
  { district: 7, x: -320, z: -750, team: 3, rate: 100, length: 960 },
]
export function ledger() {
  return { owned: 0, bank: 0, raid: -1, seconds: 0, round: 0, cursor: 0, defences: 0 }
}
export type Ledger = ReturnType<typeof ledger>
export const owns = (s: Ledger, i: number) => !!(s.owned & (1 << i))
export const countSites = (s: Ledger) => sites.filter((_, i) => owns(s, i)).length
export const income = (s: Ledger) =>
  sites.reduce((n, v, i) => n + (owns(s, i) && s.raid !== i ? v.rate : 0), 0)
export function restoreLedger(data?: Partial<Ledger>) {
  const s = ledger()
  if (!data) return s
  for (const key of ['owned', 'bank', 'round', 'cursor', 'defences', 'raid'] as const) {
    const n = data[key]
    if (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0) s[key] = n
  }
  s.owned &= (1 << sites.length) - 1
  s.round %= 6
  s.cursor %= sites.length
  s.bank = Math.min(25000, s.bank)
  if (!sites[s.raid] || !owns(s, s.raid)) s.raid = -1
  if (typeof data.seconds === 'number' && data.seconds >= 0 && data.seconds < 30) s.seconds = data.seconds
  return s
}
export function advance(s: Ledger, dt: number) {
  if (!s.owned || dt <= 0 || !Number.isFinite(dt)) return false
  s.seconds += dt
  if (s.seconds < 30) return false
  const ticks = Math.floor(s.seconds / 30)
  s.seconds %= 30
  for (let k = 0; k < ticks; k++) {
    s.bank = Math.min(25000, s.bank + income(s))
    if (s.raid === -1 && ++s.round === 6) {
      s.round = 0
      for (let j = 0; j < sites.length; j++) {
        const i = (s.cursor + j) % sites.length
        if (owns(s, i)) {
          s.raid = i
          s.cursor = (i + 1) % sites.length
          break
        }
      }
    }
  }
  return true
}
export function collect(s: Ledger) {
  const n = s.bank
  s.bank = 0
  return n
}
export function settle(s: Ledger, i: number, defend: boolean, won: boolean) {
  if (!sites[i] || defend !== (s.raid === i) || owns(s, i) !== defend) return 0
  if (defend) {
    s.raid = -1
    s.round = 0
    if (!won) {
      s.owned &= ~(1 << i)
      return 0
    }
    s.defences++
    return 1250 + sites[i].rate * 5
  }
  if (!won) return 0
  s.owned |= 1 << i
  return 1800 + 300 * i
}
export const paceFor = (i: number, defend: boolean) => 25 + i * 3 + (defend ? 7 : 0)
