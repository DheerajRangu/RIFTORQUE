import * as T from 'three'
import type { SetPiece } from './streetscape'
import { homes } from './surfaces'
import { facade } from './finishes'

const frame = 0x27333b,
  zinc = 0x859597,
  amber = 0xffbe71
const tyre = new T.TorusGeometry(0.31, 0.105, 7, 16).rotateX(Math.PI / 2)
const rubber = new T.MeshStandardMaterial({ roughness: 0.86 })
const wall = new T.BoxGeometry()
const windows = [0, 0.36].map((offset) => {
  const map = homes.clone()
  map.repeat.set(0.31, 0.4)
  map.offset.set(offset, 0.19 + offset)
  const mat = new T.MeshBasicMaterial({ map })
  facade(mat)
  return mat
})
// Shop equipment stays outside the 7 m racing corridor.
export function upstairs(g: SetPiece, s: number, i: number, z: number, h: number) {
  const x = -240 + s * 5.36
  g.addPart(
    wall,
    windows[(i + (s + 1) / 2) % 2],
    0xffffff,
    x,
    (h + 4.55) / 2,
    z,
    0.09,
    h - 4.55,
    9.91,
  )
  for (let j = 0; j < 3; j++) {
    const y = 5 + j * 3.32
    g.box(frame, x - 0.22 * s, y, z, 0.57, 0.15, 9.86)
    if ((i + j) % 3 === 0) {
      g.box(zinc, x - 0.55 * s, y + 0.92, z, 0.06, 0.068, 8.82)
      for (let k = -4; k <= 4; k++) g.box(frame, x - 0.55 * s, y + 0.46, z + k, 0.063, 0.92, 0.071)
    }
  }
  g.box(zinc, x - 0.19 * s, 6.91, z + 4.53, 0.14, 12.45, 0.14)
  for (let k = 0; k < 3; k++) g.box(frame, x - 0.21 * s, 2 + k * 4, z + 4.53, 0.23, 0.14, 0.23)
  if (i % 3 === 0) {
    g.box(frame, x - 1.08 * s, 6.16, z, 1.94, 3.33, 0.21)
    for (const k of [-1, 1])
      g.lit(i % 2 ? amber : 0x71ddce, x - s * (1.08 + k * 0.79), 6.16, z, 0.055, 3.12, 0.25)
    for (const k of [-1, 0, 1])
      g.box(0xa0bec5, x - s * 1.08, 6.16 + 0.79 * k, z, 1.13, 0.19, 0.24, 0, 0.43)
  }
}
export function workshop(g: SetPiece, s: number, z: number) {
  const accent = s > 0 ? 0xff905e : 0x72f5e2
  const x = (depth: number) => -240 + depth * s
  const angle = (-s * Math.PI) / 2
  g.sign(
    s > 0 ? '虎   /   LANTERN WORKS' : '夜   /   SHIFT 88',
    '#101824',
    s > 0 ? '#ffbe79' : '#8bf8ef',
    x(5.19),
    5.65,
    z,
    9.32,
    1.75,
    0.25,
    angle,
  )
  const back = x(30)
  g.tile(9, back, 2.3, z, 10, 4.6, 1, angle)
  g.sign(
    s > 0 ? 'GLASS TIGERS' : 'NIGHT SHIFT',
    '#12252e',
    '#e2f9ff',
    x(29.28),
    2.78,
    z,
    7.3,
    1.54,
    0.13,
    angle,
  )
  for (const k of [-1, 1]) {
    const side = z + k * 4.15
    for (const d of [8, 15, 22, 28]) {
      g.box(frame, x(d), 2.24, z + k * 4.52, 0.3, 4.4, 0.32)
      g.lit(accent, x(d), 2.32, z + k * 4.3, 0.105, 3.37, 0.085)
      g.box(zinc, x(d), 4.31, z, 0.25, 0.18, 9.07)
    }
    for (let i = 0; i < 3; i++) {
      g.box(i % 2 ? frame : 0x983a2b, x(10.6 + i * 1.18), 0.62, side, 1.13, 1.22, 0.85)
      for (let j = 0; j < 5; j++)
        g.box(zinc, x(10.6 + i * 1.18), 0.26 + j * 0.19, side - k * 0.44, 0.79, 0.045, 0.03)
      for (let j = 0; j < 4; j++)
        g.addPart(tyre, rubber, 0x17191d, x(17 + i * 0.91), 0.16 + j * 0.23, side, 1, 1, 1)
    }
    g.box(zinc, x(11.77), 1.29, side, 3.68, 0.13, 0.95)
    for (let j = 0; j < 6; j++)
      g.box(0xdeb05d, x(21 + j * 0.81), 0.06, z + k * 2.27, 0.38, 0.027, 0.61, 0, 0, 0)
  }
  // Recessed lift and wheel stops.
  for (const side of [-1, 1]) {
    g.box(frame, x(17), 0.054, z + side, 10, 0.08, 0.54)
    g.lit(accent, x(17), 0.1, z + side * 1.32, 10, 0.023, 0.05)
    g.box(0xe4b35e, x(26), 0.16, z + side, 0.52, 0.27, 1.06)
  }
}
export function strip(g: SetPiece) {
  for (const s of [-1, 1]) {
    const x = -240 + s * 3
    for (let j = 0; j < 32; j++) g.box(0xb89e72, x, 0.035, 802.5 + 5 * j, 0.075, 0.019, 3.2)
    for (let i = 0; i < 11; i++) {
      const z = 855 + i * 5
      g.box(frame, x + s * 1.56, 6.8, z, 0.31, 3.19, 0.23, 0, s * 0.63)
      g.lit(s > 0 ? 0xff996e : 0x7cdccb, x + s * 1.51, 6.73, z + 0.135, 0.069, 2.81, 0.043)
      g.box(zinc, x + s * 0.71, 7.82, z, 0.24, 0.23, 5)
    }
  }
  for (const z of [815, 945])
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 2; j++)
        g.box(
          (i + j) % 2 ? 0xdadcd4 : 0x22272a,
          -243.25 + i * 0.5,
          0.039,
          z + j * 0.5,
          0.5,
          0.017,
          0.49,
        )
  g.sign('88   /   NIGHT SHIFT', '#102227', '#94ffe9', -240, 5.44, 835.83, 9.6, 1.8, 0.027, Math.PI)
  g.sign('虎   /   GLASS TIGERS', '#2b1816', '#ffd18f', -240, 5.5, 925.8, 9.6, 1.94, 0.026, Math.PI)
}
