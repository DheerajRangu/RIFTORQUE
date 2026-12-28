import * as T from 'three'
import { pavement } from './field'
import { alleyX } from './lantern-course'
import type { SetPiece, cityWalls } from './streetscape'
const timber = 0x512f20,
  lacquer = 0xab3825,
  slate = 0x30323b,
  cream = 0xe8d6af
const paper = new T.SphereGeometry(0.5, 10, 7)
const light = new T.MeshBasicMaterial()
function lamp(g: SetPiece, x: number, y: number, z: number, i: number) {
  g.addPart(paper, light, i % 3 === 0 ? 0xffc874 : 0xf65d32, x, y, z, 0.49, 0.71, 0.49)
  for (const s of [-1, 1]) g.box(slate, x, y + s * 0.33, z, 0.23, 0.09, 0.23)
}
export function machiya(g: SetPiece, x: number, h: number, z: number, s: number, i: number) {
  const front = x - s * 5.82
  const c = [0x873831, 0x1b404b, 0xb89b6d, 0x416058][(i + 8) % 4]
  g.box(timber, front, h - 0.61, z, 0.24, 0.19, 11)
  for (let j = -2; j <= 2; j++) {
    const p = z + j * 1.98
    g.box(timber, front, h - 1.38, p, 0.24, 1.85, 1.86)
    if ((i + j) % 3)
      g.lit((i + j) % 2 ? 0xbb8550 : 0x876244, front - s * 0.14, h - 1.38, p, 0.06, 1.55, 1.66)
    for (let k = -2; k <= 2; k++)
      g.box(timber, front - s * 0.19, h - 1.38, p + k * 0.33, 0.07, 1.59, 0.058)
    g.box(timber, front - s * 0.18, h - 1.38, p, 0.09, 0.085, 1.68)
  }
  if (i % 2) {
    g.box(slate, front - s * 0.46, h - 2.28, z, 1.18, 0.15, 10.6)
    g.box(timber, front - s * 1.01, h - 1.57, z, 0.11, 0.13, 10.6)
    for (let n = -12; n <= 12; n++)
      g.box(timber, front - s * 1.02, h - 1.94, z + n * 0.43, 0.065, 0.73, 0.062)
  }
  for (let j = -3; j <= 3; j++) g.box(c, front - s * 0.57, 2.8, z + j * 0.75, 0.07, 0.79, 0.71)
  lamp(g, front - s * 0.72, 2.24, z + 4, i)
}
function stalls(g: SetPiece, walls: typeof cityWalls) {
  const names = ['花   /   HANA', '焼鳥   /   YAKITORI', 'お茶   /   TEA', 'そば   /   SOBA']
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1,
      z = -722 - 14 * i,
      x = -320 + s * 13.95
    const paint = [0xa73b33, 0x235466, 0x555e35, 0xb65c25][i]
    g.box(timber, x, 0.58, z, 2, 1.06, 6)
    g.box(cream, x, 1.13, z, 2.26, 0.11, 6.25)
    walls.push([x, 1.3, z, 2.25, 2.6, 6.25])
    for (const k of [-1, 1]) {
      g.box(timber, x, 1.95, z + 2.85 * k, 0.14, 2.2, 0.14)
      lamp(g, x - s * 0.85, 2.05, z + 2.71 * k, i)
    }
    for (let j = -5; j <= 5; j++) {
      g.box(j % 2 ? paint : cream, x, 3.06, z + j * 0.6, 3.12, 0.13, 0.6, 0, s * 0.19)
      g.box(paint, x - s * 1.49, 2.58, z + j * 0.6, 0.08, 0.44, 0.57)
      g.lit(0xffd598, x - s * 0.7, 2.77, z + j * 0.6, 0.16, 0.09, 0.45)
    }
    g.sign(
      names[i],
      '#322220',
      '#ffdf9e',
      x - s * 1.55,
      2.71,
      z,
      4.15,
      0.84,
      0.085,
      (-s * Math.PI) / 2,
    )
    for (let j = -5; j <= 5; j++) {
      g.box(0x8f6138, x, 1.23, z + j * 0.44, 1.42, 0.13, 0.39)
      for (let k = -2; k <= 2; k++)
        g.box(
          [0xd99748, 0xd3522b, 0x68803e][(j + 6) % 3],
          x + 0.26 * k,
          1.39,
          z + j * 0.44,
          0.21,
          0.19,
          0.29,
        )
    }
  }
}
function shrine(g: SetPiece) {
  const x = -284,
    z = -696
  for (let i = 0; i < 3; i++) {
    const h = i * 4.1,
      w = 15 - i * 3,
      d = 18 - i * 3
    g.box(cream, x, h + 1.95, z, w, 3.9, d)
    for (const s of [-1, 1]) {
      for (let j = -3; j <= 3; j++) {
        const p = z + (j * d) / 7
        g.box(lacquer, x + (s * w) / 2, h + 2, p, 0.43, 4, 0.34)
        g.box(timber, x + s * (w / 2 + 0.03), h + 1.77, p + d / 14, 0.17, 2.66, d / 8)
        if (j % 2 === 0) lamp(g, x + s * (w / 2 + 0.35), h + 2.6, p, i)
      }
      g.box(lacquer, x, h + 3.47, z + (s * d) / 2, w + 0.85, 0.46, 0.45)
      g.box(lacquer, x + (s * w) / 2, h + 3.47, z, 0.46, 0.46, d)
    }
    for (let k = 0; k < 6; k++) {
      const span = (6 - k) * 0.74
      g.box(slate, x, h + 3.7 + 0.21 * k, z, w + span, 0.28, d + span)
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          g.box(
            slate,
            x + (s * (w + span - 1.8)) / 2,
            h + 3.93 + 0.21 * k,
            z + (t * (d + span - 1)) / 2,
            2.8,
            0.24,
            1.62,
            0,
            s * 0.18,
          )
    }
  }
  g.box(0xb58948, x, 14, z, 0.18, 2.7, 0.18)
  for (let k = 0; k < 6; k++)
    g.box(0xd5a85c, x, 13.1 + k * 0.35, z, 1 - 0.12 * k, 0.14, 1 - 0.12 * k)
  for (let i = 0; i < 6; i++)
    g.box(0x827b73, x - 8.9 + 0.29 * i, 0.11 * i, z, 0.31, 0.22 * i + 0.05, 5)
}
export function lanternStreet(g: SetPiece, walls: typeof cityWalls) {
  shrine(g)
  stalls(g, walls)
  for (const z of [-673, -707, -729, -753, -777, -826, -868, -915]) {
    const h = (n: number) => 6.6 + n * n * 0.012
    for (let i = -11; i <= 11; i++) {
      const a = h(i - 0.5),
        b = h(i + 0.5)
      g.box(slate, -320 + i, (a + b) / 2, z, 1.05, 0.035, 0.035, 0, Math.atan(b - a))
      if (i % 2 === 0) lamp(g, -320 + i, h(i) - 0.4, z, i)
    }
    for (const s of [-1, 1]) g.box(timber, -320 + s * 11.55, 4.08, z, 0.15, 8.18, 0.15)
  }
  const road = new T.PlaneGeometry(14, 136, 1, 68)
  road.rotateX(-Math.PI / 2)
  const { position, uv } = road.attributes
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i) - 880
    position.setXYZ(i, position.getX(i) + alleyX(z), 0.145, z)
    uv.setY(i, uv.getY(i) * 10)
  }
  road.computeVertexNormals()
  const lane = new T.Mesh(
    road,
    new T.MeshStandardMaterial({
      color: 0x515464,
      map: pavement,
      bumpMap: pavement,
      bumpScale: 0.04,
      roughness: 0.44,
    }),
  )
  lane.layers.enable(3)
  g.add(lane)
  for (let z = -814; z >= -946; z -= 4) {
    const a = alleyX(z + 2),
      b = alleyX(z - 2),
      turn = Math.atan2(a - b, 4),
      len = Math.hypot(a - b, 4)
    for (const s of [-1, 1]) {
      const x = (a + b) / 2 + s * 6.7
      g.box(timber, x, 0.71, z, 0.26, 1.28, len + 0.16, turn)
      const edge = (a + b) / 2 + s * 6.08
      g.box(cream, edge, 0.165, z, 0.12, 0.021, len + 0.02, turn)
      // Amber rumble strips mark the approach to each bend from both directions.
      if (Math.abs(z + 847) < 6 || Math.abs(z + 913) < 6) {
        for (let k = -2; k <= 2; k++)
          g.lit(
            0xffb152,
            edge - s * 0.62 + k * 0.72 * Math.sin(turn),
            0.178,
            z + k * 0.72 * Math.cos(turn),
            1.05,
            0.016,
            0.27,
            turn + s * 0.36,
          )
      }
      walls.push([x, 0.72, z, 0.26, 1.44, len + 0.16, turn])
      g.box(slate, x, 1.38, z, 0.45, 0.18, len + 0.21, turn)
      g.lit(0xffba5a, x - s * 0.18, 0.48, z, 0.12, 0.14, 0.71, turn)
      if (z % 12 === -10) {
        g.box(timber, x, 2.21, z, 0.15, 2.1, 0.15)
        lamp(g, x, 3.42, z, s)
        g.tree(x + s * 3, 0.1, z, 6.6, s === 1)
      }
    }
  }
  for (const z of [-817, -943]) {
    for (let i = -6; i <= 6; i++)
      for (let j = 0; j < 2; j++)
        g.box((i + j) % 2 ? cream : slate, -270 + i, 0.165, z + j * 0.65, 1, 0.025, 0.65)
    g.sign(
      '灯   /   LANTERN RUN',
      '#251f23',
      '#ffd299',
      -270,
      5,
      z,
      8,
      1.36,
      0.19,
      z === -817 ? 0 : Math.PI,
    )
    for (const s of [-1, 1]) g.box(lacquer, -270 + s * 5.98, 2.5, z, 0.21, 5, 0.21)
    g.box(timber, -270, 5, z, 13, 0.23, 0.16)
  }
}
