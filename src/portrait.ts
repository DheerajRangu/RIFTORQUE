import * as T from 'three'
import { build, profile } from './figure'

// Cross sections in metres, measured relative to the eyes. Use closer spacing
// around the jaw, lips, nose tip and orbital rim. The back of the skull needs
// only a few columns. All of the skin features share the same surface.
export function portrait() {
  const { add, finish } = build()
  const rings = [
    [-110, 12, 61, 45],
    [-106, 27, 77, 36],
    [-98, 38, 90, 17],
    [-89, 49, 98, 1],
    [-80, 55, 100, -19],
    [-72, 59, 98, -33],
    [-65, 63, 98, -48],
    [-60, 66, 99, -54],
    [-56, 68, 100, -58],
    [-52, 70, 101, -63],
    [-48, 71, 101, -66],
    [-43, 73, 101, -71],
    [-37, 74, 101, -75],
    [-34, 74.5, 101, -76],
    [-32, 75, 101, -78],
    [-30, 75.5, 101, -79],
    [-28, 76, 101, -81],
    [-24, 77, 102, -83],
    [-22, 77.5, 102, -85],
    [-19, 78, 102, -87],
    [-12, 79, 102, -89],
    [-5, 80, 102, -91],
    [2, 81, 102, -93],
    [9, 82, 102, -96],
    [16, 82, 102, -98],
    [23, 82, 104, -100],
    [30, 83, 105, -101],
    [41, 84, 104, -102],
    [56, 84, 102, -101],
    [73, 81, 97, -97],
    [92, 75, 88, -88],
    [108, 63, 73, -77],
    [121, 41, 51, -53],
    [126, 17, 27, -26],
  ]
  const points: number[] = [],
    indices: number[] = [],
    colors: number[] = []
  const fall = (x: number, y: number) => Math.exp(-x * x - y * y)
  const cols = 60
  rings.forEach(([y, w, front, back], row) => {
    for (let j = 0; j < cols; j++) {
      // Use 48 columns on the face, with extra resolution on the nose.
      const delta = j - cols / 2
      const f = Math.abs(delta) / 24
      const theta = Math.sign(delta) * (Math.PI / 2 + (f - 1) * 2 * Math.PI)
      const frontAngle = Math.sign(delta) * Math.PI * 0.5 * (0.69 * f + 0.31 * f * f)
      const angle = f <= 1 ? frontAngle : theta
      const x = w * Math.sin(angle),
        u = Math.abs(x),
        c = Math.cos(angle)
      let z = back + (front - back) * 0.5 * (1 + c)
      let tone = 0.81 + 0.16 * c
      if (c > 0) {
        const chin = fall(x / 22, (y + 84) / 11)
        const cheek = fall((u - 43) / 23, (y + 13) / 19)
        const eye = fall((u - 33) / 18, (y - 7) / 10)
        const brow = fall((u - 32) / 24, (y - 22) / 10)
        const bridge = fall(x / 11, (y + 11) / 26)
        const tip = fall(x / 11, (y + 29) / 8)
        const alar = fall((u - 11) / 6, (y + 33) / 6)
        const philtrum = fall(x / 4, (y + 48) / 7)
        const lower = fall(x / 17, (y + 68) / 4)
        const upper = fall(x / 18, (y + 59 + 2 * Math.cos(x * 0.27)) / 4)
        z +=
          2.4 * chin +
          8 * cheek -
          4 * eye +
          3.4 * brow +
          14 * bridge +
          19 * tip +
          7 * alar -
          1.4 * philtrum +
          5 * lower +
          4 * upper
        tone +=
          0.08 * cheek -
          0.22 * eye -
          0.15 * fall(x / 17, (y + 29) / 4) -
          0.13 * fall(x / 17, (y + 64) / 5)
        tone -= 0.13 * fall((u - 20) / 8, (y + 49) / 6)
      }
      points.push(x * 0.001, y * 0.001, z * 0.001)
      colors.push(tone, tone * (1 - 0.09 * fall((u - 40) / 23, (y + 16) / 15)), tone * 0.96)
      if (row) {
        const k = row * cols + j,
          b = row * cols + ((j + 1) % cols)
        indices.push(k - cols, b - cols, k, b - cols, b, k)
      }
    }
  })
  for (let j = 1; j < cols - 1; j++) {
    const top = (rings.length - 1) * cols
    indices.push(0, j + 1, j, top, top + j, top + j + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  add(g, 0xffffff)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  // Model the helix, lobe and recessed concha separately from the face.
  for (const side of [-1, 1]) {
    const ear = new T.SphereGeometry(0.014, 10, 8).scale(0.61, 1.93, 1.1)
    add(ear, 0xf6d6cd, side * 0.079, -0.012, 0.002)
    const rim = new T.TorusGeometry(0.012, 0.0028, 5, 18).scale(0.91, 1.82, 1).rotateY(side * 1.18)
    add(rim, 0xf9dfcf, side * 0.085, -0.011, 0.005)
    add(new T.SphereGeometry(0.008, 8, 5).scale(0.46, 1.4, 1), 0xc99386, side * 0.086, -0.012, 0.007)
  }
  return finish()
}

// Frames are positioned in head space so the temples follow every glance.
export function frames() {
  const { add, box, finish } = build()
  for (const s of [-1, 1]) {
    const x = 0.039 * s
    add(new T.CircleGeometry(0.023, 18).scale(1.17, 0.83, 1).rotateY(0.19 * s), 0x485563, x, 0.006, 0.111)
    add(
      new T.TorusGeometry(0.023, 0.0024, 5, 18).scale(1.17, 0.83, 1).rotateY(0.19 * s),
      0x282425,
      x,
      0.006,
      0.111,
    )
    add(new T.BoxGeometry(0.006, 0.005, 0.109).rotateY(-s * 0.19), 0x372932, 0.077 * s, 0.014, 0.054)
    box(0xb7a383, 0.067 * s, 0.014, 0.106, 0.009, 0.004, 0.006)
  }
  box(0x42332d, 0, 0.013, 0.117, 0.029, 0.004, 0.005)
  return finish()
}

export function jacket() {
  const { add, box, finish } = build()
  const shell = profile(
    [
      [-0.068, 0.171, 0.123],
      [0.002, 0.19, 0.146],
      [0.046, 0.181, 0.14],
      [0.11, 0.177, 0.134],
      [0.134, 0.19, 0.138],
      [0.28, 0.187, 0.136],
      [0.394, 0.219, 0.151],
      [0.468, 0.227, 0.136],
      [0.501, 0.191, 0.118],
      [0.548, 0.086, 0.083],
      [0.582, 0.076, 0.081],
    ],
    16,
  )
  add(shell, 0xffffff)
  add(
    profile(
      [
        [-0.057, 0.178, 0.135],
        [-0.034, 0.186, 0.141],
        [-0.029, 0.182, 0.14],
      ],
      16,
    ),
    0x807f82,
  )
  add(
    profile(
      [
        [0.501, 0.12, 0.102],
        [0.54, 0.107, 0.096],
        [0.571, 0.089, 0.083],
      ],
      16,
    ),
    0x8b9098,
  )
  for (const sign of [-1, 1]) {
    const lapel = new T.BufferGeometry()
    lapel.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          sign * 0.012,
          0.351,
          0.152,
          sign * 0.103,
          0.472,
          0.127,
          sign * 0.071,
          0.538,
          0.081,
          sign * 0.043,
          0.466,
          0.146,
          sign * 0.021,
          0.435,
          0.152,
        ],
        3,
      ),
    )
    lapel.setIndex(sign === 1 ? [0, 1, 4, 4, 1, 3, 3, 1, 2] : [0, 4, 1, 4, 3, 1, 3, 2, 1])
    lapel.computeVertexNormals()
    add(lapel, 0xb3b7c0)
    box(0x626570, sign * 0.102, 0.154, 0.121, 0.091, 0.014, 0.015, sign * 0.54)
    add(new T.BoxGeometry(0.073, 0.008, 0.018).rotateY(sign * 0.55), 0xbfc0c6, sign * 0.154, 0.485, 0.083)
  }
  const seam = new T.CatmullRomCurve3(
    [
      [0, -0.044, 0.14],
      [0, 0.052, 0.143],
      [0, 0.22, 0.14],
      [0, 0.372, 0.153],
      [0, 0.472, 0.138],
    ].map((p) => new T.Vector3(...p)),
  )
  add(new T.TubeGeometry(seam, 10, 0.005, 5), 0x575759)
  for (let i = 0; i < 5; i++)
    add(new T.SphereGeometry(0.008, 6, 4), 0x868c97, 0.015, 0.043 + i * 0.072, i === 4 ? 0.149 : 0.141)
  return finish()
}
