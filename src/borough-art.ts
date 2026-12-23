import { Field, colony, vergeSite, residence } from './field'
import * as T from 'three'
import { type Borough } from './boroughs'
import type { SetPiece } from './streetscape'
import { bluff } from './ember-terrain'
import rockURL from './ember-rock.webp?inline'
import { mobile } from './mobile'

const drum = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const sphere = new T.SphereGeometry(0.5, 14, 9),
  rock = new T.DodecahedronGeometry(0.5),
  shard = new T.OctahedronGeometry(0.5)
const hoop = new T.TorusGeometry(0.5, 0.025, 6, 32)
const cliffs = [bluff(0), bluff(4), bluff(6)]
const sandstone = new T.TextureLoader().load(rockURL)
sandstone.colorSpace = T.SRGBColorSpace
sandstone.wrapS = sandstone.wrapT = T.RepeatWrapping
const ochre = new T.MeshStandardMaterial({
  map: sandstone,
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.95,
})
const matte = new T.MeshStandardMaterial({ roughness: 0.86 }),
  lamp = new T.MeshBasicMaterial()
const iron = 0x343c47,
  white = 0xd8dce1,
  red = 0xc43923
type Wall = [number, number, number, number, number, number, number?]
export function mixedStreets(g: SetPiece, b: Borough, walls: Wall[]) {
  const { x, z, id } = b,
    ink = parseInt(b.ink.slice(1), 16)
  const field = new Field(g)
  const soil = [
    0, 0x934b2c, 0xc1d8e1, 0x635e48, 0x66725e, 0x435642, 0x38343b, 0x45445c, 0x3a4858, 0x7a8093,
    0xa85333, 0x38405a, 0x22646c, 0x89556a, 0x26263d,
  ][id]
  let seed = id * 10597
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  function form(
    shape: T.BufferGeometry,
    c: number,
    X: number,
    Y: number,
    Z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
    tilt = 0,
  ) {
    g.addPart(shape, lit ? lamp : matte, c, X, Y, Z, w, h, d, 0, tilt)
  }
  function solid(X: number, Z: number, w: number, h: number, d = w) {
    walls.push([X, h / 2, Z, w, h, d])
  }
  function arch(X: number, Z: number, span: number, h: number) {
    for (const k of [-1, 1]) {
      form(drum, red, X + (span * k) / 2, h / 2, Z, 1.55, h, 1.55)
      form(drum, iron, X + (span * k) / 2, 1.3, Z, 1.76, 2.6, 1.76)
      solid(X + (span * k) / 2, Z, 1.55, h)
    }
    g.box(red, X, h - 2.85, Z, span + 4, 1.12, 1.16)
    g.box(red, X, h, Z, span + 7, 1.27, 1.83)
    g.box(iron, X, h + 0.8, Z, span + 9, 0.48, 2.13)
    g.box(iron, X, h - 1.5, Z, 1.8, 2.4, 0.8)
    walls.push([X, h - 2.85, Z, span + 4, 1.12, 1.16])
  }
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const X = x + s * 80,
        Z = z + k * 80
      // All large solids sit well behind the pedestrian path and turning lanes.
      g.box(soil, X, 0.015, Z, 133, 0.31, 133)
      for (let j = 0; j < 40; j++) {
        const xx = X + rand() * 124 - 62,
          zz = Z + rand() * 124 - 62
        form(rock, soil, xx, 0.13, zz, 1 + rand() * 3, 0.2 + rand() * 0.8, 1 + rand() * 3)
      }
      if (id <= 2 || id === 6 || id === 10) {
        for (let j = 0; j < 10; j++) {
          const xx = X + s * (rand() * 42 - 5),
            zz = Z + rand() * 84 - 42,
            h = 17 + rand() * 48,
            r = 19 + rand() * 12
          solid(xx, zz, r * 0.79, h * 0.88)
          if (id === 1 || id === 10) {
            g.addPart(
              cliffs[j % 3],
              ochre,
              j % 2 ? 0xffeed9 : 0xe4c7a3,
              xx,
              0,
              zz,
              r * 0.51,
              h,
              r * 0.51,
              rand() * 0.25,
            )
            const edge = x + s * (23 + rand() * 25)
            g.addPart(cliffs[j % 3], ochre, 0xeac29c, edge, 0, zz, 5 + rand() * 3, 2 + rand() * 5, 7)
            if (id === 1) g.tree(edge - s * 6, 0, zz + 4, 3 + rand() * 5)
          } else {
            form(rock, soil, xx, h * 0.32, zz, r, h, r)
            if (id === 2) form(rock, 0xeaf4ff, xx, h * 0.61, zz, r * 0.83, h * 0.5, r * 0.83)
            if (id === 6) g.lit(0xff6b30, xx, h * 0.26, zz, r + 1, 0.53, 2)
          }
        }
      }
      if ([2, 3, 5].includes(id)) {
        const n = mobile ? 23 : 41
        for (let j = 0; j < n; j++) {
          const xx = x + s * (19 + rand() * (id === 2 ? 34 : 119)),
            zz = Z + rand() * 116 - 58,
            h = (id === 5 ? 27 : 8) + rand() * (id === 5 ? 34 : 13)
          if (id === 5) {
            form(drum, 0x684231, xx, h * 0.28, zz, 2.65, h * 0.6, 2.65)
            solid(xx, zz, 2.2, h * 0.56)
          }
          g.tree(xx, id === 5 ? h * 0.27 : 0, zz, id === 5 ? h * 0.82 : h, id === 3)
          if (id === 2) form(rock, 0xe7f5ff, xx, 0, zz, h * 0.67, h * 0.12, h * 0.71)
        }
      }
      if (id === 3) {
        arch(X, Z, 17, 15)
        for (let l = 0; l < 4; l++) {
          const w = 34 - l * 6
          g.tile(4, X, 4 + l * 6, Z + 25, w * 0.74, 7, w * 0.72)
          g.tile(7, X, 7 + l * 6, Z + 25, w, 1.24, w)
          g.lit(ink, X, 6.3 + l * 6, Z + 25, w - 0.9, 0.22, w - 0.9)
        }
        solid(X, Z + 25, 25, 26)
      }
      if (id === 4) {
        g.box(0x286f77, X, 0.22, Z, 116, 0.14, 103)
        for (let l = -2; l <= 2; l++)
          for (let q = 0; q < 3; q++) {
            const xx = X + s * (q * 27 - 42),
              zz = Z + l * 19,
              h = q === 1 ? 12 + rand() * 19 : 18
            form(drum, 0xbca782, xx, h / 2, zz, 4, h, 4)
            g.box(0xe5cda3, xx, h, zz, 6, 1.7, 6)
            if (q !== 1 && l < 2) g.box(0x9d927c, xx, h + 1, zz + 9.5, 5, 2.9, 20)
            solid(xx, zz, 4, h)
          }
      }
      if (id === 6 || id === 7 || id === 12) {
        for (let j = 0; j < 27; j++) {
          const xx = x + s * (id === 6 ? 34 + rand() * 32 : 29 + rand() * 102),
            zz = Z + rand() * 112 - 56,
            h = 6 + rand() * (id === 7 ? 56 : 19)
          if (id === 12) {
            form(drum, 0x379485, xx, h * 0.44, zz, 0.91, h, 0.91)
            for (let m = 0; m < 6; m++)
              form(
                sphere,
                m % 2 ? 0xf28b79 : 0x3abeb1,
                xx + 3 * Math.sin(m * 2),
                h * 0.94 + 3 * Math.cos(m),
                zz + 2 * Math.cos(m),
                4,
                5.7,
                3,
              )
          } else {
            form(
              shard,
              id === 7 ? (j % 2 ? 0x878bea : 0x7cdded) : 0x382c35,
              xx,
              h * 0.35,
              zz,
              6,
              h,
              7,
              false,
              rand() * 0.41 - 0.2,
            )
            if (id === 7) form(shard, 0x47647d, xx - 0.6, h * 0.3, zz, 4.9, h * 0.57, 5)
          }
          solid(xx, zz, 3, h * 0.71)
        }
      }
      if (id === 8 || id === 14) {
        for (let j = 0; j < 6; j++) {
          const xx = X + s * (Math.floor(j / 3) * 55 - 29),
            zz = Z + ((j % 3) - 1) * 36,
            h = 23 + rand() * 64
          solid(xx, zz, 23, h, 25)
          if (id === 14) {
            residence(field, xx, zz, (-s * Math.PI) / 2, j + 3, h, 23)
          } else {
            form(drum, iron, xx, h * 0.5, zz, 15, h, 15)
            for (let l = 0; l < 7; l++)
              form(drum, l === 6 ? ink : 0xae714e, xx, h - l * 2, zz, 19, 0.86, 19, l === 6)
            g.box(iron, xx, h + 6, zz, 1.1, 13, 1.1)
            form(sphere, ink, xx, h + 13, zz, 2, 2, 2, true)
          }
        }
      }
      if (id === 9 || id === 10) {
        for (let j = -1; j <= 1; j++) {
          colony(field, x, Z + j * 38, 0, s, id === 9, j + 2)
          solid(x + s * 36, Z + j * 38, 16, 9)
        }
      }
      if (id === 11) {
        for (let l = -1; l <= 1; l++) {
          const xx = X - s * 22,
            zz = Z + l * 33
          form(sphere, white, xx, 1, zz, 31, 27, 30)
          form(drum, iron, xx, 3, zz, 31, 4, 31)
          form(drum, ink, xx, 5, zz, 30.2, 0.5, 30.2, true)
          solid(xx, zz, 23, 12)
        }
        {
          form(drum, iron, X + 21 * s, 17, Z, 5, 34, 5)
          form(hoop, ink, X + 21 * s, 47, Z, 55, 55, 55, true)
          solid(X + 21 * s, Z, 5, 34)
        }
      }
      if (id === 13) {
        for (let j = 0; j < 19; j++) {
          const xx = X + rand() * 113 - 57,
            zz = Z + rand() * 110 - 55,
            h = 10 + rand() * 25
          form(drum, white, xx, h * 0.5, zz, 1.25, h, 1.25)
          form(sphere, [0xf48b97, 0x84c6c5, 0xffcd84][j % 3], xx, h, zz, 10, 10, 5)
          form(hoop, white, xx, h, zz, 8, 8, 7, true)
          solid(xx, zz, 1.25, h)
        }
      }
    }
  for (const side of [-1, 1])
    for (const k of [-1, 1]) {
      const offsets = id === 14 ? [39, 80, 121] : [46, 114]
      for (const d of offsets) {
        if (id === 14) {
          residence(
            field,
            x + side * 29,
            z + k * d,
            (-side * Math.PI) / 2,
            d + side,
            21 + (d % 5) * 4,
            16,
          )
          solid(x + side * 29, z + k * d, 16, 21 + (d % 5) * 4)
        } else vergeSite(field, id, x, z + k * d, 0, side, d + side)
      }
    }
  field.build()
  if (id === 3) for (const dz of [-112, -80, -48, 80]) arch(x, z + dz, 33, 16)
  if (id === 1) {
    for (const s of [-1, 1]) {
      g.box(iron, x + s * 20, 9, z - 80, 2, 18, 4)
      solid(x + s * 20, z - 80, 2, 18, 4)
    }
    g.box(iron, x, 18, z - 80, 250, 2, 5)
    walls.push([x, 18, z - 80, 250, 2, 5])
    for (let j = -14; j <= 14; j++) g.box(iron, x + 8 * j, 17, z - 80, 7.8, 0.86, 5.3)
  }
  // Two-sided approach signs, visible from either end of the avenue.
  for (const k of [-1, 1]) {
    const zz = z + 125 * k
    for (const s of [-1, 1]) {
      g.box(iron, x + 15 * s, 5.7, zz, 0.35, 11.4, 0.35)
      solid(x + 15 * s, zz, 0.38, 11)
      g.lit(ink, x + 15 * s, 8.6, zz, 0.44, 2, 0.44)
    }
    g.box(iron, x, 11.4, zz, 30.5, 0.56, 0.41)
    g.sign(b.name.toUpperCase(), '#12242a', b.ink, x, 10.2, zz, 17, 2.64, 0.55, k === 1 ? 0 : Math.PI)
    walls.push([x, 10.2, zz, 30.4, 2.64, 0.55])
    if (k > 0) for (let n = 0; n < 6; n++) g.lit(ink, x, 0.057, z + 80 + (n - 2.5) * 2, 19, 0.018, 0.19)
  }
}
export function freight(g: SetPiece) {
  for (let j = 0; j < 7; j++) {
    const X = -j * 15
    g.tile(10, X, 2.56, 0, 14.5, 3.36, 3.4)
    g.box(iron, X, 0.73, 0, 14.6, 0.69, 3.53)
    for (const s of [-1, 1]) formWheel(X + s * 5)
  }
  function formWheel(X: number) {
    g.addPart(drum, matte, iron, X, 0.37, 0, 1.3, 3.65, 1.3, 0, Math.PI / 2, Math.PI / 2)
  }
  g.box(0xe8aa34, 15, 2, 0, 14.7, 3, 3.61)
  g.box(iron, 16, 3.77, 0, 7, 2, 3.62)
  g.lit(0xffeba2, 22.42, 2.64, 0, 0.16, 0.42, 2.7)
}
