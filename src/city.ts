import { avenue, powerAvenue, rib } from './glass-avenue'
import {upperFloors,lightRooms} from './upper-floors'
import { signature } from './signature-buildings'
import { cladding, plaques } from './architectural-finishes'
import { towerKit } from './tower-kit'
import { recordTower } from './tower-reflection'
import { windows } from './window-light'
import {terraces,reading} from './terraces'
import { fronts, curtain } from './arcade'
import { fittings, fitShapes, spill } from './shop-fit'
import { adrenaline } from './adrenaline'
import { homes, shopWall, palms, towersMap as atlas } from './surfaces'
import { specialBlock, noSpan, localTime, inArcade } from './metro-map'
import { mobile } from './mobile'
import { skins } from './collapse'
import { centralLight, lightFor } from './signals'
import { updateWalkSigns, walkSign } from './kasumi-crossing'
import { terminus, district, lotId, plaza, railId, railZ, tunnelId } from './blocks'
import { destruction, destructionMotion, streets, ruins } from './demolition'
import sakuraUrl from './sakura.webp?inline'
import { foliage, planter } from './greenery'
import { climate } from './climate'
import { glazing, brokenWindows, front, rear, bayWidth } from './frontage'
import { lampLight } from './lamplight'
import { treeMask } from './lighting'
import { intake } from './kerbside'
import { avenueTrees } from './sakura-tree'
import { masonry, kerbStone, paving, treeGrate, facade, displayGlass } from './finishes'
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
for (const detail of [...fronts, curtain]) fitShapes.set(detail.mat, detail.geometry)
const lofts = [0, 1, 2].map((i) => section(homes, 0.086 * i, 0.26 * i, 0.79, 0.418))
lofts.forEach(facade)
const shops = [0, 1, 2, 3].map((i) => section(shopWall, 0.002, (3 - i) / 4 + 0.004, 0.996, 0.242))
// Store marquees, each with a separate wordmark and opening-hour plate.
const marquees = [
  'KASUMI RAMEN',
  'MOKU MART',
  'SORA COFFEE',
  'STUDIO 46',
  'NIGHT NOODLES',
  'TIDAL GOODS',
  'PORT ROAST',
  'ORBITAL',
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
const lamps = lampLight()
fitShapes.set(lamps.mat, lamps.geometry)
const drain = intake()
fitShapes.set(drain.mat, drain.geometry)
const trees = [...avenueTrees(false),...avenueTrees(true)]
treeMask.value = trees[0].mat.map
for (const tree of trees) {
  tree.geometry.setAttribute('leafUV', tree.geometry.getAttribute('uv'))
  fitShapes.set(tree.mat, tree.geometry)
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
  pavingStones = paving(),
  ironGrate = treeGrate(),
  concrete = masonry('#68717c'),
  curb = kerbStone(),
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
const { material: garden, shape: shrub } = planter()
const signaturePalette={...cladding,...plaques,light:gold,leaves:garden,plant:towerKit.chiller,pergola:terraces.garden}
const signatureSurfaces=new Set<T.Material>(Object.values(cladding))
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const tmp = new T.Object3D()
type Entry = { mesh: T.InstancedMesh; used: number; dirty: boolean }
export function city(scene: T.Scene) {
  const batches = new Map<T.Material, Entry>()
  const motion = destructionMotion()
  let key = ''
  let lastGlazing = -1
  const displays: {
    owner: string
    side: number
    pane: number
    index: number
    fit?: T.Material
    slot?: number
  }[] = []
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  function updateGlass() {
    if (lastGlazing === glazing.revision) return
    lastGlazing = glazing.revision
    const mesh = batches.get(shopGlass)?.mesh
    if (!mesh || !brokenWindows.size) return
    for (const { owner, side, pane, index, fit, slot } of displays) {
      if ((brokenWindows.get(owner)?.[side] ?? 0) & (1 << pane)) {
        if (fit && slot !== undefined) {
          const props = batches.get(fit)!.mesh
          props.setMatrixAt(slot, hidden)
          props.instanceMatrix.needsUpdate = true
        }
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
    if (!e || e.mesh.instanceMatrix.count <= e.used) {
      const count = e ? e.mesh.instanceMatrix.count * 2 : 256
      const m: T.InstancedMesh = new T.InstancedMesh(
        mat === haze ||
        mat === blossom ||
        mat === palm ||
        mat === shopGlass ||
        marquees.includes(mat as T.MeshBasicMaterial)
          ? plane
          : mat === garden
            ? shrub
            : (fitShapes.get(mat) ?? cube),
        mat,
        count,
      )
      m.frustumCulled = false
      const trim =
        mat === reading || mat === terraces.garden || mat === terraces.veranda || mat === terraces.street ||
        mat === curtain.mat ||
        fronts.some((f) => mat === f.mat) ||
        (mobile && fittings.some((f) => mat === f.mat))
      if(mat===rib || signatureSurfaces.has(mat) || mat===terraces.garden || mat===terraces.veranda || mat===towerKit.access ||
        mat===towerKit.chiller || mat===towerKit.loggia || towerKit.sunshade.some(shade=>shade===mat))
        m.layers.enable(2)
      if (!trim && mobile && mat instanceof T.MeshBasicMaterial && !mat.transparent) m.layers.enable(5)
      if (
        facades.includes(mat as T.MeshBasicMaterial) ||
        mat === flats ||
        mat === concrete ||
        mat === pavingStones || trees.some((tree) => tree.mat === mat)
      )
        m.layers.enable(2)
      if (facades.includes(mat as T.MeshBasicMaterial) || mat === flats || mat === gold)
        m.layers.enable(4)
      if (
        !trim &&
        mat !== spill &&
        mat !== lamps.mat &&
        mat !== haze &&
        mat !== walk &&
        mat !== concrete &&
        mat !== pavingStones &&
        mat !== curb &&
        mat !== drain.mat
      )
        m.layers.enable(3)
      if (e) {
        m.instanceMatrix.array.set(e.mesh.instanceMatrix.array)
        if (e.mesh.instanceColor) {
          m.setColorAt(0, new T.Color())
          m.instanceColor!.array.set(e.mesh.instanceColor.array)
        }
        scene.remove(e.mesh)
        e.mesh.dispose()
      }
      m.count = e?.mesh.count ?? 0
      e = { mesh: m, used: e?.used ?? 0, dirty: false }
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
    e.dirty = true
    if (e.mesh.count < e.used) e.mesh.count = e.used
  }
  // The deck, rails and canopy all inherit the current tower's demolition transform.
  function skyGarden(
    X: number,
    Z: number,
    y: number,
    width: number,
    depth: number,
    normal: number,
    style: number,
  ) {
    const span = Math.min(20, depth * 0.57)
    const face = X + (normal * width) / 2
    const centre = Z + (style % 2 ? 1 : -1) * depth * 0.105
    const reach = Math.min(2.64, (41.6 - width) / 2)
    const at = (mat: T.Material, x: number, h: number, z: number, w: number, height: number, d: number) =>
      add(mat, face + normal * x, y + h, centre + z, w, height, d)
    at(concrete, reach * 0.46, 0, 0, reach * 1.09, 0.32, span)
    at(metal, reach * 0.46, -0.21, 0, reach, 0.135, span * 0.99)
    at(metal, reach * 0.97, 1.13, 0, 0.065, 0.081, span)
    for (let i = -4; i <= 4; i++) at(metal, reach * 0.97, 0.58, i * span * 0.123, 0.068, 1.12, 0.07)
    for (const end of [-1, 1]) {
      const u = end * span * 0.45
      at(metal, reach * 0.82, 1.92, u, 0.16, 3.85, 0.16)
      at(porcelain, reach * 0.63, 0.47, u * 0.82, reach * 0.48, 0.66, 2.9)
      at(garden, reach * 0.63, 0.99, u * 0.82, reach * 0.48, 0.71, 2.85)
      at(oxide, reach * 0.63, 1.51, u * 0.82, 0.11, 1.61, 0.11)
      for (let j = -1; j <= 1; j++)
        at(
          garden,
          reach * 0.63 + 0.16 * j,
          2.3 + 0.31 * Math.cos(j * 2 + style),
          u * 0.82 + 0.47 * j,
          1.23,
          1.46,
          1.34,
        )
    }
    at(metal, reach * 0.46, 3.88, 0, reach * 1.12, 0.19, span)
    at(gold, reach * 0.76, 3.764, 0, 0.105, 0.047, span * 0.91)
    if (style % 2 === 0) {
      for (let i = 0; i < 6; i++)
        at(oxide, reach * 0.68, 2.01, span * 0.164 + i * 0.166, 0.67, 3.57, 0.07)
    } else {
      for (const k of [-1, 1]) at(porcelain, reach * 0.48, 0.43, 1.17 * k, reach * 0.39, 0.61, 1.78)
    }
  }
  function* block(x: number, z: number, near: boolean): Generator<void, void, unknown> {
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
      try {
        const vacant=plaza(x,z,X,Z)
        recordTower(X,Z,w,d,vacant || ruins.has(lotId(X,Z)) ? 0 : h,type)
        if (vacant) {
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
                  for (let l = -8; l <= 8; l++)
                    add(concrete, px + l * 0.5, y, pz + 1.32, 0.06, 2.42, 0.14)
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
        if (near && !terminus(X, Z)) {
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
        const design=signature(X,Z)
        if(design){
          const full=near && !mobile
          const glass=facades[type]
          if(near)skins.set(lotId(X,Z),{map:glass.map!,repeat:1})
          else add(lofts[1],X,7.1,Z,41.94,13.8,41.94)
          for(const p of design){
            if(!full && p.detail)continue
            const mat=p.finish==='glass'?glass:signaturePalette[p.finish]
            add(mat,X+p.x,p.y,Z+p.z,p.w,p.h,p.d,p.yaw,p.roll)
          }
          continue
        }
        // Roof equipment remains bound to the destructible lot.
        if (Math.abs(X)<64 && Math.abs(Z)<465 && h>36 && !industry && !mall && !beach) {
          const side = Math.sign(X), cx = X + side*w*.13, half = w*.21
          add(metal,cx,h+1.7,Z,half*2,3.4,d*.44)
          add(concrete,cx,h+3.52,Z,half*2+.72,.24,d*.44+.72)
          for (const end of [-1,1]) add(gold,cx,h+3.26,Z+end*d*.222,half*2,.084,.13)
          if(near) for(let i=0;i<4;i++){
            add(concrete,cx-side*(half+.12),h+.68+i*.56,Z,.24,.11,d*.36)
            add(metal,cx-side*(half+2.1),h+.7,Z+(i-1.5)*2.85,2.2,1.4,2.11)
          }
        }
        const close=near && !mobile && Math.hypot(X-centerX*grid,Z-centerZ*grid)<225
        if (mobile && !near) {
          add(industry || mall || beach ? flats : facades[type], X, h / 2, Z, w, h, d)
          add(lofts[1], X, 7.1, Z, 41.94, 13.8, 41.94)
          if (!industry) add(neon[accent], X, h - 0.61, Z, w + 0.57, 0.16, d + 0.57)
          continue
        }
        // Face the projecting bays towards the nearest street. Use the same
        // lot binding as the shell, so no detail remains suspended on failure.
        if (near && !industry && Math.hypot(X - centerX * grid, Z - centerZ * grid) < 205) {
          const side = X - x > 0 ? 1 : -1
          const face = X + side * w * 0.5
          const span = d * 0.82
          const height = h - 14
          if (height > 4) {
            if ((accent + type) % 3 === 0) {
              // Break long office walls with occupied double-aspect lounges.
              for (let y = 19.5; y < h - 4; y += 31.2)
                skyGarden(X, Z, y, w, d, side, accent + Math.round(y / 3.9))
              // Offices with deep aluminium fins and recessed transoms.
              for (let j = -3; j <= 3; j++) {
                const offset = (span * j) / 6
                add(metal, face + side * 0.37, 14 + height / 2, Z + offset, 0.86, height, 0.32)
                add(
                  j === 0 ? gold : porcelain,
                  face + side * 0.82,
                  14 + height / 2,
                  Z + offset,
                  0.095,
                  height,
                  0.15,
                )
              }
              for (let y = 18; y < h; y += 7.8) add(metal, face + side * 0.14, y, Z, 0.46, 0.31, span)
            } else {
              // Staggered terraces, privacy screens, continuous handrails and planted boxes.
              for (let j = 0; j < 6; j++) {
                const y = 15.6 + j * 7.8
                if (y + 3 > h) break
                const z = Z + ((j + type) % 2 ? 1 : -1) * d * 0.14
                const length = d * 0.56
                add(concrete, face + side * 0.91, y, z, 2.19, 0.31, length)
                add(metal, face + side * 1.88, y + 0.65, z, 0.11, 1.08, length)
                add(gold, face + side * 1.88, y + 1.21, z, 0.17, 0.07, length)
                add(metal, face + side * 0.84, y + 1.97, z - length * 0.49, 1.86, 3.92, 0.18)
                add(metal, face + side * 0.84, y + 3.91, z, 1.94, 0.16, length)
                if (j % 2 === 0) {
                  add(porcelain, face + side * 1.47, y + 0.54, z + length * 0.23, 0.67, 0.91, 4.6)
                  for (let k = -1; k <= 1; k++)
                    add(
                      garden,
                      face + side * 1.46,
                      y + 1.18,
                      z + length * 0.23 + k * 1.48,
                      0.89,
                      1.08 + k * 0.25,
                      1.88,
                    )
                }
              }
            }
            // A pair of braced glazed bays facing the cross street. Diagonals
            // terminate on floor lines rather than running through the parapet.
            if (!mall && !beach && type !== 2 && Z !== z) {
              const sign = Math.sign(Z - z),
                south = Z + sign * (d * 0.5 + 0.39)
              const bay = w * 0.21,
                pitch = 7.8
              const levels = Math.min(8, Math.floor((h - 15.6) / pitch))
              for (let row = 0; row < levels; row++) {
                const y = 15.6 + row * pitch
                for (const k of [-1, 1]) {
                  add(metal, X + k * w * 0.31, y + pitch / 2, south, 0.42, pitch, 0.73)
                  add(
                    porcelain,
                    X + k * (w * 0.31 - bay * 0.5),
                    y + pitch / 2,
                    south,
                    0.32,
                    Math.hypot(bay, pitch),
                    0.45,
                    0,
                    (row % 2 ? -k : k) * Math.atan2(bay, pitch),
                  )
                }
                add(metal, X, y, south, w * 0.66, 0.36, 0.87)
              }
            }
            // Lift plant, paired condenser grilles and service runs.
            for (const k of [-1, 1]) {
              const end = Z + d * 0.412 * k
              add(metal, X, h + 0.74, end, w * 0.48, 1.4, d * 0.121)
              for (let j = -1; j <= 1; j++) {
                add(concrete, X + j * w * 0.151, h + 1.49, end, w * 0.133, 0.15, d * 0.096)
                add(metal, X + j * w * 0.151, h + 1.59, end, w * 0.106, 0.06, d * 0.077)
              }
            }
          }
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
          for (let l = 15.6; l < h-.6; l += 3.9) {
            add(concrete, X, l, Z, w + 2, 0.36, d + 2)
            for (const s of [-1, 1]) {
              if(close && l+3.9<h-.4){
                const count=Math.round(w/6)
                for(let bay=0;bay<count;bay++){
                  const at=X+w*((bay+.5)/count-.5)
                  add(towerKit.loggia,at,l,Z+s*d*.5,w/count,1,1,s>0?0:Math.PI)
                }
              }else add(metal,X,l+1.1,Z+s*(d*.5+.84),w,.075,.082)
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
          if(close){
            const front=Z>z?1:-1
            const edge=Z+front*d*.414
            const offset=X+(type-1)*w*.147
            add(terraces.garden,offset,h+.42,edge,1,1,1)
            for(const j of [-1,1]){
              add(garden,offset+j*3.75,h+1.57,edge,2.07,1.08,2.25)
              add(garden,offset+j*3.71,h+2.03,edge,1.14,1.17,1.58)
              add(concrete,X+j*w*.417,h+.72,Z,d*.067,.62,d*.55)
              for(let n=-2;n<=2;n++)
                add(garden,X+j*w*.417,h+1.29,Z+n*d*.104,w*.075,.89+.23*Math.sin(type+n),d*.115)
            }
          }
          for (const s of [-1, 1]) {
            add(concrete, X + s * w * 0.332, h + 6.54, Z, 0.19, 0.91, d * 0.68)
            add(concrete, X, h + 6.54, Z + s * d * 0.332, w * 0.68, 0.91, 0.19)
            add(metal, X + s * w * 0.499, h + 0.89, Z, 0.17, 0.62, d)
            add(metal, X, h + 0.89, Z + s * d * 0.499, w, 0.62, 0.17)
            if(close){
              add(towerKit.chiller,X+s*3.82,h+6.16,Z-2.4,1,1,1,Math.PI*.5)
              if(s===1)add(towerKit.access,X,h+6.16,Z+2.76,1,1,1)
              continue
            }
            add(concrete, X + s * 3.82, h + 6.96, Z - 2.4, 4.2, 1.58, 6)
            for (const n of [-1, 1])
              add(metal, X + s * 3.82, h + 7.81, Z - 2.4 + n * 1.35, 3.6, 0.18, 2.13)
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
          for (const k of [-1, 1]) {
            add(gold, X + k * w * 0.269, h + tier + 8.91, Z, 0.12, 0.12, d * 0.54)
            add(gold, X, h + tier + 8.91, Z + k * d * 0.264, w * 0.54, 0.12, 0.12)
          }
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
        // Each floor shares its 3.9 m datum with the interior shader.
        if(close){
          const kit=towerKit.sunshade[(accent+type)%2]
          const regular=(accent+type)%3===0
          const xSide=X>x?1:-1, zSide=Z>z?1:-1
          const levels=Math.floor((h-.6)/3.9)
          for(let level=4;level<=levels;level++){
            const y=level*3.9
            if(regular || level>15){
              if(!regular || (level-5)%8!==0)
                add(kit,X+xSide*w/2,y,Z,d*.978,1,1,xSide*Math.PI/2)
            }
            if(type!==2 && Z!==z && (level+type)%2===0)
              add(kit,X,y,Z+zSide*d/2,w*.976,1,.88,zSide>0?0:Math.PI)
            if(level%3===0 || type===1)
              add(kit,X,y,Z-zSide*d/2,w*.965,1,.73,zSide<0?0:Math.PI)
          }
          // Split the unbraced return into bays. The offsets stay on the
          // same vertical joints as the shader even on non-integral widths.
          const seed=X*.071+Z*.063
          const bays=Math.round(d/(2.44+1.04*(seed-Math.floor(seed))))
          const rise=h-14
          for(let j=1;j<bays;j++){
            const axis=Z+d*(j/bays-.5)
            const deep=(j+accent)%3===0
            add(deep?porcelain:metal,X-xSide*(w/2+(deep?.27:.095)),14+rise/2,axis,
              deep?.58:.21,rise,deep?.17:.083)
          }
          // Raised mechanical floor, ventilated parapet and service access.
          // The two tall crown variants occupy the centre of their own deck.
          const crown=accent===3 || accent===6
          const roof=h+tier+(crown?8.84:.5)
          const width=w*(crown?.55:.7),depth=d*(crown?.54:.7)
          for(const sign of [-1,1]){
            add(concrete,X+sign*(width*.5-.12),roof+.31,Z,.23,.62,depth)
            add(concrete,X,roof+.31,Z+sign*(depth*.5-.12),width-.46,.62,.23)
            add(metal,X,roof+.66,Z+sign*(depth*.5-.12),width,.096,.3)
            add(metal,X+sign*(width*.5-.12),roof+.66,Z,.3,.096,depth-.6)
          }
          add(towerKit.access,X,roof,Z+depth*.245,1,1,1,accent%2?0:Math.PI)
          for(const s of [-1,1]){
            add(towerKit.chiller,X+s*width*.234,roof,Z-depth*.234,1,1,1,s>0?0:Math.PI)
            for(const offset of [-.16,.16]){
              add(metal,X+s*width*.234+offset,roof+.17,Z+.83,.12,.15,depth*.468)
              add(metal,X+s*width*.117,roof+.17,Z+depth*.234+.83+offset,width*.234,.15,.12)
            }
          }
        }
        if (near && h > 22 && h < 130 && Math.hypot(X - centerX * grid, Z - centerZ * grid) < 170) {
          // A second green roof on wider setback towers, behind the plant rooms.
          if(w>32 && !spire && !terminus(X,Z)){
            const roofZ=Z+(Z>z?1:-1)*d*.413
            const deckY=h+1.36
            add(terraces.garden,X,deckY,roofZ,1,1,1)
            for(const sign of [-1,1]){
              add(garden,X+sign*3.78,deckY+1.14,roofZ,1.82,1.31,2.41)
              add(garden,X+sign*3.46,deckY+1.72,roofZ,1.46,1.37,1.58)
            }
          }
          // Keep the centre clear for mechanical equipment and the lift core.
          const s = X > x ? 1 : -1
          const edge = X + s * w * 0.413
          const deck = h + 1.38
          add(concrete, edge, deck, Z, w * 0.127, 0.21, d * 0.677)
          add(metal, edge + s * w * 0.057, deck + 1.08, Z, 0.076, 0.084, d * 0.673)
          for (let j = -3; j <= 3; j++) {
            add(metal, edge + s * w * 0.057, deck + 0.55, Z + j * d * 0.11, 0.064, 1.07, 0.068)
            if (j === 0) continue
            add(oxide, edge, deck + 0.39, Z + j * d * 0.093, 1.51, 0.62, d * 0.089)
            add(
              garden,
              edge,
              deck + 0.92,
              Z + j * d * 0.093,
              1.64,
              1.19 + 0.41 * Math.sin(j * 7 + accent),
              d * 0.112,
            )
          }
          if (accent % 2) {
            for (const k of [-1, 1])
              add(metal, edge + s * w * 0.046, deck + 1.5, Z + k * d * 0.189, 0.19, 3, 0.21)
            for (let j = -4; j <= 4; j++)
              add(oxide, edge, deck + 3, Z + j * d * 0.049, w * 0.154, 0.129, 0.45)
            add(metal, edge + s * w * 0.046, deck + 2.91, Z, 0.22, 0.21, d * 0.419)
          }
        } else if (near && h > 60 && (accent === 1 || accent === 5)) {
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
            if (near && !close) {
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
      } finally {
        yield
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
      // Set the curb back for the scramble. The corner paving continues
      // the tactile guide to both ramps without covering the metro stairs.
      const corner = Math.abs(x) === 80 && Math.abs(z) === 80 &&
        Math.abs(x + 69 * sn) + Math.abs(z + 69 * cs) < 100
      if (corner) {
        const s = Math.sign(z * sn - x * cs)
        put(curb, -1.62 * s, 0.15, 69, 134.76, 0.3, 0.26)
        if (side % 2 === 0) put(pavingStones, 66 * s, 0.221, 66, 6, 0.044, 6)
        put(concrete, 67.34 * s, 0.094, 69.56, 1.22, 0.062, 3.28, Math.PI / 2, 0.19)
        for (let j = 0; j < 3; j++) {
          put(gold, (66.4 + j * 0.5) * s, 0.25, 68.6, 0.48, 0.026, 0.55)
          for (let r = -1; r <= 1; r++)
            put(concrete, (66.4 + j * 0.5 + r * 0.14) * s, 0.268, 68.6, 0.035, 0.016, 0.4)
        }
      } else put(curb, 0, 0.15, 69, 138, 0.3, 0.26)
      // Drain grates and expansion joints are part of the curb, independent of damage.
      for (let k = -3; k <= 3; k++) {
        const u = k * 18
        put(drain.mat, u, 0, 69.43, 1, 1, 1)
        // The joint at z=19 used to bridge both new station cutouts.
        const throughStairs =
          Math.abs(Math.abs(x + (u - 7) * cs + 66.53 * sn) - 14) < 1 &&
          Math.abs(z + 66.53 * cs - (u - 7) * sn - 18.3) < 2
        if (!throughStairs) put(metal, u - 7, 0.2, 66.53, 0.035, 0.021, 4.73)
      }
      let previousShop = -1
      for (let i = -4; i <= 4; i++) {
        const u = i * 14,
          k = Math.floor(rand() * 8),
          n = industry ? gold : spire ? neon[1] : mall ? neon[5] : beach ? neon[4] : neon[k]
        const center = Math.round(i / 3) * 42
        const X = Math.round(x + center * cs + 42 * sn),
          Z = Math.round(z + 42 * cs - center * sn)
        if (plaza(x, z, X, Z)) continue
        const owner = lotId(X, Z)
        const flagship = Math.abs(X) === 38 && Math.abs(Z) === 38 && Math.abs(i) === 4
        motion.set(owner)
        // Recess the retail image behind actual display panes, lintels and pilasters.
        const outer = 42 + front,
          inner = 42 + rear
        const preferred = (k + (mall ? 1 : beach ? i + 4 : spire ? 3 : 0)) % 4
        const style = industry
          ? -1
          : preferred === previousShop
            ? (preferred + 1 + (k % 3)) % 4
            : preferred
        previousShop = style
        // A station entrance occupies the central 14 m of the avenue side.
        // Leave the paving in place and consume the same seeded sign draws
        // so every other storefront and tree keeps its original position.
        if (terminus(X, Z) && side % 2 === 1 && Math.abs(i) === 3) {
          motion.set()
          put(pavingStones, u, 0.221, 64.9, 14, 0.044, 7.74)
          if (rand() < 0.22) rand()
          yield
          continue
        }
        const skin = industry ? lofts[1] : shops[style]
        const furnished = style >= 0 && Math.hypot(X - centerX * grid, Z - centerZ * grid) < 156
        const detailed=furnished && !flagship && Math.abs(i)<4 &&
          Math.hypot(x+u*cs+64*sn-centerX*grid,z+64*cs-u*sn-centerZ*grid)<(mobile?109:147)
        if(detailed){
          put(terraces.street,u,0,outer,1,1,1)
          put(terraces.posters[style],u+2.43,.95,outer+1.101,.74,1.12,1)
          for(const j of [-1,0,1])
            put(garden,u-5.22+j*.69,.91,outer+.79,.86,.66+.17*Math.cos(j+k),.72)
          // Double-sided blade sign above pedestrian clearance.
          if((i+side)%2===0 && !mall){
            put(metal,u+5.28,3.94,outer+1.21,.094,.083,2.36)
            put(metal,u+5.28,3.21,outer+1.77,.13,1.44,.98)
            for(const j of [-1,1])
              put(terraces.posters[style],u+5.28+j*.071,3.21,outer+1.77,.89,1.34,1,j*Math.PI/2)
          }
        }
        put(skin, u, 2.12, inner, 13.96, 3.82, 0.09)
        if (furnished) {
          windows.add(x+u*cs+outer*sn,z+outer*cs-u*sn,sn,cs,owner,style)
          put(fronts[style].mat, u, 0, outer, 1, 1, 1)
          if (style === 0) put(curtain.mat, u, 0, outer, 1, 1, 1)
          put(
            spill,
            u,
            0.266,
            outer + 2.55,
            14,
            1,
            5.1,
            0,
            0,
            ['#ff974e', '#b4e3ff', '#ffca86', '#c0caff'][style],
          )
          put(metal, u - 6.93, 2.12, outer - 1.1, 0.13, 3.79, 2.2)
          for (const dir of [-1, 1]) {
            put(metal, u + dir * 1.02, 1.84, outer - 0.045, 0.081, 3.23, 0.09)
            put(gold, u + dir * 0.17, 1.52, outer + 0.06, 0.049, 0.71, 0.065)
          }
          put(metal, u, 0.29, outer - 0.02, 13.98, 0.109, 0.12)
        }
        put(metal, u, 4.32, outer - 1.1, 14, 0.36, 2.6)
        put(k % 3 ? gold : white, u, 4.1, outer - 0.91, 11.8, 0.065, 0.24)
        for (let j = -1; j <= 1; j++) {
          const pane = Math.round((u - center) / bayWidth) + 4 + j
          put(shopGlass, u + j * bayWidth, 2.18, outer, bayWidth, 3.96, 1)
          const index = batches.get(shopGlass)!.used - 1
          const fit = furnished && j ? fittings[style].mat : undefined
          if (fit) put(fit, u + j * bayWidth, 0, outer, 1, 1, 1)
          displays.push({
            owner,
            side,
            pane,
            index,
            fit,
            slot: fit ? batches.get(fit)!.used - 1 : undefined,
          })
        }
        if (i % 3 === 1 || i % 3 === -2) {
          put(k % 3 ? concrete : oxide, u + 6.9, 2.3, outer - 1.04, 0.45, 4.58, 2.6)
          put(gold, u + 6.84, 2.67, outer + 0.28, 0.048, 3.24, 0.08)
        }
        put(metal, u, 3.5, outer + 0.11, 14, 0.13, 0.26)
        put(
          marquees[Math.max(0, style) + 4 * ((k + side + Math.abs(i)) % 2)],
          u,
          3.93,
          outer + 0.18,
          6.3,
          0.86,
          1,
        )
        motion.set()
        put(industry ? concrete : pavingStones, u, 0.221, 64.9, 14, 0.044, 7.74)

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
        if(detailed && k%2===0 && (i+side)%2===0){
          put(terraces.garden,u,14.52,62.16,1,1,1)
          for(const j of [-1,1]){
            put(garden,u+j*3.72,15.72,62.16,1.81,1.28,2.41)
            put(garden,u+j*3.42,16.15,62.43,1.16,1.53,1.33)
          }
          put(gold,u,17.15,63.18,7.96,.045,.075)
        }else if (!industry && (k + side) % 2 === 0) {
          put(concrete, u - 2, 14.83, 62.66, 7, 0.74, 1.18)
          for (let j = -2; j <= 2; j++)
            put(garden, u - 2 + j * 1.25, 15.44, 62.77, 1.68, 1.52 + 0.48 * Math.cos(k + j), 1.48)
        }
        // Slatted soffits on the odd bays without a projecting canopy.
        // Keep the street clear below 4.2 m and bind every part to the lot.
        if(detailed && !mall && k%2===1) {
          put(metal,u,4.51,64.47,13.84,.13,2.19)
          for(let j=0;j<9;j++)
            put(style===1?concrete:oxide,u,4.39,63.57+j*.23,13.76,.145,.098)
          for(const j of [-1,1]){
            put(metal,u+j*5.93,4.37,64.52,.12,.21,2.31)
            put(style===1?white:gold,u+j*3.06,4.29,65.23,4.58,.043,.064)
          }
          put(metal,u,4.48,65.57,13.9,.31,.09)
        }
        // Preserve the reading rooms and special station and corner façades.
        const custom=detailed && !mobile && !mall && k%3!==1
        if(custom){
          const use=(side+i+4+Math.abs(x/grid+.5)+Math.abs(z/grid+.5))%3
          upperFloors(put,u,use,shopGlass,garden,31*X+17*Z+i*73+side)
        }else{
          // Split condenser cabinets into service panels, intake grilles and
          // insulated pipe returns on the two upper storeys.
          if(detailed && k%3!==1){
            for(const floor of [1,2]){
              const cx=u+(floor===1?-3.44:4.17), cy=5.85+floor*3.06
              put(metal,cx-.13,cy,64.33,.94,.66,.044)
              for(let l=-4;l<=4;l++)put(concrete,cx-.13,cy+l*.068,64.364,.91,.022,.05)
              put(metal,cx+.47,cy,64.327,.026,.74,.033)
              for(const j of [-1,1]){
                put(metal,cx+j*.48,cy-.444,64.04,.079,.08,.73)
                put(concrete,cx+.76+j*.039,cy-.27,64.07,.043,.68,.051)
                put(concrete,cx+.76+j*.039,cy-.6,63.89,.043,.05,.41)
              }
            }
          }
          // A shallow projecting window bay with blinds, an illuminated ceiling and a desk.
          if (!flagship && !industry && k % 3 === 2) {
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
          const room=detailed && !mall && k%3===1
          if(room){
            const base=k===1?8.17:5.18
            put(reading,u,base,63.71,1,1,1)
            put(shopGlass,u,base+1.5,65.723,10.86,2.81,1)
            put(gold,u,base+2.86,65.63,10.76,.042,.092)
            for(const sign of [-1,1]){
              put(oxide,u+sign*3.71,base+.13,65.94,2.87,.33,.53)
              put(garden,u+sign*3.71,base+.47,65.94,2.98,.69,.57)
            }
          }else if (!flagship && (k + side) % 3 === 0 && !(detailed && k%3===2)) {
            for (const y of [8.08, 11.14]) {
              if(detailed){
                put(terraces.veranda,u,y,65.13,1,1,1)
                for(const j of [-1,1])put(garden,u+j*4.3,y+.86,64.69,2.71,.79,.73)
                put(gold,u,y-.15,65.01,11.93,.04,.069)
              }
              put(concrete, u, y, 64.31, 12.9, 0.28, 1.79)
              put(metal, u, y + 1.03, 65.13, 12.9, 0.095, 0.12)
              for (const b of [-1, 0, 1]) put(metal, u + b * 6.31, y + 0.57, 65.13, 0.1, 0.86, 0.1)
            }
          } else if (!flagship) {
            for (const b of [-1, 0, 1])
              put(k % 2 ? concrete : metal, u + b * 5.7, 9.69, 63.89, 0.29, 9.31, 0.64)
          }
          if (!flagship && k % 3 !== 1) {
            for (let j = 0; j < 3; j++) {
              put(metal, u, 5.21 + j * 3.06, 63.78, 15.63, 0.092, 0.235)
              if (j !== 0)
                put(concrete, u + (j === 1 ? -3.44 : 4.17), 5.85 + j * 3.06, 64.016, 1.38, 0.81, 0.606)
            }
          }
        }
        put(metal, u, 4.7, 63.6, 17.4, 0.4, 1.6)
        put(n, u, 5, 63.79, 15, 0.12, 1.58)
        for (let j = -1; j <= 1; j++) put(j ? gold : n, u + j * 5, 3.44, 63.64, 0.27, 0.16, 0.27)
        if (!industry && !beach && (i % 2 === 0 || rand() < 0.22)) {
          const h = 7 + rand() * 7
          if(custom){
            // Cantilever the sign from the outer pier, clear of the rooms.
            for(const y of [6.65,10.21])put(metal,u+6.6,y,66.27,.118,.12,1.64)
            put(signs[k],u+6.6,8.46,66.95,.29,4.99,1.58)
          }else if (!flagship) {
            put(signs[k], u - 5, 5 + h / 2, 64, h * 0.33, h, 0.48)
            put(signs[(k + 3) % 8], u + 4, 5 + h * 0.49, 65, 0.5, h * 0.95, h * 0.32)
            put(haze, u - 5, 5 + h / 2, 64.4, h * 1.45, h * 1.9, 1, 0, 0, ads[k][0])
          }
        }
        // The eastern gallery already carries the lane lights. Keep the
        // same random draws as uncovered streets when shortening the trees.
        const roadX=x+80*sn
        const underGlass=side%2===1 && roadX/grid%3===1 && roadX<640 &&
          Math.abs(u)<48 && !specialBlock(roadX,z)
        if(underGlass && i%2!==0){
          put(metal,u,.64,66.85,.48,1.28,.47)
          put(white,u,1.18,66.85,.501,.096,.491)
        }else if (i % 2 !== 0) {
          prop(u, 68, 9, 0.33)
          put(metal, u, 4.4, 68, 0.14, 8.8, 0.14)
          put(metal, u, 8.8, 69.65, 0.16, 0.18, 3.45)
          put(white, u, 8.66, 70.9, 0.35, 0.135, 1.5)
          put(lamps.mat, u, 8.58, 70.9, 1, 1, 1)
        } else {
          if (industry) {
            prop(u, 67.5, 2.6, 1.48)
            put(oxide, u, 1.48, 67.5, 4.1, 2.46, 2.07)
            for (let l = -4; l <= 4; l++) put(metal, u + l * 0.46, 1.48, 68.54, 0.08, 2.46, 0.14)
            put(gold, u, 1.9, 68.63, 3.9, 0.14, 0.09)
            continue
          }
          const height = underGlass ? 1.49+rand()*.31 : (beach ? 11 : 6.8) + rand() * 2.7
          const turn = rand() * 1.5
          motion.set()
          put(concrete, u, 0.253, 67.65, 2.88, 0.028, 1.55)
          put(ironGrate, u, 0.278, 67.65, 2.57, 0.025, 1.23)
          prop(u, 67.65, height, 1.03)
          // Sample both tints at every LOD to keep subsequent lots deterministic.
          const tint = () =>
            beach ? '#ffffff' : spire ? '#bbaaff' : rand() > 0.5 ? '#efd6cf' : '#ffcacc'
          const first = tint(),
            second = tint()
          const range = Math.hypot(
            x + u * cs + 67.65 * sn - centerX * grid,
            z + 67.65 * cs - u * sn - centerZ * grid,
          )
          if(underGlass){
            put(cladding.stone,u,.61,67.35,2.42,.72,.94)
            for(let n=-1;n<=1;n++)put(garden,u+n*.76,1.17,67.35,1.03,height*.54,.93)
          }else if (!beach && range < (mobile ? 152 : 220)) {
            const hero = !mobile && Math.abs(x+u*cs+67.65*sn)<48 && Math.abs(z+67.65*cs-u*sn)<48
            put(trees[k % 2+(hero?2:0)].mat, u, height * 0.5 + 0.26, 67.65, height, height, height, hero ? (turn>.75?Math.PI:0) : turn, 0, first)
          } else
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
                angle === turn ? first : second,
              )
        }
        yield
      }
      for (const s of [-1, 1]) {
        prop(s * 68, 68, 6, 0.32)
        put(metal, s * 68, 3.1, 68, 0.19, 6, 0.19)
        put(metal, s * 68, 6, 71, 0.14, 0.14, 6)
        put(metal, s * 68, 5.62, 73, 0.54, 0.82, 2.19)
        const cornerX = x + s * 68 * cs + 68 * sn,
          cornerZ = z + 68 * cs - s * 68 * sn
        const scramble = Math.abs(cornerX) < 15 && Math.abs(cornerZ) < 15
        if (scramble) walkSign(put, metal, s)
        const lights = (scramble ? central : signals)[
          side % 2 === 0 ? 1 : 0
        ]
        lights.forEach((m, k) => put(m, s * 68, 5.59, 73 + (k - 1) * 0.657, 0.566, 0.433, 0.45))
      }
      motion.set()
    }
  }
  const streamProbe = (
    window as Window & {
      __cityStreamProbe?: (cost: number, x: number, z: number) => void
    }
  ).__cityStreamProbe
  let pending: Generator<void, void, unknown> | undefined
  function* buildJunction(
    bx: number,
    bz: number,
    px: number,
    pz: number,
  ): Generator<void, void, unknown> {
    const left = mobile ? -3 : -4,
      right = mobile ? 2 : 3,
      minZ = mobile ? -3 : -5,
      maxZ = mobile ? 2 : 5
    const jobs: { x: number; z: number; near: boolean }[] = []
    for (let i = left; i <= right; i++)
      for (let j = minZ; j <= maxZ; j++) {
        const x = (i + bx + 0.5) * grid,
          z = (j + bz + 0.5) * grid
        if (x < 640 && Math.abs(x) < 2100 && Math.abs(z) < 2100)
          jobs.push({
            x,
            z,
            near: mobile
              ? (i === -1 || i === 0) && (j === -1 || j === 0)
              : (Math.abs(i) <= 1 && Math.abs(j) <= 1) || (x === 560 && Math.abs(j) <= 3),
          })
      }
    jobs.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))
    for (const job of jobs) {
      yield* block(job.x, job.z, job.near)
      yield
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
          yield
        }
    // A covered expressway through the eastern blocks.
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = (bx + i) * grid,
          z = (bz + j + 0.5) * grid
        if (specialBlock(x, z) || x >= 640 || (bx + i) % 3 !== 1) continue
        motion.set(tunnelId(x, z))
        avenue(add,x,z)
        yield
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
          // At Central the paired portal piers in kasumi.ts carry the deck.
          if (x > 639 || (cx === 0 && z === railZ)) continue
          add(concrete, x, 5, z, 1.5, 11, 3.5)
          add(neon[1], x - s * 0.77, 6, z, 0.1, 7, 0.16)
        }
      }
      motion.set()
      yield
    }
  }
  return (px: number, pz: number, warming = false) => {
    if (Math.abs(px) < 250 && Math.abs(pz) < 250) updateWalkSigns()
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
      0.72 + 0.2 * daylight + 0.24 * climate.conditions.value.y + climate.flash.value,
    )
    for (const tree of trees) tree.mat.color.copy(blossom.color)
    haze.opacity = 0.46 - daylight * 0.33
    const open = localTime.hour >= 8 && localTime.hour < 22
    marquees.forEach((m, i) => m.color.setScalar(i % 2 && !open ? 0.12 : 0.91))
    neon.forEach((m, i) => m.color.set(ads[i][0]).multiplyScalar(0.59 - daylight * 0.32))
    signs.forEach((m) => m.color.setScalar(0.83 - daylight * 0.26))
    const exposure = 0.45 + daylight * 0.58 + climate.conditions.value.y * 0.17 + climate.flash.value
    flats.color.setScalar(exposure)
    lofts.forEach((m) => m.color.setScalar(exposure))
    gold.color.set('#ffbc67').multiplyScalar(1 - daylight * 0.64)
    shops.forEach((m, i) => m.color.setScalar(i % 2 && !open ? 0.22 : 1.52 - daylight * 0.86))
    // Dimming affects the reflected city as well as the direct pass.
    const power = adrenaline.grid
    windows.update(daylight,power,open,ruins)
    lamps.power.value = power
    facades.forEach((m) => m.color.setScalar(0.33 + 0.67 * power))
    if (power < 1) {
      for (const row of [marquees, neon, signs, shops, lofts])
        for (const m of row) m.color.multiplyScalar(power)
      gold.color.multiplyScalar(power)
      flats.color.multiplyScalar(power)
    }
    powerAvenue(power,daylight)
    lightRooms(daylight,open,power)
    reading.color.setScalar(power*(open?1.47-daylight*.81:.48))
    terraces.posters.forEach((mat,i)=>mat.color.copy(shops[i].color))
    fronts.forEach(({ mat }, i) => mat.color.copy(shops[i].color).multiplyScalar(1.09))
    curtain.mat.color.copy(shops[0].color)
    spill.uniforms.lightScale.value = power * (0.235 - 0.218 * daylight)
    spill.uniforms.openShop.value = open ? 1 : 0.055
    fittings.forEach(({ mat }, i) => mat.color.copy(shops[i].color))
    const bx = Math.min(5, junction(px, centerX)),
      bz = junction(pz, centerZ)
    // A warp from another district has no overlapping skyline to reuse.
    // Finish that transition before showing the first frame at the destination.
    const warp = Math.abs(bx-centerX)>1 || Math.abs(bz-centerZ)>1
    centerX = bx
    centerZ = bz
    const id = bx + ',' + bz + ',' + destruction.revision
    const bootstrap = !warming && (key === '' || warp)
    if (key !== id) {
      displays.length = 0
      lastGlazing = -1
      windows.clear()
      motion.clear()
      skins.clear()
      key = id
      batches.forEach((e) => {
        e.used = 0
      })
      pending = buildJunction(bx, bz, px, pz)
    }
    if (pending) {
      const deadline = performance.now() + (warming ? 12 : mobile ? 1.5 : 2.5)
      do {
        const started = streamProbe ? performance.now() : 0
        const step = pending.next()
        streamProbe?.(performance.now() - started, px, pz)
        if (step.done) {
          pending = undefined
          break
        }
      } while (bootstrap || performance.now() < deadline)
      // A slice can end inside a block. Publish its changed batches together,
      // keeping the previous skyline in unused slots until the last slice.
      batches.forEach((e) => {
        // Publish newly allocated instances as soon as their transforms exist.
        // Previously a growing batch could be invisible until the last yield.
        e.mesh.count = pending ? Math.max(e.mesh.count,e.used) : e.used
        if (!e.dirty) return
        e.dirty = false
        e.mesh.instanceMatrix.needsUpdate = true
        if (e.mesh.instanceColor) e.mesh.instanceColor.needsUpdate = true
      })
      if (brokenWindows.size) lastGlazing = -1
      updateGlass()
      motion.animate(batches, true)
      return !!pending
    }
    updateGlass()
    motion.animate(batches)
    return false
  }
}
