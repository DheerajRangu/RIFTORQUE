// Race winnings are banked at the line. Only the getaway purse is at risk.
export const pursuitTiers = [3, 4, 5] as const
export const escapePrizes = [150, 250, 450] as const
export const escapeLimit = 60
export type PoliceResult = 'escaped' | 'busted' | ''
export function getaway() {
  let left = 0, purse = 0
  function clear() {
    left = purse = 0
  }
  return {
    clear,
    start(index: number) {
      purse = escapePrizes[index]
      left = escapeLimit
    },
    get seconds() { return Math.ceil(left) },
    get prize() { return purse },
    step(dt: number, result: PoliceResult, wanted: boolean, cancelled: boolean) {
      if (!purse) return
      left -= dt
      if (!cancelled && left >= 0 && !result && wanted) return
      const reward = !cancelled && left >= 0 && result === 'escaped' ? purse : 0
      clear()
      return reward
    },
  }
}
