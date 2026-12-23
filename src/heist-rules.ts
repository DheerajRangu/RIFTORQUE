export const contracts = [
  { map: 0, car: 4, name: 'Ghost Freight', den: 'Pier 09', pay: 1200, limit: 62, lanes: [-4, 4, -4] },
  { map: 3, car: 10, name: 'Borrowed Time', den: 'Koi Station', pay: 1700, limit: 85, lanes: [4, -4, 4] },
  { map: 6, car: 7, name: 'Ash Runner', den: 'Kiln 12', pay: 2200, limit: 80, lanes: [-4, 4, 4] },
]
export const depth = -46
export const scanners = [135, 0, -135]
export function heistPay(id: number, first: boolean, damage: number, scans: number) {
  return (
    Math.floor(contracts[id].pay * (first ? 1 : 0.35)) +
    scans * 150 +
    Math.max(0, 100 - Math.ceil(damage)) * 4
  )
}
export function scan(fromX: number, fromZ: number, x: number, z: number, line: number, target: number) {
  if (fromZ <= line || z > line) return
  const across = fromX + ((x - fromX) * (fromZ - line)) / (fromZ - z)
  return Math.abs(across - target) <= 3.2
}
