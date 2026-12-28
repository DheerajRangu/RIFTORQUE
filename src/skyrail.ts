import * as T from 'three'
import { pavement } from './field'
import { climate } from './climate'
import type { SetPiece, linkWalls } from './streetscape'
import { linkHeight } from './sky-link'

export function flyover(g: SetPiece, walls: typeof linkWalls) {
  const steel = 0x394956
  const road = new T.PlaneGeometry(272, 9.8, 68, 1)
  road.rotateX(-Math.PI / 2)
  const { position, uv } = road.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - 320
    position.setY(i, linkHeight(x) + 0.016)
    uv.setXY(i, x / 12, position.getZ(i) / 12)
  }
  road.computeVertexNormals()
  const surface = new T.MeshStandardMaterial({
    map: pavement,
    bumpMap: pavement,
    bumpScale: 0.038,
    color: 0x51555c,
  })
  const ribbon = new T.Mesh(road, surface)
  ribbon.onBeforeRender = () => {
    surface.roughness = 0.86 - 0.55 * climate.wetness.value
  }
  ribbon.position.set(-320, 0, -320)
  ribbon.layers.enable(3)
  g.add(ribbon)
  for (let x = -454; x < -184; x += 4) {
    const a = linkHeight(x - 2),
      b = linkHeight(x + 2),
      y = (a + b) / 2
    const roll = Math.atan2(b - a, 4),
      len = Math.hypot(4, b - a)
    const slab = (color: number, z: number, dy: number, h: number, d: number) =>
      g.box(color, x, y + dy, z, len + 0.016, h, d, 0, roll)
    slab(0x747980, -320, -0.55, 0.86, 10.2)
    slab(0x35383f, -320, -0.076, 0.16, 9.8)
    slab(0xf3b950, -320, 0.026, 0.018, 0.14)
    // Recess the collision underside to clear the car's rigid, level hitbox on grades.
    walls.push([x, y - 0.77, -320, len, 0.42, 10, 0, roll])
    for (const s of [-1, 1]) {
      const z = -320 + s * 4.95
      slab(steel, z, 0.34, 0.85, 0.43)
      slab(0xc2c8ca, z, 0.82, 0.12, 0.45)
      slab(0xd4d2bc, -320 + s * 4.28, 0.026, 0.018, 0.14)
      walls.push([x, y + 0.26, z, len, 1.2, 0.43, 0, roll])
      g.lit(0xffbf60, x, y + 0.55, z - s * 0.225, 0.44, 0.115, 0.04)
      if (x % 8 === -6) g.lit(0x94eaff, x, y + 0.48, z + s * 0.23, 1.5, 0.09, 0.04)
    }
  }
  for (const x of [-352, -288, -384, -256]) {
    const y = linkHeight(x) - 0.93
    g.box(steel, x, y - 0.2, -320, 2.4, 0.54, 10)
    for (const s of [-1, 1]) {
      g.box(0x848685, x, y / 2, -320 + s * 3, 1.65, y, 1.8)
      walls.push([x, y / 2, -320 + s * 3, 1.65, y, 1.8])
    }
  }
  for (const s of [-1, 1]) {
    const x = -320 + s * 130
    for (const k of [-1, 1]) g.box(steel, x, 2.95, -320 + k * 4.96, 0.22, 5.4, 0.22)
    g.box(steel, x, 5.65, -320, 0.33, 0.32, 10.25)
    g.sign(
      '中央高架   /   S3   ↑',
      '#114945',
      '#eaf8ea',
      x + s * 0.21,
      5.66,
      -320,
      7,
      1.36,
      0.14,
      (s * Math.PI) / 2,
    )
  }
  g.sign('中央駅   /   SKYRAIL CENTRAL', '#162d3e', '#ffdc98', -320, 6.86, -314.78, 12, 0.88, 0.14)
}

export function concourse(g: SetPiece) {
  const steel = 0x263847
  for (const s of [-1, 1]) {
    // Track portals and illuminated platform edges
    const x = -320 + s * 38
    g.box(steel, x, 17.45, -358, 2, 0.9, 9)
    for (const side of [-1, 1]) {
      g.box(steel, x, 14.48, -358 + side * 3.75, 2, 5.6, 0.8)
      g.lit(0x6edcc6, x - s * 1.02, 14.65, -358 + side * 3.75, 0.08, 4.85, 0.14)
    }
    g.box(0xdfb94e, -320, 14.01, -358 + s * 2.42, 74, 0.055, 0.31)
    g.box(steel, -320, 19.99, -358 + s * 5.86, 76, 0.4, 0.4)
    for (let i = -5; i <= 5; i++) {
      const xx = -320 + i * 6
      g.box(steel, xx, 17, -358 + s * 5.86, 0.19, 6, 0.2)
      g.box(steel, xx, 19.16, -358 + s * 4.66, 0.17, 0.18, 3.28, 0, 0, s * 0.66)
      g.lit(0xffeac1, xx, 19.71, -358 + s * 5.86, 5.36, 0.08, 0.21)
      g.box(0x455567, xx, 20.44, -358 + s * 5.52, 5.9, 0.17, 3.9, 0, 0, s * 0.25)
    }
  }
  for (let i = -38; i <= 38; i++) g.box(0x55514d, -320 + i, 11.83, -358, 0.28, 0.28, 2.8)
  g.sign(
    '01   中央線    /    CENTRAL LINE',
    '#122732',
    '#8af7d1',
    -320,
    19.19,
    -351.89,
    13,
    1.5,
    0.13,
  )
}
export function rollingStock(g: SetPiece) {
  for (const s of [-1, 1]) {
    g.box(0x112438, 29.93 * s, 14.88, 0, 0.21, 1.77, 2.82)
    g.box(0x208891, 29.93 * s, 13.68, 0, 0.24, 0.61, 2.89)
    for (const k of [-1, 1]) g.lit(0xfff1c7, 30.07 * s, 13.72, k * 0.94, 0.06, 0.24, 0.69)
    for (let i = -2; i <= 2; i++) {
      g.box(0x222832, i * 12 + s * 3.86, 12.42, 0, 2.8, 0.59, 2.14)
      for (let j = -3; j <= 3; j++)
        g.box(0x414953, i * 12 + j * 0.82, 16.41, s * 0.72, 0.53, 0.08, 0.54)
    }
  }
}
