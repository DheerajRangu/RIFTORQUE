import * as T from 'three'
import type { SetPiece, cityWalls } from './streetscape'
import { mobile } from './mobile'

export const depots = [-81, -211, -308]
// Tile a four metre sample. The same mortar, corrosion and scratches control
// colour, microrelief and roughness, including in the mirrored pass.
function finish(brick: boolean) {
  const n = 512,
    paint = new Uint8Array(n * n * 4),
    relief = new Uint8Array(n * n * 4)
  let seed = 871
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const rows = Array.from({ length: 16 * 8 }, () => rand())
  const runs = Array.from({ length: n }, () => rand())
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const row = y >> 5,
        u = (x + 32 * (row % 2)) % 512
      const mortar = brick && (u % 64 < 3 || y % 32 < 3)
      const grain = rand() - 0.5,
        patch =
          Math.sin(x * 0.049 + y * 0.018) +
          Math.sin(x * 0.135 + Math.cos(y * 0.049)) +
          Math.cos(y * 0.074)
      const rust = !brick && patch + grain * 0.47 + runs[x] * 0.54 > 1.58
      const nick =
        !brick &&
        runs[(x + Math.floor(y * 0.13)) % n] > 0.975 &&
        Math.cos(0.085 * y + x * 0.13) > 0.53
      const b = rows[row * 8 + (u >> 6)]
      const tint = mortar
        ? [127, 119, 105]
        : brick
          ? [98 + 62 * b, 55 + 38 * b, 38 + 28 * b]
          : nick
            ? [185, 179, 163]
            : rust
              ? [143, 70, 34]
              : [72, 95, 102]
      const i = 4 * (y * n + x)
      for (let k = 0; k < 3; k++) paint[i + k] = tint[k] + grain * 30 + patch * 4
      paint[i + 3] = 255
      relief[i] = mortar ? 36 : nick ? 73 : rust ? 166 : 128 + grain * 22
      relief[i + 1] = brick ? 209 : rust ? 238 : nick ? 92 : 142 + grain * 55
      relief[i + 2] = brick || rust ? 0 : 206
      relief[i + 3] = 255
    }
  function texture(data: Uint8Array) {
    const t = new T.DataTexture(data, n, n)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.generateMipmaps = true
    t.minFilter = T.LinearMipmapLinearFilter
    t.magFilter = T.LinearFilter
    t.anisotropy = mobile ? 2 : 4
    t.needsUpdate = true
    return t
  }
  const map = texture(paint),
    detail = texture(relief)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({
    map,
    bumpMap: detail,
    bumpScale: 0.035,
    roughnessMap: detail,
    metalnessMap: detail,
    metalness: 1,
  })
}
export function pierSix(g: SetPiece, walls: typeof cityWalls) {
  const brick = finish(true),
    metal = finish(false),
    steel = 0x304048
  function panel(w: number, h: number, d: number) {
    const box = new T.BoxGeometry(w, h, d),
      { uv, position } = box.attributes
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (i < 8 ? position.getZ(i) : position.getX(i)) / 4,
        (i >= 8 && i < 16 ? position.getZ(i) : position.getY(i)) / 4,
      )
    return box
  }
  const shell = panel(8, 9, 27),
    door = panel(0.25, 4.35, 6.4),
    roof = panel(9, 0.44, 28)
  depots.forEach((z, i) => {
    g.addPart(shell, brick, 0xffffff, 658.8, 4.5, z, 1, 1, 1)
    walls.push([658.8, 4.5, z, 8, 9, 27])
    g.addPart(roof, metal, 0xffffff, 658.8, 9, z, 1, 1, 1)
    for (const offset of [-9, 0, 9]) {
      const p = z + offset
      g.addPart(door, metal, 0xffffff, 654.73, 2.22, p, 1, 1, 1)
      for (let j = 0; j < 20; j++) g.box(steel, 654.575, 0.2 + j * 0.21, p, 0.07, 0.045, 6.34)
      g.box(steel, 654.18, 4.72, p, 1.68, 0.16, 7.7)
      g.lit(0xffd09a, 653.55, 4.6, p, 0.14, 0.08, 4.2)
      g.box(0x17232b, 654.7, 6.25, p, 0.27, 1.72, 7.72)
      for (let j = -5; j <= 5; j++)
        for (let k of [-1, 1]) {
          const value = (j * 3 + i + offset + k + 35) % 7
          g.lit(
            value < 2 ? 0x34454f : value < 4 ? 0xbc9065 : 0x719099,
            654.54,
            6.25 + k * 0.39,
            p + j * 0.68,
            0.07,
            0.69,
            0.6,
          )
        }
      for (const s of [-1, 1]) {
        g.box(steel, 654.5, 4.37, p + s * 3.82, 0.4, 8.7, 0.33)
        for (let j = 0; j < 7; j++)
          g.box(j % 2 ? steel : 0xe4ab49, 653.72, 0.12 + j * 0.22, p + s * 3.35, 0.28, 0.22, 0.28)
      }
    }
    g.sign(
      ['冷蔵   /   COLD STORE', '輸出   /   EXPORT', '整備   /   SERVICE'][i],
      '#182938',
      '#ffd9a0',
      654.48,
      8,
      z,
      10,
      1.36,
      0.15,
      -Math.PI / 2,
    )
    for (let j = -6; j <= 6; j++) {
      g.box(steel, 658.8, 9.85, z + j * 2, 0.1, 1.38, 0.1)
      g.box(steel, 658.8, 10.46, z + j * 2, 0.09, 0.09, 2)
    }
  })
  // Leave the three crane travel envelopes and the cross aisles open.
  const crate = panel(2.52, 2.58, 11.92)
  const colors = [0xa95e38, 0x508493, 0xb0ada1, 0x70463e, 0xbc812e]
  for (let row = 0; row < 12; row++) {
    const z = -61 - 25 * row
    if ([-30, -157, -282].some((center) => Math.abs(z - center) < 19)) continue
    for (let j = 0; j < 9; j++) {
      if ((row + j * 3) % 7 === 0) continue
      const x = 675.8 + j * 4.1,
        count = 1 + ((row * 5 + j * 7) % 4)
      walls.push([x, count * 1.31, z, 2.6, count * 2.62, 12])
      for (let k = 0; k < count; k++) {
        const y = 1.34 + k * 2.62,
          color = colors[(row + 2 * j + 3 * k) % colors.length]
        g.addPart(crate, metal, 0xffffff, x, y, z, 1, 1, 1)
        for (const side of [-1, 1]) {
          for (let n = -8; n <= 8; n++)
            g.box(color, x + side * 1.27, y, z + n * 0.681, 0.08, 2.39, 0.57)
          g.box(color, x, y, z + side * 5.98, 2.47, 2.44, 0.1)
          for (const lock of [-1, 1])
            g.box(0x95938b, x + 0.64 * lock, y, z + side * 6.05, 0.057, 2.37, 0.06)
        }
      }
    }
  }
  // Lashing bars, hatch rims, navigation lights and bridge windows.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const p = -221 + j * 12.64
      g.box(steel, 821 + s * 15, -4.9, p, 1.6, 0.5, 12.5)
      for (let k = -4; k <= 4; k++) {
        g.box(steel, 821 + s * 15.65, -4.12, p + 1.35 * k, 0.08, 1.2, 0.08)
        g.box(0xada38d, 821 + s * 15.65, -3.56, p + 1.35 * k, 0.08, 0.08, 1.36)
      }
    }
    for (let j = -6; j <= 6; j++)
      g.lit(j % 4 ? 0xffcf8c : 0x658998, 821 + s * 13.15, 9.28, -235 + j * 1.31, 0.1, 0.86, 1.09)
    g.lit(s < 0 ? 0xf84729 : 0x4dffc3, 821 + s * 13.26, 10.81, -226, 0.3, 0.33, 0.3)
  }
  g.box(steel, 821, 20, -237, 7.2, 1.38, 6.15)
  g.box(steel, 821, 16, -229, 0.23, 11, 0.23)
  g.box(steel, 821, 20, -229, 9, 0.24, 0.23)
  g.lit(0xff5a43, 821, 21.65, -229, 0.27, 0.34, 0.27)
}
