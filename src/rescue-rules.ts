export const rescues = [
  { map: 0, name: 'Tsunami', tip: 'Outrun the crest', ink: '#5de5ff', limit: 80 },
  { map: 3, name: 'Tornado', tip: 'Countersteer against the pull', ink: '#97eecd', limit: 90 },
  { map: 9, name: 'Moonquake', tip: 'Dodge the rising rocks', ink: '#d1beff', limit: 94 },
  { map: 6, name: 'Eruption', tip: 'Avoid the impact rings', ink: '#ff9868', limit: 95 },
]
export const pickup = (index: number) => index === 2 || index === 5
export const payout = (id: number, first: boolean) => 1800 + 400 * id + (first ? 1500 : 0)
export const waveFront = (time: number, x: number) => 1430 - 21 * time - 3 * Math.max(0, Math.abs(x) - 9)
export const phase = (time: number, index: number) => (time + index * 1.4) % 4
export function danger(id: number, t: number, d: number) {
  if (id === 1) return d < 5
  if (id === 2) return t >= 1.6 && t < 3.6 && d < 3.3
  return id === 3 && t >= 2 && t < 3.4 && d < 4.6
}
