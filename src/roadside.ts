import * as T from 'three'
import type { Put, Mat } from './scenery'
import { nearLane, inGorge } from './basin-map.ts'

// Small roadside assemblies share the existing streamed instance batches.
// Sample the path by arc length so bends and shorter circuits retain scale.
export function roadside(id: number, path: T.Vector3[], put: Put, mat: Mat, shortcut: T.Vector3[]) {
  const bypass = new T.Line3(shortcut[0], shortcut[1])
  const origin = new T.Vector3(),
    nearest = new T.Vector3()
  const tint = [
    '',
    '#95452c',
    '#d2e0ed',
    '#712b19',
    '#897e6b',
    '#70442a',
    '#363237',
    '#644883',
    '#54545a',
    '#91949a',
    '#ac633f',
    '#b7bec9',
    '#427c86',
    '#f4b4b3',
    '#485065',
  ][id]
  mat('siding', tint)
  mat('pipe', '#656166', new T.CylinderGeometry(0.5, 0.5, 1, 10))
  const step = [0, 22, 14, 22, 17, 16, 24, 21, 24, 30, 24, 25, 17, 19, 18][id]
  let next = 8,
    travel = 0,
    serial = 0
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j],
      len = a.distanceTo(b)
    const bearing = Math.atan2(b.x - a.x, b.z - a.z)
    const cs = Math.cos(bearing),
      sn = Math.sin(bearing)
    for (; next < travel + len; next += step, serial++) {
      const p = a.clone().lerp(b, (next - travel) / len)
      for (const sign of [-1, 1]) {
        // Break up repeated silhouettes and leave room at access points.
        if ((serial * 19 + id * 3 + (sign > 0 ? 5 : 0)) % 11 < (id === 1 || id === 2 ? 3 : 6)) continue
        const lane = 15.3 + Math.sin(serial * 31) * 0.38
        const x = p.x + sign * lane * cs,
          z = p.z - sign * lane * sn
        if (id === 1 && (nearLane(x, z, 17) || inGorge(x, z))) continue
        origin.set(x, 0, z)
        if (bypass.closestPointToPoint(origin, true, nearest).distanceToSquared(origin) < 14 * 14)
          continue
        // Leave clearance on the inside of tight switchbacks.
        if (path.some((point) => point.distanceToSquared(origin) < 14.5 ** 2)) continue
        const draw = (
          key: string,
          r: number,
          y: number,
          f: number,
          w: number,
          h: number,
          d: number,
          tilt = 0,
        ) =>
          put(
            key,
            x + sign * r * cs + sn * f,
            y,
            z - sign * r * sn + cs * f,
            w,
            h,
            d,
            bearing,
            tilt * sign,
          )
        const panel = (r: number, y: number, f: number, w: number, h: number, d: number, tilt = 0) =>
          draw('siding', r, y, f, w, h, d, tilt)
        const glow = (r: number, y: number, f: number, w: number, h: number, d: number) =>
          draw('hot', r, y, f, w, h, d)
        const bar = (r: number, y: number, f: number, w: number, h: number, d: number, tilt = 0) =>
          draw('alloy', r, y, f, w, h, d, tilt)
        const pipe = (r: number, h: number, f: number, w: number) => draw('pipe', r, h * 0.5, f, w, h, w)
        const variant = (serial + (sign > 0 ? 3 : 0)) % 5
        switch (id) {
          case 1: // Timber mileposts and double steel guardrails
            for (const f of [-4, 0, 4]) {
              panel(0, 0.49, f, 0.2, 1.02, 0.21)
              glow(-0.13, 0.83, f, 0.055, 0.12, 0.16)
            }
            for (const y of [0.42, 0.74]) bar(-0.13, y, 0, 0.09, 0.135, 9.7)
            break
          case 2: // Ploughed snowbanks and striped snow-depth markers
            for (let n = 0; n < 6; n++)
              draw('bright', 0.28, 0.03, n * 1.7 - 4, 1.17, 0.43 + 0.22 * Math.sin(serial + n), 1.4)
            pipe(-0.31, 2, 0, 0.081)
            for (let n = 0; n < 4; n++) panel(-0.31, 1.19 + n * 0.21, 0, 0.105, 0.111, 0.105)
            break
          case 3: // Capped lanterns, cedar fencing
            panel(0, 0.84, 0, 0.21, 1.68, 0.21)
            bar(0, 1.34, 0, 0.68, 0.11, 0.68)
            glow(0, 1.66, 0, 0.46, 0.54, 0.46)
            for (let n = 0; n < 3; n++)
              panel(0, 1.99 + n * 0.09, 0, 0.85 - n * 0.25, 0.11, 0.85 - n * 0.25)
            for (const f of [-3, 3]) panel(0, 0.42, f, 0.15, 0.84, 0.15)
            panel(0, 0.63, 0, 0.1, 0.17, 6.2)
            break
          case 4: // Ruined stone arcades
            for (const f of [-1.48, 1.48]) {
              panel(0, 0.32, f, 1.35, 0.64, 1.32)
              for (let n = 0; n < (variant === 1 ? 2 : 5); n++)
                panel(0, 0.98 + n * 0.7, f, 0.87, 0.668, 0.87, 0.03 * Math.cos(n))
              if (variant !== 1) panel(0, 4.16, f, 1.26, 0.26, 1.27)
            }
            if (variant !== 1) panel(0, 4.54, 0, 1.24, 0.52, 4.63)
            break
          case 5: // Split rail fences and short trail signs
            for (const f of [-4, 0, 4]) panel(0, 0.64, f, 0.18, 1.28, 0.21)
            for (const y of [0.54, 1]) panel(-0.09, y, 0, 0.14, 0.12, 8.5)
            if (variant === 0) {
              panel(0, 1.36, 0, 0.2, 2.72, 0.21)
              panel(0, 2.39, 0, 1.6, 0.52, 0.15)
              glow(-0.4, 2.4, 0.085, 0.39, 0.065, 0.021)
            }
            break
          case 6: // Finned geothermal vents
            pipe(0, 1.94, 0, 1.34)
            for (let n = 0; n < 6; n++) {
              panel(0, 0.51 + n * 0.27, 0, 1.72, 0.17, 1.72)
              glow(-0.69, 0.63 + n * 0.27, 0, 0.1, 0.07, 1.25)
            }
            break
          case 7: // Paired mineral spires in steel collars
            for (const k of [-1, 1]) {
              const h = 2 + variant * 0.84 + (k + 1) * 0.73
              draw('bright', 0.89, h * 0.45, k * 0.79, 0.7, h * 0.61, 0.67, k * 0.19)
              bar(0.86, 0.21, k * 0.79, 1.36, 0.42, 1.35)
              glow(0.86, 0.45, k * 0.79, 1.28, 0.053, 1.27)
            }
            break
          case 8: // Transformer banks
            panel(0, 1, 0, 1.34, 2, 3.2)
            for (let n = -4; n <= 4; n++) bar(-0.68, 1, n * 0.31, 0.21, 1.7, 0.09)
            for (const f of [-1, 0, 1]) {
              pipe(0, 2.96, f, 0.18)
              glow(0, 2.81, f, 0.29, 0.09, 0.29)
            }
            break
          case 9: // Lunar instrument tripods with radar heads
            for (const k of [-1, 1]) bar(k * 0.43, 1.19, 0, 0.12, 2.57, 0.12, k * 0.34)
            pipe(0, 3.58, 0, 0.13)
            panel(0, 3.51, 0, 1.1, 0.64, 0.78)
            for (const f of [-1, 1]) draw('solar', 0, 2.82, f, 1.26, 0.099, 1.88, -0.25)
            glow(-0.56, 3.6, 0, 0.05, 0.15, 0.42)
            break
          case 10: // Pressurised supply tanks and pipe manifolds
            for (const f of [-0.91, 0.91]) {
              pipe(0.54, 3.94, f, 1.54)
              for (const y of [0.32, 2.87, 3.84]) panel(0.54, y, f, 1.59, 0.21, 1.57)
              bar(-0.3, 1.91, f, 0.12, 3.82, 0.14)
            }
            bar(-0.3, 3.65, 0, 0.18, 0.23, 2.03)
            glow(-0.36, 2.47, 0, 0.13, 0.29, 1.35)
            break
          case 11: // Swept docking arms
            bar(0.6, 2.5, 0, 0.72, 5.24, 0.85, 0.25)
            panel(0.1, 5.67, 0, 0.59, 2.14, 0.71, 0.8)
            glow(-0.78, 6.37, 0, 0.46, 0.2, 0.61)
            for (let n = 0; n < 4; n++) glow(-0.28 + n * 0.11, 0.61 + n * 0.41, 0, 0.21, 0.076, 0.9)
            break
          case 12: // Branching coral fans
            for (let n = -2; n <= 2; n++) {
              const h = 2.44 - 0.33 * Math.abs(n)
              panel(n * 0.48, h * 0.5, n * 0.29, 0.21, h + 0.16, 0.23, -n * 0.25)
              glow(
                n * 0.48 + Math.sin(n * 0.25) * (h + 0.16) * 0.5,
                h * 0.5 + Math.cos(n * 0.25) * (h + 0.16) * 0.5,
                n * 0.29,
                0.29,
                0.32,
                0.32,
              )
            }
            break
          case 13: // Wafer barricades
            for (let n = -2; n <= 2; n++) {
              panel(0, 0.58, n * 1.31, 0.59, 1.16, 1.22)
              bar(-0.31, 0.6, n * 1.31, 0.06, 0.17, 1.23)
              glow(0, 1.22, n * 1.31, 0.61, 0.13, 1.25)
            }
            break
          case 14: // Canopied express stops
            for (const f of [-3.18, 3.18]) bar(0.82, 1.83, f, 0.18, 3.66, 0.21)
            panel(0.8, 1.96, 0, 0.14, 2.71, 6.43)
            panel(0, 3.71, 0, 2.61, 0.21, 7.2, -0.09)
            glow(-1.18, 3.49, 0, 0.13, 0.12, 6.93)
            bar(0.19, 0.56, 0, 0.71, 0.16, 5.6)
            for (const f of [-2, 2]) bar(0.19, 0.23, f, 0.5, 0.46, 0.19)
            for (let n = 0; n < 3; n++) glow(0.69, 1.55 + n * 0.35, -1.6, 0.044, 0.081, 2.1 - n * 0.41)
        }
      }
    }
    travel += len
  }
}
