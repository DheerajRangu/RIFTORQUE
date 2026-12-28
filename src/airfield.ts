import * as T from 'three'
import { canvas, texture } from './car'
import { pavement } from './field'
import { pad } from './metro-map'
import type { SetPiece, cityWalls } from './streetscape'

const alloy = 0x485260,
  ivory = 0xe0e1de,
  glass = 0x183245,
  amber = 0xffbd58,
  mint = 0x6cf7dc
export function airfield(g: SetPiece, walls: typeof cityWalls) {
  const y = pad.y
  function solid(c: number, x: number, h: number, z: number, w: number, b: number, d: number) {
    g.box(c, x, h, z, w, b, d)
    walls.push([x, h, z, w, b, d])
  }
  // The north runway spans the bay highway. Leave the crossing free of piers.
  solid(alloy, 1070, 66, -198, 40, 3.9, 300)
  const deck = new T.PlaneGeometry(40, 300)
  const uv = deck.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 22)
  const mat = new T.MeshStandardMaterial({
    map: pavement,
    bumpMap: pavement,
    bumpScale: 0.03,
    color: 0x52576a,
    roughness: 0.49,
  })
  const surface = new T.Mesh(deck, mat)
  surface.rotation.x = -Math.PI / 2
  surface.position.set(1070, y, -198)
  surface.layers.enable(3)
  g.add(surface)
  for (const s of [-1, 1]) {
    for (const z of [-63, -122, -280, -330]) {
      solid(alloy, 1070 + s * 12, 23, z, 5, 82, 6)
      g.box(ivory, 1070 + s * 12, 59, z, 8, 10, 8)
    }
    solid(alloy, 1070 + s * 19.65, y + 0.34, -198, 0.52, 0.78, 300)
    solid(alloy, 1070, y + 0.34, -198 + s * 149.65, 40, 0.78, 0.52)
    g.box(ivory, 1070 + s * 16, y + 0.025, -198, 0.24, 0.04, 295)
    for (let j = 0; j < 50; j++) {
      const z = -51 - j * 6
      g.lit(
        j < 3 ? mint : j > 46 ? 0xff5036 : j > 37 ? amber : 0xc8e7ff,
        1070 + s * 17.5,
        y + 0.21,
        z,
        0.47,
        0.18,
        0.69,
      )
      g.box(alloy, 1070 + s * 17.5, y + 0.085, z, 0.61, 0.17, 0.85)
      if (j % 2 === 0 && j !== 4) g.box(ivory, 1070 + s * 0.15, y + 0.025, z, 0.3, 0.04, 4)
    }
    for (let i = 0; i < 6; i++)
      for (const z of [-60, -336])
        g.box(ivory, 1070 + s * (2 + 2.36 * i), y + 0.03, z, 1.18, 0.04, 12)
  }
  const number = canvas(256, 256)
  number.fillStyle = '#e3dfce'
  number.textAlign = 'center'
  number.font = '900 184px sans-serif'
  number.fillText('36', 128, 192)
  const markings = new T.Mesh(
    new T.PlaneGeometry(11, 14),
    new T.MeshBasicMaterial({ map: texture(number), alphaTest: 0.4 }),
  )
  markings.rotation.x = -Math.PI / 2
  markings.position.set(1070, y + 0.072, -78)
  g.add(markings)
  // Passenger bridge, illuminated check-in hall and tower cab.
  solid(alloy, 955.5, 67, -78, 4, 2, 10)
  for (let i = 0; i < 6; i++) {
    const x = 962 + 10 * i
    g.box(glass, x, 73.5, -67.8, 9.94, 9.6, 0.42)
    for (let j = -2; j <= 2; j++) {
      g.box(ivory, x + j * 1.96, 73.45, -67.43, 0.105, 9.8, 0.21)
      for (const h of [71.3, 75.8]) {
        g.lit((i + j + 5) % 4 ? 0x7d9aa5 : 0xedc793, x + j * 1.96, h, -67.52, 1.77, 3.58, 0.07)
        g.box(glass, x + j * 1.96, h - 0.5, -67.39, 1.86, 0.092, 0.12)
      }
    }
    g.box(ivory, x, 73.55, -67, 10, 0.32, 1.1)
    g.box(alloy, x, 77.9, -65.65, 10, 0.32, 4.9)
    g.lit(0xffda91, x, 77.68, -63.45, 9.72, 0.12, 0.13)
    for (let k = 0; k < 5; k++) g.box(0x526171, x - 4 + k * 2, 36, -65.84, 0.42, 62, 1.8)
    for (let k = 0; k < 14; k++)
      g.box(k % 4 ? glass : alloy, x, 5 + k * 4.4, -65.96, 9.76, 3.53, 0.44)
  }
  g.box(alloy, 985, 67, -58, 64, 1.93, 17)
  g.sign('出発    /    DEPARTURES', '#112431', '#ffdb91', 987, 75.8, -63.15, 14, 1.92, 0.15)
  for (const s of [-1, 1]) {
    g.lit(mint, 968, 94.4, -81 + s * 5.52, 12, 0.17, 0.18)
    for (let j = -2; j <= 2; j++)
      g.lit(0x81cbcc, 968 + j * 2.35, 93.77, -81 + s * 5.29, 2.15, 1.85, 0.16)
  }
  walls.push([968, 87.8, -81, 6, 16, 6], [968, 94, -81, 14, 4.8, 12])
  for (let i = 0; i < 12; i++) {
    const x = 957 + i * 5
    g.box(alloy, x, 68.61, -49.8, 0.09, 1.22, 0.09)
    g.box(ivory, x + 2.5, 69.19, -49.8, 5, 0.08, 0.08)
    g.lit(amber, x + 2.5, 68.1, -49.73, 4.75, 0.07, 0.08)
    if (i % 3 === 1) {
      g.box(alloy, x, 68.45, -56, 2.8, 0.92, 1.62)
      g.tree(x, 68.91, -56, 4.2, true)
    }
  }
  // Two open service bays with roof trusses and parked tilt-rotors.
  solid(alloy, 1003, 66, -162, 96, 4, 84)
  for (const x of [974, 1022]) {
    solid(ivory, x, 84, -178, 44, 1, 47)
    solid(alloy, x, 75.8, -200, 44, 16, 1)
    for (const s of [-1, 1]) {
      solid(alloy, x + s * 21.5, 75.8, -178, 1, 16, 44)
      g.lit(amber, x + s * 20.9, 75.5, -155.8, 0.15, 14, 0.22)
      g.box(amber, x + s * 14, 68.04, -152, 0.17, 0.05, 54)
      for (let j = 0; j < 8; j++) {
        const z = -158 - j * 5.5
        g.box(ivory, x + s * 20.7, 76, z, 0.55, 15, 0.36)
        g.box(alloy, x + s * 17, 81, z, 9, 0.43, 0.38, 0, s * 0.48)
        g.lit(0xdaf4ff, x + s * 8, 83.2, z, 11, 0.12, 0.23)
      }
    }
    g.sign(
      x === 974 ? 'A1   /   LIFT' : 'A2   /   CARGO',
      '#152432',
      '#cdf9f2',
      x,
      83.7,
      -154.2,
      11,
      1.65,
      0.17,
    )
    const hull = new T.SphereGeometry(1, 16, 10)
    g.addPart(hull, mat, 0xffffff, x, 70.8, -175, 2.84, 2.31, 7.9)
    g.box(ivory, x, 71.8, -176, 25, 0.54, 3.8)
    g.box(ivory, x, 72.4, -183, 1.25, 4.22, 3.3)
    for (const s of [-1, 1]) {
      g.box(alloy, x + s * 10.3, 72, -176, 2.4, 1.65, 12)
      g.lit(s < 0 ? 0xff5345 : mint, x + s * 11.55, 72, -175, 0.19, 0.22, 3)
      g.box(alloy, x + s * 1.85, 68.8, -175, 0.26, 1.6, 6)
      for (const z of [-181, -171]) {
        g.box(alloy, x + s * 10.3, 73.51, z, 8.6, 0.13, 0.37, 0.6)
        g.box(alloy, x + s * 10.3, 73.51, z, 8.6, 0.13, 0.37, 2.17)
      }
    }
    walls.push([x, 70.6, -175, 5.4, 4.8, 15], [x, 72, -176, 25, 1, 4])
  }
}
