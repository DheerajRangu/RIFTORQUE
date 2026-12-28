import type { Field } from './field'
import { Line3, Vector3 } from 'three'
import { railZ } from './mars-rail'

// Use the same stream, materials, light probes and elevation as the other
// buildings. Local +Z is the front of the structure, facing the route.
type Site = { x: number; z: number; r: number; h: number; waystation?: boolean }
export function waystations(
  f: Field,
  id: number,
  path: Vector3[],
  cut: Vector3[],
  solids: Site[],
  clusters: Vector3[],
) {
  if (id < 2) return
  const bypass = new Line3(cut[0], cut[1])
  const p = new Vector3(),
    q = new Vector3()
  const steel = 0x57616a,
    white = 0xcac8be,
    black = 0x262d36,
    amber = 0xffb05f,
    brick = 0x914029
  // Reserve the central loop, link road, colony interiors and their approaches.
  for (let j = 0; j < 9; j++) {
    const index = 9 + 39 * j
    for (const side of [-1, 1]) {
      for (const offset of [0, 2, -2, 3, -3, 4, -4, 6, -6, 10, -8, 11, 12, 14, 16]) {
        const i = index + offset + (side > 0 ? 5 : 0),
          a = path[i],
          b = path[i + 1]
        const angle = Math.atan2(b.x - a.x, b.z - a.z) - (side * Math.PI) / 2
        const distance = 29 + (j % 3) * 2
        const x = a.x - distance * Math.sin(angle),
          z = a.z - distance * Math.cos(angle)
        p.set(x, 0, z)
        if (
          (id === 10 && Math.abs(z - railZ) < 12) ||
          clusters.some((v) => v.distanceToSquared(p) < ([2, 3, 5].includes(id) ? 20 : 16) ** 2) ||
          path.some((v) => v.distanceToSquared(p) < 26 ** 2) ||
          bypass.closestPointToPoint(p, true, q).distanceToSquared(p) < 25 ** 2 ||
          solids.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 8.5) ** 2)
        )
          continue
        const add = f.local(x, z, angle)
        const scale = 1 + 0.11 * Math.sin(j * 17 + side)
        function solid(r: number, h: number) {
          solids.push({ x, z, r, h, waystation: true })
        }
        function beacon(h: number) {
          add(steel, 0, h - 1, 0, 0.145, 2, 0.145, 'pipe')
          add(0xff6146, 0, h, 0, 0.274, 0.41, 0.274, 'lamp')
        }
        function truss(y: number, w: number, h: number) {
          for (const k of [-1, 1]) {
            add(steel, (k * w) / 2, y + h / 2, 0, 0.44, h, 0.44)
            add(steel, 0, y + h / 2, 0, 0.24, Math.hypot(w, h), 0.22, 'box', 0, k * Math.atan2(w, h))
          }
          add(white, 0, y + h, 0, w + 0.8, 0.34, 1.1)
        }
        if (id === 2 || id === 5) {
          // Snow research huts and elevated forest fire lookouts.
          const snow = id === 2,
            base = (snow ? 3 : 15) * scale
          for (let l = 0; l < (snow ? 1 : 3); l++)
            truss((l * base) / (snow ? 1 : 3), 5, base / (snow ? 1 : 3))
          add(steel, 0, base, 0, 9, 0.53, 7)
          add(snow ? brick : 0x895434, 0, base + 1.97, 0, 7, 3.8, 5.6)
          for (const k of [-1, 1]) {
            add(0x253339, k * 3.53, base + 2.34, 0, 0.14, 1.64, 5.15, 'glass')
            add(steel, k * 4.29, base + 1, 0, 0.11, 0.13, 7)
            add(
              snow ? 0xe9f6ff : 0x30493b,
              k * 2.08,
              base + 4.57,
              0,
              4.61,
              0.41,
              7.12,
              'box',
              0,
              -k * 0.39,
            )
          }
          for (let n = -2; n <= 2; n++)
            add(
              n % 2 ? 0xffcf82 : 0x64849a,
              n * 1.31,
              base + 2.28,
              2.83,
              1.17,
              1.58,
              0.11,
              n % 2 ? 'lamp' : 'glass',
            )
          for (let n = -4; n <= 4; n++) add(white, n, base + 0.59, 3.32, 0.066, 1.2, 0.071)
          add(steel, 0, base + 1.15, 3.32, 8.6, 0.1, 0.1)
          beacon(base + 7.2)
          solid(4.1, base + 5)
        } else if (id === 3) {
          // Shrines with swept copper eaves, carved posts, and lantern galleries.
          add(0x6e6256, 0, 0.76, 0, 12, 1.52, 9)
          add(0x532f29, 0, 4.2, 0, 9, 5.56, 6)
          for (let n = -3; n <= 3; n++) {
            add(0xb53921, n * 1.52, 4.3, 3.53, 0.38, 5.9, 0.38, 'pipe')
            if (n) add(amber, n * 1.52, 5.94, 4.14, 0.61, 1.12, 0.61, 'pipe')
          }
          for (let n = 0; n < 6; n++)
            add(0x304348, 0, 7 + n * 0.64, 0, 14 - n * 1.37, 0.83, 10.2 - n * 1.13)
          for (const k of [-1, 1]) add(0x395450, k * 6.44, 7.84, 0, 2.94, 0.51, 10, 'box', 0, k * 0.51)
          add(amber, 0, 10.67, 0, 6.86, 0.17, 0.44, 'lamp')
          solid(5.9, 11)
        } else if (id === 4 || id === 7 || id === 12) {
          const reef = id === 12,
            prism = id === 7
          const rock = reef ? 0x326e70 : prism ? 0x535072 : 0x938366
          for (let n = -3; n <= 3; n++) {
            const h = (6 + 10 * Math.abs(Math.sin(n * 19 + j + side))) * scale
            const u = n * 1.75
            add(rock, u, 1, -1.3, 4, 4, 5, 'rock', n)
            if (reef) {
              for (const k of [-1, 1]) {
                add(0x529886, u, h * 0.41, 0, 0.34, h * 0.87, 0.35, 'pipe', 0, k * 0.21)
                for (let l = 0; l < 4; l++) {
                  const elev = h * (0.32 + l * 0.17)
                  add(
                    l % 2 ? 0xdd996f : 0x62978a,
                    u + k * elev * 0.26,
                    elev,
                    0,
                    2.14,
                    0.86,
                    2.37,
                    'dome',
                    0,
                    k * 0.32,
                  )
                }
              }
            } else if (prism) {
              add(0x527c8b, u, h * 0.51, 0, 1.69, h, 1.91, 'glass', n, 0.06 * n)
              add(0xa4fff7, u - 0.03 * h * n, h + 0.05, 0, 1.72, 0.146, 1.92, 'lamp', n, 0.06 * n)
            } else {
              const top = n < 1 ? 16 : 8 + 2 * n
              add(rock, u, top * 0.5, 0, 1.38, top, 1.36, 'pipe')
              for (const y of [2.1, top - 1]) add(0xc2a478, u, y, 0, 1.85, 0.79, 1.9)
              add(rock, u, top, 0, 1.81, 0.93, 2.66)
              add(0x487340, u, top - 1.33, 1, 1.08, 3.4, 1.54, 'rock', n)
            }
          }
          solid(5.9, 14)
        } else if (id === 6) {
          // A cooling basalt flow, polygonal pillars split by incandescent joints.
          for (let k = -4; k <= 4; k++) {
            const h = 4 + 12 * scale * (0.5 + 0.5 * Math.sin(k * 1.17 + side))
            const u = 1.37 * k
            add(0x363035, u, h * 0.49, -0.66, 2.37, h, 2.41, 'pipe')
            add(0x32292a, u, h * 0.27, 1.15, 1.85, h * 0.56, 1.87, 'pipe')
            add(0xff5312, u, h * 0.545, 1.14, 1.79, 0.11, 1.81, 'lamp')
            add(0xff6113, u + 0.67, h * 0.26, 1.91, 0.076, h * 0.52, 0.065, 'lamp')
            add(0x352b2b, u, 0.93, 2.5, 2.7, 2.75, 3.15, 'rock', k)
          }
          solid(6, 13)
        } else if (id === 9) {
          // Parabolic ground antenna. The concave rings surround a braced feed horn.
          add(white, 0, 2, 0, 6, 4, 6, 'pipe')
          add(steel, 0, 6, 0, 2.7, 6, 2.7, 'pipe')
          for (const k of [-1, 1]) add(black, 2.64 * k, 9, 0, 0.61, 8, 0.88, 'box', 0, -k * 0.22)
          f.dish(x, 12, z, angle)
          for (let n = 0; n < 20; n++) {
            const a = (n * Math.PI) / 10
            add(
              0x9faab5,
              6.45 * Math.cos(a),
              12 + 6.45 * Math.sin(a),
              2.07,
              0.26,
              2.05,
              0.31,
              'box',
              0,
              a,
            )
          }
          for (const k of [-1, 1]) {
            add(steel, k * 3.18, 12, 3, 0.13, 0.13, 6.7, 'box', -k * 1.284)
            add(steel, 0, 12 + k * 3.18, 3, 0.13, 0.13, 6.7, 'box', 0, 0, k * 1.284)
          }
          add(black, 0, 12, 2, 0.54, 0.54, 4.35)
          add(amber, 0, 12, 4.26, 0.65, 0.65, 0.37, 'lamp')
          solid(3, 18)
        } else if (id === 10) {
          // Oxidizer storage and launch gantry.
          for (let n = 0; n < 5; n++) truss(5 * n, 4, 5)
          for (const k of [-1, 1]) {
            const h = (k > 0 ? 16 : 10) * scale
            add(white, k * 4.2, h * 0.5, 0, 3.96, h, 3.96, 'pipe')
            add(white, k * 4.2, h, 0, 3.96, 3.88, 3.96, 'dome')
            for (const y of [1, h * 0.64, h - 0.44]) add(brick, k * 4.2, y, 0, 4.07, 0.6, 4.07, 'pipe')
            add(steel, k * 3.71, h * 0.5, 2, 0.29, h, 0.29, 'pipe')
          }
          beacon(27)
          solid(5.4, 25)
        } else if (id === 13) {
          // Wafer storefront and a layered frosting roof.
          add(0xc68946, 0, 4, 0, 10, 8, 8)
          for (let k = -4; k <= 4; k++) add(k % 2 ? 0xffd798 : 0x996240, k, 4, 4.1, 0.74, 7.8, 0.23)
          for (let n = 0; n < 4; n++)
            add(n % 2 ? 0xf7c9aa : 0xd68089, 0, 8 + n * 0.8, 0, 13 - n, 0.79, 11 - n, 'pipe')
          for (let k = -3; k <= 3; k++)
            add(k % 2 ? 0xe55670 : 0xa3dfda, k * 1.44, 11, 0, 1.93, 3.8, 1.96, 'dome')
          solid(5, 12)
        } else {
          const floors = id === 14 ? 6 : 2
          const height = (id === 14 ? 29 : id === 8 ? 19 : 12) * scale
          for (let k = 0; k < 4; k++) truss((k * height) / 4, 6, height / 4)
          if (id === 8) {
            for (const k of [-1, 1]) {
              add(steel, k * 4.83, height * 0.41, 0, 2.77, height * 0.82, 2.77, 'pipe')
              for (let l = 0; l < 4; l++)
                add(brick, k * 4.83, height * 0.8 - l * 1.05, 0, 2.92, 0.56, 2.92, 'pipe')
            }
          } else {
            for (let l = 0; l < floors; l++) {
              const y = height - 1.61 - (floors - 1 - l) * 3.21
              add(black, 0, y, 0, 11, 3, 8)
              add(0x587381, 0, y, 4.02, 10.7, 2.58, 0.14, 'glass')
              add(white, 0, y + 1.47, 0, 11.74, 0.29, 8.81)
              for (let k = -4; k <= 4; k++)
                add(k % 3 ? steel : 0xfabf78, k * 1.13, y, 4.13, 0.11, 2.57, 0.12, k % 3 ? 'box' : 'lamp')
            }
          }
          beacon(height + 2)
          solid(5, height)
        }
        break
      }
    }
  }
}
