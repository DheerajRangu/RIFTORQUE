import { trainLive, trainPosition, chargeCars, cutAge, wagonX, crossings, spanAge, run, roof } from './train-rules'
import * as T from 'three'
import { canvas, texture } from './car'
import { cabins, railZ, trestles, riverX, rimWidth, railInside } from './basin-map'
import type { Put, Mat } from './scenery'
import freightURL from './basin-freight.webp?inline'

const decks: T.Group[] = []
const cargo: T.Group[] = []
type Mason = (x: number, z: number, r: number, h: number, id: number) => void
let convoy: T.Group | undefined
export function freight(t: number) {
  if (!convoy) return
  const first = trainPosition(t)
  for (const [i, deck] of decks.entries()) {
    const t = Math.max(0, spanAge(i))
    deck.position.y = 17.4 - 6 * t * t
    deck.rotation.z = -0.55 * t
    deck.visible = t < 3
  }
  for (const [i, load] of cargo.entries()) load.visible = trainLive() && cutAge(chargeCars[i]) < 0
  for (const [i, wagon] of convoy.children.entries()) {
    const t = Math.max(0, cutAge(i))
    wagon.position.x = wagonX(i, first)
    wagon.rotation.z = -0.62 * t
    wagon.position.y = -6 * t * t + 20 * (1 - Math.cos(wagon.rotation.z))
    wagon.position.x += 20 * Math.sin(wagon.rotation.z)
    // Wagon vertices use track coordinates. Rotate around the roof contact point.
    if (trainLive() && run.fall && i === Math.round(run.offset / 10.5)) {
      wagon.rotation.z = run.pitch
      wagon.position.x = run.x + roof * Math.sin(run.pitch)
      wagon.position.y = run.y - roof * Math.cos(run.pitch)
    }
    wagon.visible = t < 3 && railInside(wagon.position.x)
  }
}
export function forgetConvoy() {
  decks.length = cargo.length = 0
  convoy = undefined
}
function label(
  park: T.Group,
  title: string,
  x: number,
  y: number,
  z: number,
  width: number,
  turn: number,
) {
  const c = canvas(512, 112)
  c.fillStyle = '#16312f'
  c.fillRect(0, 0, 512, 112)
  c.strokeStyle = c.fillStyle = '#ffedbf'
  c.lineWidth = 5
  c.strokeRect(7, 7, 498, 98)
  c.font = 'bold 54px sans-serif'
  c.textAlign = 'center'
  c.fillText(title, 256, 76, 458)
  const sign = new T.Mesh(
    new T.PlaneGeometry(width, width * 0.217),
    new T.MeshBasicMaterial({ map: texture(c) }),
  )
  sign.position.set(x, y, z)
  sign.rotation.y = turn
  park.add(sign)
}
export function railTown(
  park: T.Group,
  put: Put,
  mat: Mat,
  materials: Map<string, T.Material>,
  mesa: Mason,
  shadow: (x: number, z: number, r: number, h: number) => void,
  rand: () => number,
) {
  const atlas = new T.TextureLoader().load(freightURL)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  function skin(row: number) {
    const g = new T.BoxGeometry(),
      uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 0.97 - uv.getY(i) * 0.94) / 4)
    return g
  }
  const metal = new T.MeshStandardMaterial({ map: atlas, roughness: 0.79 })
  const bunker = new T.MeshStandardMaterial({ roughness: 0.77 })
  const light = new T.MeshBasicMaterial({ color: 0xffeb9c })
  const motor = skin(0),
    wagon = skin(1)
  const box = new T.BoxGeometry(),
    wheel = new T.CylinderGeometry(0.41, 0.41, 2.84, 10).rotateX(Math.PI / 2)
  convoy = new T.Group()
  const pose = new T.Object3D(),
    tint = new T.Color()
  for (let i = 0; i < 11; i++) {
    const car = new T.Group()
    car.position.z = railZ
    convoy.add(car)
    const hull = new T.Mesh(i ? wagon : motor, metal)
    hull.position.set(i ? 0 : -0.4, 20.25, 0)
    hull.scale.set(i ? 9.95 : 9, 2.67, 2.95)
    car.add(hull)
    const trim = new T.InstancedMesh(box, bunker, 52)
    let count = 0
    const plate = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) => {
      pose.position.set(x, y, z)
      pose.scale.set(w, h, d)
      pose.updateMatrix()
      trim.setMatrixAt(count, pose.matrix)
      trim.setColorAt(count++, tint.setHex(col))
    }
    plate(0, 18.91, 0, 10.16, 0.45, 3.1, 0x282426)
    plate(0, 18.72, 0, 10.53, 0.21, 0.52, 0x282426)
    plate(i ? 0 : -0.42, 21.59, 0, i ? 10 : 9.1, 0.17, 3.06, 0x392e27)
    if (!i) {
      plate(2.76, 21.38, 0, 2.37, 2.23, 3.17, 0xffa62a)
      plate(2.76, 21.92, 0, 2.23, 0.68, 3.21, 0x15242a)
      plate(3.96, 21.92, 0, 0.07, 0.64, 2.74, 0x10212b)
      plate(2.74, 22.59, 0, 2.69, 0.23, 3.5, 0x38312a)
      plate(4.45, 20, 0, 1.23, 1.95, 2.64, 0xea8020)
      plate(-1.92, 21.83, 0, 0.67, 0.54, 1.11, 0x24201e)
      for (const y of [20.42, 22.15]) {
        const lamp = new T.Mesh(box, light)
        lamp.scale.set(0.13, 0.22, 0.59)
        lamp.position.set(y > 21 ? 4 : 5.09, y, 0)
        car.add(lamp)
      }
    }
    for (const s of [-1, 1]) {
      plate(s * 3.22, 18.54, 0, 2.61, 0.59, 2.4, 0x272123)
      for (const d of [-1, 1]) {
        const tyre = new T.Mesh(wheel, bunker)
        tyre.position.set(s * 3.22 + d * 0.88, 18.64, 0)
        car.add(tyre)
      }
      if (!i) {
        for (let j = -4; j < 2; j++) plate(j, 19.67, s * 1.55, 0.056, 1.21, 0.063, 0xe5d4ab)
        plate(-1.7, 20.23, s * 1.55, 6.26, 0.062, 0.067, 0xf7ebca)
        plate(3.38, 21.9, s * 1.62, 0.09, 0.77, 0.06, 0xd38f3b)
      } else {
        for (let j = -4; j <= 4; j++) plate(j, 20.27, s * 1.49, 0.09, 2.59, 0.09, 0x693829)
        plate(0, 21.57, s * 1.52, 10, 0.17, 0.16, 0x8e5338)
      }
    }
    trim.count = count
    car.add(trim)
  }
  // Batch the rolling gear and details into the carriage draw calls.
  const wheels = new T.MeshStandardMaterial({ color: 0x221e1c })
  for (const car of convoy.children) {
    const parts = car.children.filter((o) => o instanceof T.Mesh && o.geometry === wheel)
    const axles = new T.InstancedMesh(wheel, wheels, parts.length)
    parts.forEach((o, i) => {
      o.updateMatrix()
      axles.setMatrixAt(i, o.matrix)
      car.remove(o)
    })
    car.add(axles)
  }
  cargo.length = decks.length = 0
  const red = new T.MeshStandardMaterial({ color: 0xc62c10 })
  const stripe = new T.MeshBasicMaterial({ color: 0xffbd23 })
  for (const i of chargeCars) {
    const load = new T.Group()
    cargo.push(load)
    const cradle = new T.Mesh(box, bunker)
    cradle.scale.set(6.4, 0.2, 2.9)
    cradle.position.y = 21.75
    load.add(cradle)
    convoy.children[i].add(load)
    for (const side of [-1, 1]) {
      const drum = new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 6.2, 16), red)
      drum.rotation.z = Math.PI / 2
      drum.position.set(0, 22.35, 0.7 * side)
      load.add(drum)
      const cap = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 0.15, 12), stripe)
      cap.rotation.z = Math.PI / 2
      cap.position.set(-3.15, 22.35, 0.7 * side)
      load.add(cap)
      for (const x of [-2, 2]) {
        const band = new T.Mesh(new T.CylinderGeometry(0.67, 0.67, 0.34, 16), stripe)
        band.rotation.z = Math.PI / 2
        band.position.set(x, 22.35, 0.7 * side)
        load.add(band)
      }
    }
  }
  park.add(convoy)
  freight(0)
  const z = railZ
  // Isolate two deck sections, leaving the long stationary spans instanced.
  const half = 7
  const pieces = crossings.map(({ x }) => {
    const deck = new T.Group()
    deck.position.set(x, 17.4, z)
    decks.push(deck)
    park.add(deck)
    return new Map<string, T.Matrix4[]>()
  })
  const beam = (key: string, x: number, y: number, side: number, w: number, h: number, d: number) => {
    const i = crossings.findIndex((b) => Math.abs(x - b.x) < half)
    if (i < 0) return put(key, x, y, z + side, w, h, d)
    const parts = pieces[i].get(key) ?? []
    parts.push(new T.Matrix4().makeScale(w, h, d).setPosition(x - crossings[i].x, y - 17.4, side))
    pieces[i].set(key, parts)
  }
  let left = -205
  for (const right of [...crossings.flatMap((b) => [b.x - half, b.x + half]), 511]) {
    const x = (left + right) / 2,
      w = right - left
    beam('iron', x, 17.4, 0, w, 1.36, 5)
    for (const side of [-1, 1]) {
      beam('zinc', x, 18.19, side * 1.16, w, 0.18, 0.15)
      beam('iron', x, 19.12, side * 2.44, w, 0.1, 0.12)
      beam('rust', x, 16.8, side * 2.5, w, 0.28, 0.32)
    }
    left = right
  }
  for (const side of [-1, 1])
    for (let x = -198; x < 512; x += 4) beam('iron', x, 18.53, side * 2.45, 0.12, 1.23, 0.13)
  for (let x = -201; x < 512; x += 1.65) beam('tar', x, 18.1, 0, 0.47, 0.14, 3.75)
  for (const [i, part] of pieces.entries())
    for (const [key, instances] of part) {
      const mesh = new T.InstancedMesh(box, materials.get(key), instances.length)
      instances.forEach((m, j) => mesh.setMatrixAt(j, m))
      decks[i].add(mesh)
    }
  label(park, 'EAST DEPOT', 465, 24, z + 5, 9, -Math.PI / 2)
  for (const side of [-1, 1]) put('iron', 465, 12, z + 5 + side * 3, 0.3, 24, 0.3)
  for (const x of trestles) {
    const low = Math.abs(x - riverX(z)) < rimWidth(z) ? -18 : 0,
      h = 17 - low
    for (const s of [-1, 1]) {
      shadow(x, z + s * 2, 0.87, 17)
      for (const d of [-1, 1]) {
        put('iron', x + d * 1.35, low + h / 2, z + s * 2, 0.53, h, 0.64, 0, d * 0.035)
        put('zinc', x + d * 1.67, low + 1, z + s * 2, 1.86, 3.3, 1.88)
        for (let j = 0; j < h - 5; j += 8) {
          put('rust', x, low + 4.5 + j, z + s * 2, 8.64, 0.26, 0.21, 0, 1.19 * d)
          put('iron', x, low + 1 + j, z + s * 2, 3.5, 0.38, 0.4)
        }
        put('iron', x + d * 4.5, 13.35, z + s * 2, 10, 0.46, 0.46, 0, d * 0.76)
      }
    }
  }
  // Retaining portals bored through the bluffs, plus a short double-ended bore.
  const portals = [
    [-180, 1],
    [490, -1],
    [-136, -1],
    [-85, 1],
  ]
  for (const [x, s] of portals) {
    for (const d of [-1, 1]) {
      put('zinc', x, 16.5, z + d * 5.64, 3, 9, 3.4)
      for (let j = 0; j < 4; j++)
        put('iron', x + s * 1.55, 18.3 + j * 0.93, z + d * 5.64, 0.12, 0.07, 3.35)
    }
    for (let j = 0; j < 17; j++) {
      const a = (Math.PI * (j + 0.5)) / 17
      put(
        'zinc',
        x,
        21 + 4.98 * Math.sin(a),
        z + 4.98 * Math.cos(a),
        1.03,
        2.01,
        3.1,
        Math.PI / 2,
        Math.PI / 2 - a,
      )
    }
    put('iron', x, 27.23, z, 3.28, 0.62, 16)
    put('amber', x + s * 1.7, 25.4, z, 0.15, 0.22, 0.7)
  }
  for (const [x, w] of [
    [-199, 38],
    [509, 38],
    [-110.5, 51],
  ]) {
    for (const s of [-1, 1]) {
      put('tar', x, 20, z + 4 * s, w, 9, 0.39)
      put('outcrop', x, 15, z + 12 * s, w * 0.54, 18, 8.4)
    }
    put('mesa3', x, -0.3, z, w * 0.53, 17.3, 14)
    for (const d of [-1, 1]) {
      put('mesa1', x, 0, z + d * 12, w * 0.49, 28, 8.3)
      for (let j = 0; j < 7; j++)
        put(
          'outcrop',
          x + (j - 3) * w * 0.16,
          1.76,
          z + d * (16 + rand() * 3),
          5.6,
          4 + rand() * 6,
          5.8,
          rand() * 3,
        )
    }
    put('tar', x, 25.71, z, w, 1.5, 8)
    put('mesa2', x, 26, z, w * 0.48, 25, 18)
    put('outcrop', x, 30, z, w * 0.57, 5, 14)
  }
  for (const [x, s] of [
    [-180, 1],
    [490, -1],
  ]) {
    put('tar', x - s * 17, 21, z, 1, 10, 8)
    mesa(x - s * 56, z - 6, 22, 74, 3)
  }
  // Timber storefronts and corrugated roofs use different rows of the atlas.
  for (const [key, row] of [
    ['board', 2],
    ['tin', 3],
  ] as const) {
    mat(key, '#fff2dc', skin(row))
    ;(materials.get(key) as T.MeshStandardMaterial).map = atlas
  }
  mat('hoop', '#492e21', new T.CylinderGeometry(1, 1, 1, 22))
  mat('tank', '#b27d5e', new T.CylinderGeometry(1, 1, 1, 22))
  mat('peakTin', '#927666', new T.ConeGeometry(1, 1, 18))
  mat('cedar', '#633f26')
  // Depot platforms face the approaching locomotive, with a station on the upper level.
  for (const side of [-1, 1]) {
    put('zinc', 454, 17.6, z + side * 5.6, 34, 1.1, 6)
    put('amber', 454, 18.2, z + side * 2.9, 34, 0.07, 0.18)
    put('tin', 454, 22.9, z + side * 6.1, 32, 0.28, 6, 0, 0)
    for (let x = 440; x <= 468; x += 7) {
      put('iron', x, 20.5, z + side * 7, 0.24, 5, 0.24)
      put('iron', x, 9, z + side * 7, 0.64, 18, 0.64)
    }
    put('board', 456, 20.4, z + side * 10, 19, 4.6, 5)
  }
  for (const [i, { x, z, face }] of cabins.entries()) {
    const h = 4.41 + (i % 3) * 0.61
    put('board', x, h / 2, z, 15, h, 10)
    for (const d of [-1, 1]) {
      put('tin', x + d * 4, h + 0.84, z, 8.52, 0.31, 11.9, 0, -d * 0.225)
      put('cedar', x + d * 3.5, h + 0.45, z, 7.3, 0.92, 10)
    }
    put('cedar', x, h - 0.42, z + face * 5.22, 15.8, 1.44, 0.39)
    put('tin', x, h - 1.19, z + face * 6.52, 16, 0.14, 3.3)
    put('cedar', x, 0.17, z + face * 6.52, 16, 0.34, 3.3)
    for (const j of [-7, -2.5, 2.5, 7])
      put('cedar', x + j, (h - 1) / 2, z + face * 7.78, 0.18, h - 1, 0.2)
    if (i % 2 === 0)
      label(
        park,
        ['CANYON CO.', 'DEPOT', 'FUEL', 'MILL', 'REPAIRS'][(i / 2) % 5],
        x,
        h - 0.45,
        z + face * 5.43,
        6,
        face < 0 ? Math.PI : 0,
      )
    shadow(x, z, 9, 7)
    for (const d of [-1, 1]) {
      const size = 4 + rand() * 9
      for (const a of [0, 1.57])
        put('cotton', x + d * 9.6, size * 0.47, z + face * 2, size * 0.93, size, 1, a + 0.12)
      shadow(x + d * 9.6, z + face * 2, size * 0.32, size)
    }
  }
  for (const [x, z] of [
    [189, 434],
    [-174, 390],
  ]) {
    for (const d of [-1, 1])
      for (const s of [-1, 1]) {
        put('iron', x + d * 2, 7, z + s * 2, 0.37, 14, 0.37)
        for (const y of [3.6, 10.1]) put('rust', x, y, z + s * 2, 7.48, 0.19, 0.22, 0, d * 1.02)
      }
    put('tank', x, 16.4, z, 3.44, 6.65, 3.44)
    for (const y of [13.35, 15.4, 17.6, 19.42]) put('hoop', x, y, z, 3.49, 0.16, 3.49)
    put('peakTin', x, 20.93, z, 4.06, 2.5, 4.06)
    shadow(x, z, 4, 21)
  }
  for (const [x, z, turn, text] of [
    [16, 395, 0, 'VALLEY   →'],
    [15, 355, 0, 'FREIGHT  →'],
    [395, 423, -Math.PI / 2, '←   ROCKFALL'],
    [430, 292, 0, 'ROCKFALL'],
    [216, -284, Math.PI, 'RIVER   →'],
  ] as const) {
    put('iron', x, 1.94, z, 0.2, 3.88, 0.2)
    label(park, text, x, 3.73, z, 9, turn)
  }
}
