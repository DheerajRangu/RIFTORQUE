import type { SetPiece } from './streetscape'
import { pad, ridge } from './metro-map'

const steel = 0x374149,
  wood = 0x784f37,
  ivory = 0xe5e1cc,
  red = 0xa83c2a,
  amber = 0xffc879
const half = Math.PI / 2

// Coordinates are surveyed against the entrances, kerbs and bridge decks.
// All parts here are batched with their host district or its near-detail group.
export function nightMarket(g: SetPiece) {
  for (const s of [-1, 1])
    for (let n = 0; n < 7; n++) {
      const z = 937 - 19 * n + (s > 0 ? 5 : 0)
      if (Math.abs(z - (s > 0 ? 915 : 845)) < 8) continue
      const x = -240 + 4.74 * s
      // Split shop curtains, striped awning, service counter and stacked bowls.
      g.box(wood, x, 0.55, z, 1.12, 1.1, 4.2)
      g.box(0xd8ad72, x, 1.13, z, 1.26, 0.09, 4.4)
      for (let j = -4; j <= 4; j++) {
        g.box(
          j % 2 ? ivory : n % 2 ? red : 0x275654,
          x,
          3.08,
          z + 0.5 * j,
          1.69,
          0.075,
          0.49,
          0,
          0.21 * s,
        )
        if (j % 2 === 0)
          g.box(n % 2 ? 0x303c56 : 0xaf4a31, x - 0.65 * s, 2.59, z + j * 0.47, 0.045, 0.64, 0.85)
        if (j % 2 === 0) g.lit(ivory, x - 0.68 * s, 2.6, z + j * 0.47, 0.033, 0.25, 0.072)
        if (j > -3 && j < 3) g.box(ivory, x - 0.22 * s, 1.24, z + j * 0.48, 0.23, 0.12, 0.26)
      }
      g.box(steel, x, 6.15, z, 1.18, 0.97, 2)
      for (let i = -4; i <= 4; i++)
        g.box(0x909792, x - 0.62 * s, 6.15 + 0.09 * i, z, 0.1, 0.033, 1.81)
      g.box(steel, x + 0.25 * s, 5.15, z + 0.85, 0.097, 1.43, 0.09)
      for (const k of [-1, 1]) g.box(wood, x - 0.44 * s, 1.96, z + 2 * k, 0.09, 1.93, 0.09)
    }
  g.sign('炭火   /   YAKI', '#412926', '#ffe4b1', -243.7, 4.03, 934, 2.44, 0.89, 0.16)
  g.sign('麺   /   SOBA', '#1b3943', '#ffdf99', -236.3, 4.03, 927, 2.42, 0.89, 0.16)
}
export function sailClub(g: SetPiece) {
  const names = [
    '波   /   NAMI SUSHI',
    '燈   /   EMBER GRILL',
    '潮   /   BAY CLUB',
    '月   /   LUNA CAFÉ',
  ]
  names.forEach((name, i) => {
    const z = 277 + i * 72,
      accent = [0x265457, 0x98402a, 0x1b4958, 0x804732][i]
    const wall = i % 2 ? wood : steel
    g.box(wall, 666, 0.19, z, 7.5, 0.37, 14)
    g.box(0x192c34, 669.1, 2.25, z, 1, 3.94, 13.7)
    g.box(accent, 666, 4.24, z, 7.88, 0.55, 14.52)
    g.box(ivory, 666, 4.61, z, 8, 0.16, 14.85)
    g.lit(amber, 662.04, 4.05, z, 0.07, 0.08, 14.49)
    g.sign(name, '#142e35', '#ffe8b2', 662, 3.53, z, 9.73, 1.11, 0.16, -half)
    g.sign(name, '#142e35', '#ffe8b2', 666, 3.48, z + 7.1, 7.1, 1.06, 0.15)
    for (const k of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        g.box(wall, 662.65 + 1.62 * j, 2.18, z + k * 6.77, 0.19, 3.86, 0.21)
      g.box(wall, 662.61, 2.18, z + k * 4, 0.19, 3.86, 0.21)
      for (let j = 0; j < 6; j++) g.box(wood, 663.1 + j * 0.38, 1.56, z + k * 6.7, 0.13, 2.36, 0.11)
    }
    g.box(wood, 666.48, 0.91, z, 1.14, 1.19, 11)
    g.box(ivory, 666.48, 1.56, z, 1.36, 0.12, 11.23)
    for (let j = -4; j <= 4; j++) {
      const d = z + j * 1.24
      g.box(steel, 665.24, 0.77, d, 0.09, 0.8, 0.09)
      g.box(accent, 665.24, 1.16, d, 0.54, 0.13, 0.54)
      g.box(wood, 668.48, 2.21, d, 0.55, 0.11, 1.22)
      for (let k = -1; k <= 1; k++)
        g.box(k ? 0x426958 : 0xb47539, 668.35, 2.44, d + k * 0.29, 0.15, 0.37, 0.15)
      g.lit(amber, 668.5, 2.83, d, 0.28, 0.06, 1.22)
      if (j % 2 === 0) {
        g.box(steel, 664, 3.47, d, 0.046, 1.05, 0.046)
        g.lit(i === 1 ? 0xff8751 : amber, 664, 2.74, d, 0.39, 0.55, 0.39)
      }
    }
    if (i === 2) {
      g.box(steel, 666, 4.9, z, 7.46, 0.41, 13.8)
      g.box(0x183749, 666.5, 6.34, z, 5.93, 2.52, 10.4)
      for (let j = -4; j <= 4; j++) {
        g.box(ivory, 663.48, 6.33, z + j * 1.18, 0.15, 2.52, 0.08)
        g.lit(amber, 663.46, 7.4, z + j * 1.18, 0.06, 0.08, 1.06)
      }
      g.box(ivory, 666, 7.78, z, 7.9, 0.29, 12)
      g.lit(amber, 662, 7.72, z, 0.11, 0.1, 11.86)
    }
  })
}
export function platforms(g: SetPiece) {
  for (const s of [-1, 1]) {
    g.box(0x717880, -320, 13.69, -358 + s * 4.25, 76, 0.58, 4.32)
    g.box(steel, -320, 14.5, -358 + s * 6.3, 76, 0.1, 0.1)
    for (let n = -12; n <= 12; n++)
      g.box(steel, -320 + n * 3, 14.23, -358 + s * 6.3, 0.09, 0.62, 0.09)
    const x = -320 + 14 * s
    g.box(steel, x, 3.08, -343, 3.1, 0.18, 10)
    g.box(0x215052, x + s, 1.56, -343, 0.13, 3, 9.5)
    for (let n = -4; n <= 4; n++) {
      g.box(ivory, x + s * 0.88, 1.57, -343 + n, 0.16, 2.89, 0.06)
      g.lit(0xbef6ff, x, 2.94, -343 + n, 0.1, 0.07, 0.87)
    }
    g.box(wood, x, 0.56, -343, 0.65, 0.16, 6)
    for (const j of [-1, 1]) g.box(steel, x, 0.27, -343 + j * 2.7, 0.55, 0.54, 0.17)
    for (let n = 0; n < 11; n++) g.lit(amber, x - s * 2.48, 0.28, -337 - n, 0.18, 0.05, 0.65)
    g.sign(
      s === 1 ? '02   /   BAY' : '01   /   CITY',
      '#152c37',
      '#99f5ef',
      x,
      3.59,
      -338,
      3.89,
      0.89,
      0.16,
    )
    for (let i = 0; i < 20; i++)
      g.box(0xe5ac39, -359 + i * 4, 14, -358 + s * 2.36, 3.84, 0.05, 0.27)
  }
}
export function cargoTerminal(g: SetPiece) {
  for (let b = 0; b < 5; b++) {
    const x = 670 + b * 11.2
    for (let i = 0; i < 12; i++) {
      const z = -61 - i * 25
      g.box((i + b) % 2 ? 0x676a6b : 0x6d6f70, x, -0.012, z, 11.12, 0.093, 24.91)
      g.box(0xdca33d, x - 5.45, 0.045, z, 0.16, 0.025, 24.75)
      if (b !== 2 && b !== 3 && (i + 2 * b) % 4 === 1) g.tile(10, x, 1.45, z, 12, 2.84, 4.8, half)
    }
  }
  for (const z of [-105, -187, -269]) {
    // Lattice masts above the container aprons, with paired floodlight banks.
    for (const s of [-1, 1]) {
      g.box(steel, 663, 7.35, z + s * 0.79, 0.18, 14.7, 0.18)
      for (let i = 0; i < 7; i++) g.box(steel, 663, 1.04 + 2 * i, z, 0.15, 0.1, 2.56, 0, 0, s * 0.9)
    }
    g.box(steel, 663, 14.5, z, 1.1, 2.6, 5)
    for (let n = -2; n <= 2; n++)
      for (const k of [-1, 1])
        g.lit(0xffe9ba, 662.36, 14.5 + k * 0.57, z + n * 0.96, 0.21, 0.86, 0.81)
    for (let n = -6; n <= 6; n++)
      g.box(n % 2 ? 0xe3a530 : steel, 653, 0.62, z + n * 1.44, 0.53, 1.22, 1.43)
  }
  g.sign('貨物   /   GATE 4', '#3b3534', '#ffd981', 656.5, 5.24, -105, 8.9, 1.77, 0.32)
  g.box(steel, 660.4, 2.63, -105, 0.24, 5.26, 0.22)
}
export function mountainPass(g: SetPiece) {
  for (const z of [-1023, -1079, -1136, -1215, -1367, -1480, -1573, -1673, -1744, -1870]) {
    const p = ridge(z),
      q = ridge(z - 16)
    const k = q.x > p.x ? -1 : 1
    for (let n = -1; n <= 1; n++) {
      const at = ridge(z + n * 4),
        x = at.x + k * 10.97
      g.box(steel, x, 1.45 + at.y, z + n * 4, 0.11, 2.9, 0.11)
      g.box(0xe5aa3f, x, 2.29 + at.y, z + n * 4, 1.02, 1.39, 0.12)
      for (const side of [-1, 1])
        g.box(
          0x21272c,
          x,
          2.29 + at.y + side * 0.25,
          z + n * 4 + 0.074,
          0.65,
          0.18,
          0.05,
          0,
          k * side * 0.76,
        )
    }
  }
  const a = ridge(-1005)
  for (const s of [-1, 1]) g.box(steel, a.x + s * 10.89, a.y + 3.8, -1005, 0.28, 7.6, 0.28)
  g.box(steel, a.x, a.y + 7.49, -1005, 22, 0.38, 0.34)
  g.sign('峠道   /   RIDGE  91 m', '#224039', '#ffeace', a.x, a.y + 7.4, -1004.75, 11, 2.48, 0.21)
}
export function controlTower(g: SetPiece) {
  const x = pad.x + 33,
    z = pad.z - 9,
    y = pad.y + 11.72
  g.box(steel, x, y + 6, z, 6, 12, 6)
  for (const s of [-1, 1]) {
    g.box(ivory, x + 3.1 * s, y + 6, z, 1, 12, 2.5)
    g.lit(0x8ed1dc, x + 3.1 * s, y + 6, z + 1.32, 0.16, 11, 0.06)
  }
  for (const h of [12, 16.5]) g.box(ivory, x, y + h, z, 14, 0.67, 12)
  g.box(0x1d4559, x, y + 14, z, 12.85, 4, 10.41)
  for (let k = -3; k <= 3; k++) {
    for (const s of [-1, 1]) {
      g.box(steel, x + 2.1 * k, y + 14, z + 5.23 * s, 0.13, 4.3, 0.16)
      g.box(steel, x + 6.46 * s, y + 14, z + 1.7 * k, 0.13, 4.3, 0.16)
    }
  }
  g.box(steel, x, y + 20, z, 0.21, 7, 0.21)
  g.lit(0xff5248, x, y + 23.6, z, 0.38, 0.43, 0.38)
  for (const s of [-1, 1])
    for (let j = -4; j <= 4; j++)
      g.box(ivory, pad.x + 14.8 * s, pad.y + 0.03, pad.z + 3 * j, 1.65, 0.04, 0.38)
}
export function shrinePath(g: SetPiece) {
  for (const side of [-1, 1]) {
    const z = -696 + side * 10
    g.box(0x526149, -299, 0.16, z, 15, 0.21, 10)
    for (let n = 0; n < 22; n++)
      g.box(0x636658, -306 + n * 0.65, 0.23, z + side * 5 + (n % 2) * 0.09, 0.55, 0.41, 0.53)
    for (let i = 0; i < 6; i++) {
      g.box(wood, -306 + i * 2.6, 0.8, z + 5 * side, 0.17, 1.41, 0.19)
      g.box(wood, -306 + i * 2.6, 1.54, z + 5 * side, 0.29, 0.18, 0.29)
    }
    g.box(wood, -299.5, 1.28, z + 5 * side, 13.12, 0.19, 0.14)
  }
  for (const s of [-1, 1]) {
    const z = -696 + s * 3.93
    for (let n = 0; n < 5; n++) {
      const x = -306 + n * 3
      g.box(0x626462, x, 0.34, z, 0.36, 0.68, 0.36)
      g.box(0x535452, x, 0.7, z, 0.69, 0.14, 0.69)
      g.lit(0xffca87, x, 1.03, z, 0.45, 0.56, 0.45)
      for (const k of [-1, 1]) g.box(wood, x + k * 0.21, 1.03, z, 0.048, 0.6, 0.5)
      for (let j = 0; j < 3; j++)
        g.box(steel, x, 1.38 + 0.1 * j, z, 0.87 - 0.21 * j, 0.115, 0.87 - 0.21 * j)
    }
    for (let j = 0; j < 8; j++) g.box(wood, -304 + 1.5 * j, 0.6, z + s * 0.85, 0.12, 1.2, 0.12)
    for (const y of [0.3, 0.9]) g.box(wood, -298.75, y, z + s * 0.85, 10.6, 0.085, 0.085)
  }
  for (let i = 0; i < 12; i++)
    g.box(i % 2 ? 0x968e82 : 0x89877e, -307 + i * 1.31, 0.17, -696, 1.28, 0.07, 5.48)
  g.sign('神社', '#402019', '#ffdd88', -304.48, 4.68, -696, 1.53, 1.14, 0.15, -half)
}
