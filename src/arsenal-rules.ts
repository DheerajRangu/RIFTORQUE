export const gear = [
  { name: 'Reactive plates', cost: [900, 1600, 2400], text: 'Absorb one extra boss hit per rank.' },
  { name: 'Rail cannon', cost: [2300], text: 'Strip two armour layers. Reload in 1.4 s.' },
  { name: 'Arc mine', cost: [1700], text: 'Extend the EMP radius from 6 to 10 m.' },
  { name: 'Phase shield', cost: [2800], text: 'Extend shield duration from 3 to 5 s.' },
]
export const legends = [
  { kit: 'Tiger Fang', level: 0, trait: 'Rivals sprint off the line.' },
  { kit: 'Cinder', level: 1, trait: 'Trucks carry a third armour layer.' },
  { kit: 'Eclipse', level: 1, trait: 'Helicopter fires every 2 seconds.' },
  { kit: 'After Dark', level: 2, trait: 'Rivals boost over the last 300 m.' },
]
export function stock() {
  return { ranks: [0, 0, 0, 0], times: [0, 0, 0, 0], style: -1, rail: false }
}
export type Stock = ReturnType<typeof stock>
export function restoreStock(data?: Partial<Stock>) {
  const s = stock()
  gear.forEach((g, i) => {
    const rank = data?.ranks?.[i]
    if (typeof rank === 'number' && Number.isInteger(rank) && rank > 0 && rank <= g.cost.length)
      s.ranks[i] = rank
  })
  for (let i = 0; i < legends.length; i++) {
    const t = data?.times?.[i]
    if (typeof t !== 'number' || !Number.isFinite(t) || t <= 0) break
    s.times[i] = t
  }
  s.rail = !!s.ranks[1] && data?.rail === true
  const style = data?.style
  if (typeof style === 'number' && Number.isInteger(style) && s.times[style]) s.style = style
  return s
}
export function purchase(s: Stock, i: number, credits: number) {
  const cost = gear[i]?.cost[s.ranks[i]]
  if (!cost || credits < cost || !Number.isSafeInteger(credits)) return 0
  if (i === 1) s.rail = true
  s.ranks[i]++
  return cost
}
export const unlocked = (s: Stock, i: number) => !!legends[i] && (i === 0 || s.times[i - 1] > 0)
export const legendPay = (i: number, first: boolean, clean: number) =>
  4200 + i * 1200 + (first ? 2500 : 0) + clean * 200
export function pace(i: number, elapsed: number, distance: number) {
  if (i === 0 && elapsed < 4) return 1.42
  if (i === 3 && distance > 1500) return 1.38
  return 1
}
