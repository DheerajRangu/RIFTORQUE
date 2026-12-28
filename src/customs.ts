import type { SetPiece } from './streetscape'

// Quay-side weighbridge, customs booths and the glazed dispatch gallery.
// The three lanes lead north into the container yard, behind the coastal barrier.
export function customs(
  g: SetPiece,
  walls: [number, number, number, number, number, number, number?][],
) {
  const frame = 0x25323c,
    trim = 0xb3c1c2,
    rust = 0xa9492f,
    amber = 0xf6ae40
  const warm = 0xffd796,
    glass = 0x203744
  function solid(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box(c, x, y, z, w, h, d)
    walls.push([x, y, z, w, h, d])
  }
  solid(0x615d58, 666, -8, -13, 28, 16, 69)
  // Continue the apron under the whole first hoist. The seaward side
  // connects to the return lane instead of ending in open water.
  solid(0x615d58, 704, -8, -13, 48, 16, 69)
  for (let j = 0; j < 13; j++) {
    const x = 655 + j * 5.8
    g.box(frame, x, -7.9, 21.58, 0.9, 15.78, 0.32)
    g.box(trim, x, 0.57, 21, 0.13, 1.14, 0.13)
    g.box(j % 2 ? amber : frame, x, 0.21, 20.77, 5.76, 0.42, 0.43)
    if (j % 3 === 1) g.lit(warm, x, 1.21, 21, 0.22, 0.15, 0.22)
  }
  for (const h of [0.61, 1.07]) g.box(trim, 690, h, 21, 70, 0.07, 0.07)
  for (let i = 0; i < 8; i++) {
    const z = 9 - i * 7
    g.box(0xd9b463, 721, 0.021, z, 0.12, 0.026, 3.6)
    g.box(0x393c41, 683, 0.012, z, 0.032, 0.021, 6.9)
  }
  g.box(0xd9b463, 694, 0.023, 13.5, 60, 0.03, 0.14)
  for (const x of [655, 662, 669, 676]) {
    g.box(0xb5af99, x, 0.13, -7, 1.75, 0.26, 22)
    for (const z of [-14, -1]) {
      solid(frame, x, 3.5, z, 0.51, 7, 0.52)
      g.box(trim, x, 4.8, z + 0.28, 0.26, 3.86, 0.06)
      for (let i = 0; i < 5; i++)
        g.box(i % 2 ? frame : amber, x, 0.51 + i * 0.32, z, 0.68, 0.32, 0.69)
      for (const s of [-1, 1]) g.box(frame, x + s * 0.84, 5.56, z, 0.21, 2.67, 0.22, 0, -s * 0.76)
    }
    solid(rust, x, 1.61, -7, 1.68, 2.71, 4.4)
    g.box(glass, x, 2.05, -7, 1.73, 1.26, 4.45)
    g.box(trim, x, 2.88, -7, 2, 0.18, 4.82)
    g.lit(warm, x, 2.71, -4.76, 1.41, 0.07, 0.04)
    g.box(frame, x, 1.46, 2.3, 0.22, 2.8, 0.24)
    for (let k = 0; k < 3; k++)
      g.box(k === 1 ? 0xebd8ac : rust, x, 0.5 + k * 0.31, 2.3, 0.33, 0.29, 0.36)
  }
  for (let i = 0; i < 3; i++) {
    const x = 658.5 + i * 7
    const clear = i === 1
    for (const s of [-1, 1]) g.box(0xd9b463, x + s * 2.54, 0.023, -9, 0.13, 0.03, 59)
    for (let j = 0; j < 5; j++) g.box(0xcac8b9, x, 0.026, 4 + j * 3.6, 0.11, 0.03, 2.17)
    g.box(frame, x, 5.81, 0.78, 2.3, 0.88, 0.35)
    g.lit(clear ? 0x55ebbb : 0xff5135, x, 5.82, 0.97, 1.22, 0.19, 0.08)
    for (const z of [-3, -10]) g.lit(warm, x, 6.42, z, 0.34, 0.1, 3.6)
    if (!clear)
      for (let j = 0; j < 9; j++)
        g.box(j % 2 ? 0xe1e2d6 : rust, x + (j - 4) * 0.59, 1.08, 0, 0.59, 0.19, 0.13)
  }
  solid(frame, 665.5, 6.82, -7, 25.6, 0.68, 16.5)
  g.lit(warm, 665.5, 6.87, 1.29, 25.2, 0.12, 0.06)
  g.box(rust, 665.5, 7.34, -7, 25.8, 0.43, 16.7)
  solid(frame, 665.5, 9.1, -6, 23, 3.22, 11)
  // Equipment, partitions and light strips are recessed between the mullions.
  for (let i = 0; i < 12; i++) {
    const x = 655.05 + i * 1.9
    g.box(glass, x, 9.48, -0.45, 1.88, 2.13, 0.19)
    g.box(trim, x - 0.91, 9.48, -0.15, 0.102, 2.34, 0.45)
    if (i % 4 !== 1) {
      g.lit(i % 3 ? 0xffe2af : 0xb5e3ec, x, 10.19, -0.32, 1.66, 0.113, 0.05)
      g.box(0x715843, x, 8.7, -0.23, 1.61, 0.49, 0.24)
      g.lit(0x78a5ac, x + 0.24, 9.15, -0.14, 0.63, 0.38, 0.09)
    }
  }
  g.box(trim, 665.5, 10.85, -6, 24.16, 0.34, 12.7)
  for (const s of [-1, 1]) {
    g.box(glass, 665.5 + s * 11.55, 9.49, -6, 0.18, 2, 10.9)
    for (let i = 0; i < 7; i++) g.box(trim, 665.5 + s * 11.67, 9.49, -1 - i * 1.68, 0.18, 2.2, 0.14)
    g.lit(warm, 665.5 + s * 11.66, 10.4, -6, 0.08, 0.11, 10.8)
    g.box(frame, 665.5 + s * 9, 11.58, -7, 3.19, 1.13, 5)
    for (let j = 0; j < 4; j++) g.box(trim, 665.5 + s * 9, 11.29 + 0.21 * j, -4.47, 3, 0.07, 0.08)
  }
  for (const h of [11.34, 12.06]) g.box(frame, 665.5, h, 0.23, 24, 0.069, 0.069)
  for (let i = 0; i <= 12; i++) g.box(frame, 653.5 + i * 2, 11.5, 0.23, 0.071, 1.22, 0.071)
  g.box(frame, 673, 15, -6, 0.18, 8, 0.18)
  for (const h of [14, 16.3, 17.8]) g.box(trim, 673, h, -6, 2.47, 0.103, 0.1)
  g.lit(0xff4531, 673, 19, -6, 0.26, 0.36, 0.26)
  g.sign('潮彩港   /   TIDEWAY', '#172d36', '#ffdda3', 665.5, 7.89, 1.44, 19, 1.87, 0.19)
  g.sign('検査   04', '#82321e', '#fff0cd', 653.88, 6.51, -7, 10, 2.14, 0.17, -Math.PI / 2)
  // Short safety fence, leaving the loading lanes and the boulevard clear.
  for (let j = 0; j <= 13; j++) g.box(frame, 653, 1.15, 19 - 5 * j, 0.12, 2.31, 0.14)
  for (const h of [0.43, 1.23, 2.23]) g.box(trim, 653, h, -13.5, 0.073, 0.09, 65)
}
