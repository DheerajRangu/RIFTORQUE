import {halfSpan,halfRun} from './covered-road'
import { specialBlock, noSpan, inHills, inArcade } from './metro-map'
import { shore, nearest } from './geography'
// A deterministic footprint shared by the renderer and the collision world.
export const wheelLot = { x: -518, z: 1520 }
export const railZ = -38
export const terminus = (x: number, z: number) => Math.abs(x) === 38 && z === railZ
// The terrace sits above the shop roof and stops short of the station clock.
export const stationTerrace = { floor: 18.4, length: 30, depth: 3.6, height: 3.35, z: -18.4 }
export const grid = 160,
  edge = 1984
export const lane = (v: number) => v - Math.round(v / grid) * grid
// Each neighbourhood has its own skyline, shops and street furniture.
export const district = (x: number, z: number) =>
  x < -560 ? 'FOUNDRY' : x > 320 ? 'SHIOSAI' : z < -400 ? 'HIKARI' : z > 400 ? 'AKARI' : 'KASUMI'
export const lotId = (x: number, z: number) => x + ':' + z
// Wide service yards cut through industrial blocks. The market and waterfront
// have smaller public squares on alternate corners.
export function plaza(x: number, z: number, X: number, Z: number) {
  const zone = district(x, z),
    i = (X - x) / 42,
    j = (Z - z) / 42
  if (X === wheelLot.x && (Z === wheelLot.z || Z === wheelLot.z + 42)) return true
  const alternate = ((x + z) / grid) % 2 === 0
  if (zone === 'FOUNDRY') return alternate ? j === 0 : i === 0
  if (zone === 'AKARI' || zone === 'SHIOSAI') return j === 1 && i === (alternate ? 1 : -1)
  if (zone === 'HIKARI') return alternate && j === 0 && i !== 0
  return false
}
export function towers(x: number, z: number) {
  if (specialBlock(x, z)) return []
  let seed = (Math.imul(x + 501, 7919) ^ Math.imul(z + 12, 9907)) >>> 0
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return Array.from({ length: 9 }, (_, k) => {
    const i = (k % 3) - 1,
      j = Math.floor(k / 3) - 1
    const zone = district(x, z)
    const raw = Math.round(24 + rand() ** 1.6 * 104 + (k === 4 ? 66 : 0))
    const h =
      zone === 'FOUNDRY'
        ? 17 + Math.round(raw * 0.15)
        : zone === 'SHIOSAI'
          ? 24 + Math.round(raw * 0.35)
          : zone === 'HIKARI'
            ? Math.min(188, raw + 51)
            : zone === 'AKARI'
              ? 17 + Math.round(raw * (k === 4 ? 0.48 : k % 2 ? 0.27 : 0.18))
              : raw
    const w = 27 + rand() * 11,
      d = 27 + rand() * 11,
      type = Math.floor(rand() * 3)
    const tier = h > 90 ? 16 : 6
    if (terminus(x + i * 42, z + j * 42))
      return {
        x: x + i * 42,
        z: z + j * 42,
        w: 36,
        d: 36,
        h: x < 0 ? 122 : 90,
        tier: 16,
        type,
        accent: 0,
      }
    return { x: x + i * 42, z: z + j * 42, h, w, d, type, tier, accent: Math.floor(rand() * 8) }
  })
}
export const brokenSpans = new Set<string>()
export const railId = (x: number, z: number) => 'rail' + lotId(x, z)
export const tunnelId = (x: number, z: number) => 'tube' + lotId(x, z)
export function underCanopy(x:number,z:number){
  const column=Math.round(x/grid),center=(Math.floor(z/grid)+.5)*grid
  return column<4 && column%3===1 && Math.abs(lane(x))<=halfSpan &&
    Math.abs(z-center)<=halfRun && !specialBlock(column*grid,center) &&
    !brokenSpans.has(tunnelId(column*grid,center))
}
export function covered(x: number, z: number) {
  if (inArcade(x, z)) return (z > 853 && z < 908) || (x > -235 && Math.abs(z - 915) < 5) || (x < -245 && Math.abs(z - 845) < 5)
  if (inHills(x, z)) return z < -1140 && z > -1200
  if (x > shore || noSpan(Math.round(x / grid) * grid, z)) return false
  return (
    (Math.abs(lane(z + 38)) < 8 &&
      !brokenSpans.has(railId(Math.round(x / grid) * grid, Math.round((z + 38) / grid) * grid - 38))) ||
    underCanopy(x,z)
  )
}
export function onRoad(x: number, z: number) {
  if (x > shore) return nearest(x, z).dist < 8.6
  return Math.min(Math.abs(lane(x)), Math.abs(lane(z))) < 8.5 && !covered(x, z)
}
