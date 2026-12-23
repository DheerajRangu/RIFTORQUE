import { adrenaline } from './adrenaline'
import { homes, retail, palms, towersMap as atlas } from './surfaces'
import { specialBlock, noSpan, localTime, inArcade } from './metro-map'
import { mobile } from './mobile'
import { skins } from './collapse'
import { centralLight, lightFor } from './signals'
import { terminus, district, lotId, plaza, railId, tunnelId } from './blocks'
import { destruction, destructionMotion, streets } from './demolition'
import sakuraUrl from './sakura.webp?inline'
import { foliage } from './greenery'
import { climate } from './climate'
import { glazing, brokenWindows, front, rear, bayWidth } from './frontage'
import { masonry, facade, displayGlass } from './finishes'
import * as T from 'three'
import { canvas, texture, glow, basic } from './car'

import { grid, towers } from './blocks'
export { grid, lane, edge } from './blocks'
export { district } from './blocks'
let seed = 842
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const loader = new T.TextureLoader()
function section(t: T.Texture, x: number, y: number, w: number, h: number) {
  const map = t.clone()
  map.offset.set(x, y)
  map.repeat.set(w, h)
  // All materials use the same decoded atlas.
  map.needsUpdate = true
  return new T.MeshBasicMaterial({ map })
}
const facades = [0, 1, 2].map((i) => section(atlas, i / 3 + 0.002, 0.002, 0.329, 0.996))
facades.forEach(facade)
const flats = section(homes, 0.002, 0.002, 0.996, 0.996)
facade(flats)
const shopGlass = displayGlass(atlas)
const lofts = [0, 1, 2].map((i) => section(homes, 0.086 * i, 0.26 * i, 0.79, 0.418))
const shops = [0, 1, 2, 3].map((i) => section(retail, 0.002, (3 - i) / 4 + 0.004, 0.996, 0.242))
// Store marquees, each with a separate wordmark and opening-hour plate.
const marquees = [
  'BRINE  /  08',
  'MOKU',
  'SORA COFFEE',
  'NIGHT FERRY',
  'TIDAL GOODS',
  'STUDIO 46',
  'ORBITAL',
  'BLUEFIN',
].map((name, i) => {
  const c = canvas(512, 80)
  c.fillStyle = ['#17222b', '#44292a', '#1c2929', '#182135'][i % 4]
  c.fillRect(0, 0, 512, 80)
  c.fillStyle = i % 3 === 0 ? '#a1ede7' : '#ffdfb4'
  c.fillRect(17, 16, 4, 48)
  c.textBaseline = 'middle'
  c.font = 'bold 40px sans-serif'
  c.fillText(name, 39, 42, 351)
  c.font = 'bold 13px sans-serif'
  c.fillText('HOURS', 428, 30)
  c.fillText(i % 2 ? '08—22' : '24 HR', 428, 51)
  return new T.MeshBasicMaterial({ map: texture(c) })
})
const ads = [
  ['#ff2261', '夜桜', 'SAKURA'],
  ['#22e7ff', '未来', 'MIRAI'],
  ['#ffab38', 'ラーメン', 'RAMEN'],
  ['#fe5aa2', '東京', 'TOKYO'],
  ['#64ffff', '電脳', 'CYBER'],
  ['#ff3623', '焼肉', 'YAKINIKU'],
  ['#bc78ff', 'カラオケ', 'KARAOKE'],
  ['#ff486c', '月光', 'LUNA'],
]
function sign([color, jp, en]: string[], i: number) {
  const c = canvas(256, 768)
  c.fillStyle = '#090e1e'
  c.fillRect(0, 0, 256, 768)
  c.strokeStyle = color
  c.lineWidth = 10
  c.shadowBlur = 22
  c.shadowColor = color
  c.strokeRect(12, 12, 232, 744)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillRect(24, 649, 208, 84)
  c.font = 'bold 34px sans-serif'
  c.fillStyle = '#0b1228'
  c.fillText(en, 128, 694, 200)
  c.fillStyle = i % 2 ? '#ffffff' : color
  c.font = '900 ' + Math.min(170, 508 / jp.length) + 'px sans-serif'
  ;[...jp].forEach((s, k) => {
    for (let j = 0; j < 3; j++) c.fillText(s, 128, 104 + ((k + 0.5) * 532) / jp.length, 207)
  })
  c.fillStyle = color
  c.font = 'bold 49px sans-serif'
  c.fillText('◆', 128, 79)
  return new T.MeshBasicMaterial({ map: texture(c) })
}
const cherries = loader.load(sakuraUrl)
cherries.colorSpace = T.SRGBColorSpace
const blossom = foliage(new T.MeshBasicMaterial({ map: cherries, alphaTest: 0.41, side: T.DoubleSide }))
const palm = foliage(new T.MeshBasicMaterial({ map: palms, alphaTest: 0.4, side: T.DoubleSide }))
const oxide = masonry('#93412a'),
  porcelain = masonry('#dcdfdd')
const signs = ads.map(sign)
const bulbs = ['red', 'amber', 'green'] as const
const signals = [false, true].map(() => bulbs.map(() => basic('#24262a')))
const central = [false, true].map(() => bulbs.map(() => basic('#24262a')))
const metal = new T.MeshStandardMaterial({ color: '#343746', metalness: 0.45, roughness: 0.37 }),
  concrete = masonry('#68717c'),
  curb = masonry('#b2aea7'),
  walk = masonry('#4d525d')
const neon = ads.map((a) => {
  const m = basic(a[0])
  m.color.multiplyScalar(0.71)
  return m
})
const white = basic('#efffff'),
  gold = basic('#ffbc67')
const haze = new T.MeshBasicMaterial({
  map: glow,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
})
const garden = new T.MeshStandardMaterial({ color: 0x41583e, roughness: 0.97 })
const shrub = new T.IcosahedronGeometry(0.5, 1)
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const tmp = new T.Object3D()
type Entry = { mesh: T.InstancedMesh; used: number }
export function city(scene: T.Scene) {
  const batches = new Map<T.Material, Entry>()
  const motion = destructionMotion()
  let key = ''
  let lastGlazing = -1
  const displays: { owner: string; side: number; pane: number; index: number }[] = []
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  function updateGlass() {
    if (lastGlazing === glazing.revision) return
    lastGlazing = glazing.revision
    const mesh = batches.get(shopGlass)?.mesh
    if (!mesh || !brokenWindows.size) return
    for (const { owner, side, pane, index } of displays) {
      if ((brokenWindows.get(owner)?.[side] ?? 0) & (1 << pane)) {
        mesh.setMatrixAt(index, hidden)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  // Center detail on the nearest junction. Keep a buffer at the midpoint
  // so a skid across a boundary doesn't keep regenerating every block.
  let centerX = NaN,
    centerZ = NaN
  function junction(v: number, previous: number) {
    return Math.abs(v - previous * grid) < grid * 0.56 ? previous : Math.round(v / grid)
  }
  function add(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    tint?: string,
  ) {
    let e = batches.get(mat)
    if (!e || e.mesh.count <= e.used) {
      const count = e ? e.mesh.count * 2 : 256
      const m: T.InstancedMesh = new T.InstancedMesh(
        mat === haze ||
        mat === blossom ||
        mat === palm ||
        mat === shopGlass ||
        marquees.includes(mat as T.MeshBasicMaterial)
          ? plane
          : mat === garden
            ? shrub
            : cube,
        mat,
        count,
      )
      m.frustumCulled = false
      if (mobile && mat instanceof T.MeshBasicMaterial && !mat.transparent) m.layers.enable(5)
      if (facades.includes(mat as T.MeshBasicMaterial) || mat === flats || mat === concrete)
        m.layers.enable(2)
      if (facades.includes(mat as T.MeshBasicMaterial) || mat === flats || mat === gold)
        m.layers.enable(4)
      if (mat !== haze && mat !== walk && mat !== concrete && mat !== curb) m.layers.enable(3)
      if (e) {
        m.instanceMatrix.array.set(e.mesh.instanceMatrix.array)
        if (e.mesh.instanceColor) {
          m.setColorAt(0, new T.Color())
          m.instanceColor!.array.set(e.mesh.instanceColor.array)
        }
        scene.remove(e.mesh)
        e.mesh.dispose()
      }
      e = { mesh: m, used: e?.used ?? 0 }
      batches.set(mat, e)
      scene.add(m)
    }
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, d)
    tmp.rotation.set(0, ry, rz)
    tmp.updateMatrix()
    motion.add(mat, e.used)
    e.mesh.setMatrixAt(e.used, tmp.matrix)
    if (tint) e.mesh.setColorAt(e.used, new T.Color(tint))
    e.used++
  }
  function block(x: number, z: number, near: boolean) {
    if (specialBlock(x, z)) return
    seed = (Math.imul(x + 501, 7919) ^ Math.imul(z + 12, 9907)) >>> 0
    add(walk, x, 0.1, z, 138, 0.2, 138)
    const zone = district(x, z)
    const industry = zone === 'FOUNDRY',
      beach = zone === 'SHIOSAI',
      mall = zone === 'AKARI',
      spire = zone === 'HIKARI'
    const cells = towers(x, z)
    for (const { x: X, z: Z, h, w, d, type, tier, accent } of cells) {
      if (plaza(x, z, X, Z)) {
        if (near) {
          for (const side of [-1, 1]) {
            const px = X + side * 11,
              pz = Z + side * 11,
              id = 'yard' + lotId(px, pz)
            streets.set(id, { id, x: px, z: pz, h: industry ? 5 : 9, kind: 'prop', radius: 2.4 })
            motion.set(id)
            if (industry) {
              for (let row = 0; row < 2; row++) {
                const y = 1.55 + row * 2.6
                add(row ? metal : oxide, px, y, pz, 9, 2.58, 2.65)
                for (let l = -8; l <= 8; l++) add(concrete, px + l * 0.5, y, pz + 1.32, 0.06, 2.42, 0.14)
                add(gold, px, y + 0.98, pz + 1.37, 8.85, 0.14, 0.1)
              }
            } else if (mall) {
              for (const s of [-1, 1]) add(oxide, px + s * 2.75, 4, pz, 0.57, 8, 0.57)
              add(oxide, px, 7.7, pz, 9, 0.7, 1.1)
              add(metal, px, 8.2, pz, 10, 0.52, 1.6)
              add(gold, px, 6.2, pz, 7.6, 0.19, 0.6)
              for (let j = -2; j <= 2; j++) add(neon[5], px + j * 1.12, 5.6, pz, 0.54, 0.93, 0.54)
            } else if (beach) {
              for (const a of [0, 1.57]) add(palm, px, 7, pz, 14, 14, 1, a, 0, '#ffffff')
              add(porcelain, px, 0.41, pz, 4.3, 0.55, 4.3)
            } else {
              for (let j = 0; j < 6; j++)
                add(j % 2 ? neon[1] : neon[6], px, 1.1 + j * 1.45, pz, 4, 0.44, 4, j * 0.4)
              add(metal, px, 4, pz, 1.6, 8, 1.6)
            }
          }
        }
        motion.set()
        continue
      }
      motion.set(lotId(X, Z))
      if (near) {
        // Recessed service galleries and mechanical units on the podium.
        // Use the lot's motion binding so these pieces fall with their tower.
        for (const k of [-1, 1]) {
          const at = Z + k * 21.34
          const offset = X + k * (2 + accent * 1.62)
          add(concrete, offset, 9.24, at, 8.7, 0.25, 1.4)
          add(metal, offset, 10.34, at + k * 0.63, 8.68, 0.079, 0.084)
          for (const j of [-1, 0, 1]) {
            add(metal, offset + j * 4.26, 9.78, at + k * 0.63, 0.089, 1.1, 0.092)
            if (j === 0 && type === 1) {
              add(concrete, offset, 9.68, at, 3.08, 0.62, 0.84)
              add(garden, offset, 10.12, at, 3.28, 0.89, 1)
            } else {
              add(porcelain, offset + j * 2.45, 9.84, at, 1.42, 0.94, 0.69)
              add(metal, offset + j * 2.45, 9.84, at + k * 0.36, 1.26, 0.73, 0.04)
            }
          }
          add(metal, offset - 4.18, 9.2, at, 0.126, 9.23, 0.19)
        }
        add(lofts[(type + accent) % 3], X, 9.34, Z, 41.94, 9.32, 41.94)
        add(concrete, X, 2.31, Z, 2 * rear, 4.62, 2 * rear)
        for (let floor = 1; floor <= 3; floor++) add(concrete, X, floor * 4.6, Z, 42, 0.25, 42)
      }
      if (near)
        skins.set(lotId(X, Z), {
          map: (industry || mall || beach ? flats : facades[type]).map!,
          repeat: 1,
        })
      if (terminus(X, Z)) continue
      if (mobile && !near) {
        add(industry || mall || beach ? flats : facades[type], X, h / 2, Z, w, h, d)
        add(lofts[1], X, 7.1, Z, 41.94, 13.8, 41.94)
        if (!industry) add(neon[accent], X, h - 0.61, Z, w + 0.57, 0.16, d + 0.57)
        continue
      }
      if (industry) {
        // Riveted mill shells and striped stacks with obstruction lights.
        add(oxide, X, h / 2, Z, w, h, d)
        add(lofts[0], X, h * 0.57, Z, w + 0.4, h * 0.79, d + 0.4)
        for (const k of [-1, 1]) {
          const sx = X + k * w * 0.26
          add(concrete, sx, h + 5, Z, 3.7, 11, 3.7)
          for (let j = 0; j < 4; j++) add(j % 2 ? oxide : porcelain, sx, h + 11 + j * 3, Z, 3, 3, 3)
          add(neon[0], sx, h + 21, Z, 3.25, 0.36, 3.25)
        }
        for (let j = 0; j < 3; j++) add(metal, X, h - 1 - j * 5, Z, w + 0.95, 0.81, d + 0.95)
        add(gold, X, h - 0.56, Z, w + 1, 0.16, d + 1)
        continue
      }
      if (mall) {
        // Boutique hotels alternate with tiled roofs and glazed music halls.
        const modern = h > 50 || accent === 2 || accent === 4
        const skin = modern ? facades[type] : flats
        add(skin, X, h / 2, Z, w, h, d)
        if (near) skins.set(lotId(X, Z), { map: skin.map!, repeat: 1 })
        if (modern) {
          add(metal, X, h, Z, w + 0.8, 1, d + 0.8)
          add(neon[accent], X, h - 0.61, Z, w + 0.57, 0.16, d + 0.57)
          add(facades[1], X, h + 3, Z, w * 0.7, 6, d * 0.7)
          add(metal, X, h + 6, Z, w * 0.74, 0.62, d * 0.74)
          for (const k of [-1, 1]) {
            add(metal, X + k * w * 0.5, h * 0.5, Z, 1, h, 3)
            add(neon[accent], X + k * (w * 0.5 + 0.55), h * 0.62, Z, 0.12, h * 0.71, 1.6)
            if (near)
              for (let y = 15; y < h - 2; y += 6) {
                add(metal, X, y, Z + k * d * 0.5, w + 0.21, 0.36, 1.46)
                add(gold, X, y - 0.24, Z + k * (d * 0.5 + 0.69), w, 0.065, 0.17)
              }
          }
          continue
        }
        if (near)
          for (const s of [-1, 1]) {
            for (const k of [-1, 1])
              add(oxide, X + s * w * 0.48, h * 0.5, Z + k * d * 0.48, 0.86, h, 0.86)
            for (let y = 15; y < h - 1; y += 4.3) {
              add(metal, X + s * w * 0.5, y, Z, 2, 0.26, d)
              add(oxide, X + s * (w * 0.5 + 0.91), y + 1.1, Z, 0.12, 0.14, d)
            }
          }
        for (let j = 0; j < 3; j++) {
          add(oxide, X, h + j * 3, Z, w + 4 - j * 6, 3, d + 4 - j * 6)
          add(metal, X, h + j * 3 - 1, Z, w + 6 - j * 6, 1, d + 6 - j * 6)
          add(j === 0 ? gold : metal, X, h + j * 3 - 1.5, Z, w + 6 - j * 6, 0.11, d + 6 - j * 6)
        }
        continue
      }
      if (beach) {
        add(flats, X, h / 2, Z, w, h, d)
        for (let l = 14; l < h; l += 4.5) {
          add(concrete, X, l, Z, w + 2, 0.36, d + 2)
          for (const s of [-1, 1]) {
            add(metal, X + s * (w * 0.5 + 0.86), l + 1.1, Z, 0.082, 0.076, d + 1.6)
            if (near)
              for (let n = -2; n <= 2; n++)
                add(metal, X + s * (w * 0.5 + 0.86), l + 0.54, Z + n * d * 0.195, 0.075, 1.12, 0.106)
          }
          add(gold, X, l - 0.27, Z, w + 1.98, 0.085, d + 1.98)
        }
        add(concrete, X, h, Z, w + 2, 0.84, d + 2)
        add(lofts[type], X, h + 3, Z, w * 0.65, 6, d * 0.65)
        add(metal, X, h + 6, Z, w * 0.68, 0.32, d * 0.68)
        for (const s of [-1, 1]) {
          add(concrete, X + s * w * 0.332, h + 6.54, Z, 0.19, 0.91, d * 0.68)
          add(concrete, X, h + 6.54, Z + s * d * 0.332, w * 0.68, 0.91, 0.19)
          add(metal, X + s * w * 0.499, h + 0.89, Z, 0.17, 0.62, d)
          add(metal, X, h + 0.89, Z + s * d * 0.499, w, 0.62, 0.17)
          add(concrete, X + s * 3.82, h + 6.96, Z - 2.4, 4.2, 1.58, 6)
          for (const n of [-1, 1]) add(metal, X + s * 3.82, h + 7.81, Z - 2.4 + n * 1.35, 3.6, 0.18, 2.13)
        }
        add(concrete, X, h + 6.81, Z + 4, w * 0.6, 1.03, 0.83)
        add(metal, X + w * 0.28, h + 8.98, Z + d * 0.27, 0.15, 5.6, 0.15)
        add(neon[0], X + w * 0.28, h + 11.8, Z + d * 0.27, 0.28, 0.37, 0.28)
        continue
      }
      if (spire) {
        for (const k of [-1, 1]) {
          add(neon[1], X + (w * k) / 2, h * 0.5, Z, 0.5, h, 2.4)
          add(neon[6], X, h * 0.5, Z + (d * k) / 2, 2.4, h, 0.5)
        }
        for (let j = 0; j < 4; j++) add(neon[1], X, h - j * 2, Z, w + 0.8, 0.28, d + 0.8)
      }
      const residential = h < 81 && (type === 2 || X > 495 || accent === 3)
      const f = residential ? flats : facades[type],
        n = neon[accent]
      // Setback crowns and alternating stacks of residential balconies.
      if (accent === 3 || accent === 6) {
        add(f, X, h + tier + 4, Z, w * 0.53, 9, d * 0.51)
        add(metal, X, h + tier + 8.5, Z, w * 0.55, 0.68, d * 0.54)
        add(gold, X, h + tier + 8.94, Z, w * 0.54, 0.18, d * 0.52)
      }
      if (near && type === 2 && !residential) {
        for (let y = 15; y < h - 1; y += 4.5)
          for (const side of [-1, 1]) {
            const length = w * 0.56
            add(concrete, X + side * w * 0.14, y, Z + side * d * 0.5, length, 0.24, 2.6)
            add(metal, X + side * w * 0.14, y + 1, Z + side * (d * 0.5 + 1.22), length, 0.098, 0.102)
            for (let j = -1; j <= 1; j++)
              add(
                metal,
                X + side * w * 0.14 + j * length * 0.48,
                y + 0.55,
                Z + side * (d * 0.5 + 1.22),
                0.078,
                1,
                0.1,
              )
          }
      }
      const floors = Math.max(1, Math.round(h / (residential ? 25 : 54))),
        height = h / floors
      if (near) skins.set(lotId(X, Z), { map: f.map!, repeat: floors })
      for (let k = 0; k < floors; k++) {
        add(f, X, (k + 0.5) * height, Z, w, height, d)
        add(metal, X, (k + 1) * height, Z, w + 0.62, 1.04, d + 0.62)
      }
      add(metal, X, h + 0.7, Z, w * 0.95, 1.32, d * 0.95)
      add(n, X, h - 0.68, Z, w + 0.29, 0.21, d + 0.29)
      add(f, X, h + tier / 2, Z, w * 0.68, tier, d * 0.68)
      add(metal, X, h + tier, Z, w * 0.7, 1, d * 0.7)
      add(n, X, h + tier - 0.58, Z, w * 0.69, 0.22, d * 0.69)
      if (near && h > 60 && (accent === 1 || accent === 5)) {
        for (const s of [-1, 1]) {
          add(concrete, X + s * w * 0.415, h + 0.78, Z, 2.95, 1.26, d * 0.75)
          for (let j = -2; j <= 2; j++) {
            add(
              garden,
              X + s * w * 0.415,
              h + 2.43,
              Z + j * d * 0.14,
              3.6,
              2.5 + (j % 2),
              d * 0.19,
              j * 0.3,
            )
          }
        }
      }
      if (h > 85) {
        add(metal, X, h + tier + 5, Z, 0.32, 10, 0.32)
        add(neon[0], X, h + tier + 10, Z, 0.72, 0.76, 0.72)
        add(haze, X, h + tier + 10, Z, 8, 8, 1, 0, 0, '#ff002a')
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const xx = X + (a * w) / 2,
            zz = Z + (b * d) / 2
          add(metal, xx, h / 2, zz, 0.72, h, 0.72)
          if (!residential && type !== 1)
            add(n, xx + a * 0.39, h * 0.6, zz + b * 0.39, 0.17, h * 0.72, 0.17)
          if (near && residential) {
            add(concrete, X + a * w * 0.414, h + 0.6, Z + b * d * 0.414, w * 0.057, 1.4, d * 0.057)
            add(metal, X + a * (w / 2 + 0.02), h * 0.5, Z + b * d * 0.351, 0.185, h, 0.183)
            for (let level = 11; level < h; level += 7)
              add(concrete, X + a * (w / 2 + 0.37), level, Z + b * d * 0.29, 0.8, 0.76, 1.3)
          }
          if (near) {
            add(concrete, X + a * w * 0.172, h + tier + 1.26, Z + b * d * 0.166, w * 0.211, 2, d * 0.21)
            add(metal, X + a * w * 0.172, h + tier + 2.32, Z + b * d * 0.166, w * 0.18, 0.23, d * 0.17)
            for (let level = 17; level < h; level += 13)
              add(
                type === 1 ? gold : metal,
                X + a * w * 0.24,
                level,
                Z + b * (d / 2 + 0.04),
                w * 0.45,
                type === 1 ? 0.11 : 0.37,
                0.42,
              )
          }
        }
    }
    motion.set()
    if (!near) return
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2,
        cs = Math.cos(a),
        sn = Math.sin(a)
      function put(
        mat: T.Material,
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
        turn = 0,
        roll = 0,
        tint?: string,
      ) {
        add(mat, x + u * cs + v * sn, y, z + v * cs - u * sn, w, h, d, a + turn, roll, tint)
      }
      const prop = (u: number, v: number, h: number, radius: number) => {
        const px = Math.round((x + u * cs + v * sn) * 100) / 100,
          pz = Math.round((z + v * cs - u * sn) * 100) / 100
        const id = 'p' + lotId(px, pz)
        streets.set(id, { id, x: px, z: pz, h, radius, kind: 'prop' })
        motion.set(id)
      }
      put(curb, 0, 0.15, 69, 138, 0.3, 0.26)
      // Drain grates and expansion joints are part of the curb, independent of damage.
      for (let k = -3; k <= 3; k++) {
        const u = k * 18
        put(metal, u, 0.036, 69.43, 1.21, 0.062, 0.54)
        for (let j = -3; j <= 3; j++) put(concrete, u + 0.15 * j, 0.079, 69.43, 0.057, 0.033, 0.45)
        put(metal, u - 7, 0.2, 66.53, 0.035, 0.021, 4.73)
      }
      for (let i = -4; i <= 4; i++) {
        const u = i * 14,
          k = Math.floor(rand() * 8),
          n = industry ? gold : spire ? neon[1] : mall ? neon[5] : beach ? neon[4] : neon[k]
        const center = Math.round(i / 3) * 42
        const X = Math.round(x + center * cs + 42 * sn),
          Z = Math.round(z + 42 * cs - center * sn)
        if (plaza(x, z, X, Z)) continue
        const owner = lotId(X, Z)
        motion.set(owner)
        // Recess the retail image behind actual display panes, lintels and pilasters.
        const outer = 42 + front,
          inner = 42 + rear
        const skin = industry
          ? lofts[1]
          : shops[mall ? (k + 1) % 4 : beach ? (i + k + 8) % 4 : spire ? 3 : k % 4]
        put(skin, u, 2.32, inner, 13.96, 4.26, 0.09)
        put(metal, u, 4.32, outer - 1.1, 14, 0.36, 2.6)
        put(k % 3 ? gold : white, u, 4.1, outer - 0.91, 11.8, 0.065, 0.24)
        for (let j = -1; j <= 1; j++) {
          const pane = Math.round((u - center) / bayWidth) + 4 + j
          put(shopGlass, u + j * bayWidth, 2.18, outer, bayWidth, 3.96, 1)
          displays.push({ owner, side, pane, index: batches.get(shopGlass)!.used - 1 })
        }
        if (i % 3 === 1 || i % 3 === -2) {
          put(k % 3 ? concrete : oxide, u + 6.9, 2.3, outer - 1.04, 0.45, 4.58, 2.6)
          put(gold, u + 6.84, 2.67, outer + 0.28, 0.048, 3.24, 0.08)
        }
        put(metal, u, 3.5, outer + 0.11, 14, 0.13, 0.26)
        put(
          marquees[2 * ((k + Math.abs(i) + side) % 4) + (Math.max(0, shops.indexOf(skin)) % 2)],
          u,
          3.93,
          outer + 0.18,
          6.3,
          0.86,
          1,
        )
        motion.set()
        put(concrete, u, 0.221, 64.9, 14, 0.044, 7.74)
        for (let m = 0; m < 6; m++) put(walk, u - 8.4 + m * 2.89, 0.249, 66.1, 0.056, 0.02, 5.24)

        motion.set(owner)
        if (k % 2 === 0) {
          put(metal, u, 4.42, 64.18, 14, 0.138, 1.84)
          put(n, u, 4.34, 65, 14.1, 0.071, 0.13)
          for (const j of [-1, 1]) put(metal, u + j * 6.7, 2.27, 64.93, 0.094, 4.14, 0.113)
        }
        if (i === 2 || i === -2) {
          prop(u + 1, 67.92, 2.8, 2.4)
          put(concrete, u, 0.58, 67.92, 3.54, 0.18, 0.67)
          put(metal, u, 0.95, 68.21, 3.48, 0.64, 0.09)
          for (const s of [-1, 1]) put(metal, u + s * 1.42, 0.42, 67.9, 0.17, 0.48, 0.49)
          put(metal, u + 2.77, 1.46, 67.83, 1.22, 2.45, 0.34)
          put(signs[k], u + 2.77, 1.48, 67.83, 1.07, 2.21, 0.37)
        }
        motion.set(owner)
        if (industry) {
          for (const j of [-1, 1]) put(oxide, u + j * 5.8, 8, 64.12, 0.44, 15, 0.6)
          put(gold, u, 5.5, 64.58, 13.5, 0.27, 0.22)
        }
        if (mall) {
          put(metal, u, 5.8, 64.8, 14.3, 0.56, 3.6)
          for (let l = -3; l <= 3; l++)
            put(l % 2 ? gold : neon[5], u + l * 1.83, 5, 66.3, 0.66, 1.25, 0.66)
        }
        put(haze, u, 4.5, 64.65, 14, 3.5, 1, 0, 0, ads[k][0])
        put(n, u, 4.56, 63.55, 16.5, 0.08, 1.5)
        const upper = k % 3 === 1 ? facades[k % 3] : lofts[k % 3]
        put(upper, u, 9.62, 59.87, 14.04, 9.34, 7.67)
        // Recessed roof parapet and mechanical equipment along the terrace.
        put(concrete, u, 14.77, 63.71, 14, 0.63, 0.21)
        if (k % 2 === 1) {
          put(metal, u + 1.9, 15.08, 62.14, 3.9, 1.1, 1.77)
          for (const j of [-1, 1]) put(concrete, u + 1.9 + j * 0.91, 15.67, 62.14, 1.61, 0.12, 1.41)
        }
        put(concrete, u, 14.34, 59.87, 14.04, 0.36, 7.92)
        if (!industry && (k + side) % 2 === 0) {
          put(concrete, u - 2, 14.83, 62.66, 7, 0.74, 1.18)
          for (let j = -2; j <= 2; j++)
            put(garden, u - 2 + j * 1.25, 15.44, 62.77, 1.68, 1.52 + 0.48 * Math.cos(k + j), 1.48)
        }
        // A shallow projecting window bay with blinds, an illuminated ceiling and a desk.
        if (!industry && k % 3 === 2) {
          put(metal, u, 9.53, 64.04, 8.36, 3.14, 0.71)
          put(lofts[side % 3], u, 9.59, 64.42, 8, 2.66, 0.14)
          put(concrete, u, 8.13, 64.98, 8.4, 0.18, 1.49)
          put(concrete, u, 11.13, 64.98, 8.4, 0.24, 1.49)
          put(gold, u, 10.94, 64.74, 5.73, 0.08, 0.19)
          for (const j of [-2, 2]) {
            put(metal, u + j, 8.78, 65.03, 2.18, 0.16, 0.62)
            put(white, u + j, 9.12, 64.91, 0.61, 0.44, 0.1)
          }
          for (let j = -2; j <= 2; j++) put(metal, u + j * 2.06, 9.61, 65.68, 0.076, 2.86, 0.11)
          put(shopGlass, u, 9.61, 65.71, 8.2, 2.83, 1)
        }
        if ((k + side) % 4 === 0) {
          put(metal, u + 6.41, 7.35, 64.19, 0.176, 14.25, 0.19)
          for (let j = 0; j < 4; j++) put(concrete, u + 6.41, 3.4 * j + 1, 64.18, 0.31, 0.14, 0.32)
        }
        // Window overhangs shade the floors above the street. Project the
        // sills and alternate balconies with vertical precast fins.
        if ((k + side) % 3 === 0) {
          for (const y of [8.08, 11.14]) {
            put(concrete, u, y, 64.31, 12.9, 0.28, 1.79)
            put(metal, u, y + 1.03, 65.13, 12.9, 0.095, 0.12)
            for (const b of [-1, 0, 1]) put(metal, u + b * 6.31, y + 0.57, 65.13, 0.1, 0.86, 0.1)
          }
        } else {
          for (const b of [-1, 0, 1])
            put(k % 2 ? concrete : metal, u + b * 5.7, 9.69, 63.89, 0.29, 9.31, 0.64)
        }
        if (k % 3 !== 1) {
          for (let j = 0; j < 3; j++) {
            put(metal, u, 5.21 + j * 3.06, 63.78, 15.63, 0.092, 0.235)
            if (j !== 0)
              put(concrete, u + (j === 1 ? -3.44 : 4.17), 5.85 + j * 3.06, 64.016, 1.38, 0.81, 0.606)
          }
        }
        put(metal, u, 4.7, 63.6, 17.4, 0.4, 1.6)
        put(n, u, 5, 63.79, 15, 0.12, 1.58)
        for (let j = -1; j <= 1; j++) put(j ? gold : n, u + j * 5, 3.44, 63.64, 0.27, 0.16, 0.27)
        if (!industry && !beach && (i % 2 === 0 || rand() < 0.22)) {
          const h = 7 + rand() * 7
          put(signs[k], u - 5, 5 + h / 2, 64, h * 0.33, h, 0.48)
          put(signs[(k + 3) % 8], u + 4, 5 + h * 0.49, 65, 0.5, h * 0.95, h * 0.32)
          put(haze, u - 5, 5 + h / 2, 64.4, h * 1.45, h * 1.9, 1, 0, 0, ads[k][0])
        }
        if (i % 2 !== 0) {
          prop(u, 68, 9, 0.33)
          put(metal, u, 4.4, 68, 0.14, 8.8, 0.14)
          put(metal, u, 8.8, 69.65, 0.16, 0.18, 3.45)
          put(white, u, 8.66, 70.9, 0.35, 0.135, 1.5)
          put(haze, u, 8.5, 71, 9, 9, 1, Math.PI / 2, 0, '#a6eaff')
        } else {
          if (industry) {
            prop(u, 67.5, 2.6, 1.48)
            put(oxide, u, 1.48, 67.5, 4.1, 2.46, 2.07)
            for (let l = -4; l <= 4; l++) put(metal, u + l * 0.46, 1.48, 68.54, 0.08, 2.46, 0.14)
            put(gold, u, 1.9, 68.63, 3.9, 0.14, 0.09)
            continue
          }
          const height = (beach ? 11 : 6.8) + rand() * 2.7
          const turn = rand() * 1.5
          motion.set()
          put(concrete, u, 0.253, 67.65, 2.88, 0.028, 1.55)
          put(metal, u, 0.278, 67.65, 2.57, 0.025, 1.23)
          prop(u, 67.65, height, 1.03)
          for (const angle of [turn, turn + Math.PI * 0.5])
            put(
              beach ? palm : blossom,
              u,
              height * 0.5 + 0.26,
              67.65,
              height * 1.05,
              height,
              1,
              angle,
              0,
              beach ? '#ffffff' : spire ? '#bbaaff' : rand() > 0.5 ? '#efd6cf' : '#ffcacc',
            )
        }
      }
      for (const s of [-1, 1]) {
        prop(s * 68, 68, 6, 0.32)
        put(metal, s * 68, 3.1, 68, 0.19, 6, 0.19)
        put(metal, s * 68, 6, 71, 0.14, 0.14, 6)
        put(metal, s * 68, 5.62, 73, 0.54, 0.82, 2.19)
        const cornerX = x + s * 68 * cs + 68 * sn,
          cornerZ = z + 68 * cs - s * 68 * sn
        const lights = (Math.abs(cornerX) < 15 && Math.abs(cornerZ) < 15 ? central : signals)[
          side % 2 === 0 ? 1 : 0
        ]
        lights.forEach((m, k) => put(m, s * 68, 5.59, 73 + (k - 1) * 0.657, 0.566, 0.433, 0.45))
      }
      motion.set()
    }
  }
  return (px: number, pz: number) => {
    signals.forEach((bank, index) => {
      const active = lightFor(index === 1)
      bank.forEach((m, j) =>
        m.color.set(active === bulbs[j] ? ['#ff2e17', '#ffad19', '#31ffc1'][j] : '#303140'),
      )
    })
    central.forEach((bank, index) => {
      const active = centralLight(index === 1)
      bank.forEach((m, j) =>
        m.color.set(active === bulbs[j] ? ['#ff2e17', '#ffad19', '#31ffc1'][j] : '#303140'),
      )
    })
    const daylight = climate.conditions.value.x
    blossom.color.setScalar(
      0.43 + 0.4 * daylight + 0.24 * climate.conditions.value.y + climate.flash.value,
    )
    haze.opacity = 0.46 - daylight * 0.33
    const open = localTime.hour >= 8 && localTime.hour < 22
    marquees.forEach((m, i) => m.color.setScalar(i % 2 && !open ? 0.12 : 0.91))
    neon.forEach((m, i) => m.color.set(ads[i][0]).multiplyScalar(0.59 - daylight * 0.32))
    signs.forEach((m) => m.color.setScalar(0.83 - daylight * 0.26))
    const exposure = 0.45 + daylight * 0.58 + climate.conditions.value.y * 0.17 + climate.flash.value
    flats.color.setScalar(exposure)
    lofts.forEach((m) => m.color.setScalar(exposure))
    gold.color.set('#ffbc67').multiplyScalar(1 - daylight * 0.64)
    shops.forEach((m, i) => m.color.setScalar(i % 2 && !open ? 0.14 : 0.8 - daylight * 0.27))
    // Dimming affects the reflected city as well as the direct pass.
    const power = adrenaline.grid
    facades.forEach((m) => m.color.setScalar(0.33 + 0.67 * power))
    if (power < 1) {
      for (const row of [marquees, neon, signs, shops, lofts])
        for (const m of row) m.color.multiplyScalar(power)
      gold.color.multiplyScalar(power)
      flats.color.multiplyScalar(power)
    }
    const bx = Math.min(5, mobile ? junction(px, centerX) : Math.floor(px / grid)),
      bz = mobile ? junction(pz, centerZ) : Math.floor(pz / grid)
    centerX = bx
    centerZ = bz
    const id = bx + ',' + bz + ',' + destruction.revision
    if (key === id) {
      updateGlass()
      motion.animate(batches)
      return
    }
    displays.length = 0
    lastGlazing = -1
    motion.clear()
    skins.clear()
    key = id
    batches.forEach((e) => {
      e.used = 0
      e.mesh.count = e.mesh.instanceMatrix.count
    })
    const left = mobile ? -3 : -4,
      right = mobile ? 2 : 3,
      minZ = mobile ? -3 : -5,
      maxZ = mobile ? 2 : 5
    for (let i = left; i <= right; i++)
      for (let j = minZ; j <= maxZ; j++) {
        const x = (i + bx + 0.5) * grid,
          z = (j + bz + 0.5) * grid
        if (x < 640 && Math.abs(x) < 2100 && Math.abs(z) < 2100)
          block(
            x,
            z,
            mobile
              ? (i === -1 || i === 0) && (j === -1 || j === 0)
              : (Math.abs(i) <= 1 && Math.abs(j) <= 1) || (x === 560 && Math.abs(j) <= 3),
          )
      }
    // Extend the coastline with single-box versions of distant towers.
    if (px > 250)
      for (let i = mobile ? -6 : -9; i <= right; i++)
        for (let j = mobile ? -7 : -11; j <= (mobile ? 6 : 11); j++) {
          if (i >= left && j >= minZ && j <= maxZ) continue
          const x = (i + bx + 0.5) * grid,
            z = (j + bz + 0.5) * grid
          if (x >= 640 || Math.abs(z) > 2100 || Math.hypot(x - px, z - pz) > 1850) continue
          for (const t of towers(x, z)) {
            if (plaza(x, z, t.x, t.z)) continue
            motion.set(lotId(t.x, t.z))
            add(facades[t.type], t.x, t.h / 2, t.z, t.w, t.h, t.d)
          }
          motion.set()
        }
    // A covered expressway through the eastern blocks.
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = (bx + i) * grid,
          z = (bz + j + 0.5) * grid
        if (specialBlock(x, z) || x >= 640 || (bx + i) % 3 !== 1) continue
        motion.set(tunnelId(x, z))
        add(metal, x, 8, z, 23, 1, 90)
        for (const s of [-1, 1]) {
          add(concrete, x + s * 11.45, 4, z, 1, 8, 90)
          add(neon[1], x + s * 10.91, 1, z, 0.1, 0.15, 90)
          add(gold, x + s * 5, 7.44, z, 0.23, 0.12, 90)
          for (let q = -5; q <= 5; q++) add(white, x + s * 10.89, 4, z + q * 8, 0.1, 3, 0.25)
        }
      }
    motion.set()
    for (const s of [-1, 1]) {
      if (s < 0) add(metal, s * 1985, 1, 0, 2, 2, 4000)
      if (s < 0) add(neon[0], s * 1984, 2, 0, 0.21, 0.24, 4000)
      add(metal, -666, 1, s * 1985, 2636, 2, 2)
      add(neon[0], -666, 2, s * 1984, 2636, 0.24, 0.21)
    }
    // Cross-town elevated rail and overhead lighting.
    for (let i = -2; i <= 2; i++) {
      const z = (bz + i) * grid - 38
      for (let j = -5; j <= 5; j++) {
        const cx = (bx + j) * grid
        if (noSpan(cx, z) || inArcade(cx + 75, z) || inArcade(cx - 75, z) || cx > 640 || cx < -1984)
          continue
        motion.set(railId(cx, z))
        const mid = cx === 640 ? 606 : cx,
          len = cx === 640 ? 92 : 160
        add(concrete, mid, 11, z, len, 1.35, 10)
        for (const s of [-1, 1]) {
          add(metal, mid, 12, z + s * 4.9, len, 1.2, 0.24)
          add(neon[1], mid, 11.9, z + s * 5.05, len, 0.19, 0.08)
          add(gold, mid, 10.38, z + s * 4.92, len, 0.09, 0.34)
          const x = cx + s * 11.9
          if (x > 639) continue
          add(concrete, x, 5, z, 1.5, 11, 3.5)
          add(neon[1], x - s * 0.77, 6, z, 0.1, 7, 0.16)
        }
      }
      motion.set()
    }
    batches.forEach((e) => {
      e.mesh.count = e.used
      e.mesh.instanceMatrix.needsUpdate = true
      if (e.mesh.instanceColor) e.mesh.instanceColor.needsUpdate = true
    })
    updateGlass()
    motion.animate(batches, true)
  }
}
