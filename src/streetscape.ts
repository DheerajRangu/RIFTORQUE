import {lanternStreet,machiya} from './old-town'
import {airfield} from './airfield'
import {highlands,mountainClock} from './highlands'
import {eastEdge} from './metro-map'
import { pierSix,depots } from './pier-six'
import { flyover, concourse, rollingStock } from './skyrail'
import { shuttleX } from './sky-link'
import {upstairs, workshop, strip} from './akari'
import {fleet} from './marina-fleet'
import { customs } from './customs'
import { serviceVehicle } from './transit'
import { dropped, travel } from './quay'
import { entrances } from './kasumi-station'
import { nightMarket, sailClub, platforms, cargoTerminal, mountainPass, controlTower, shrinePath } from './district-details'
import * as T from 'three'
import { boroughs } from './boroughs'
import { mixedStreets, freight } from './borough-art'
import { canvas, texture } from './car'
import { townMap } from './surfaces'
import { mobile } from './mobile'
import { climate } from './climate'
import { mountainLine, ridge, pad, localTime } from './metro-map'
import { brokenSpans, railId } from './blocks'
import { gantries } from './bay'
import { foliage } from './greenery'
import pineUrl from './matsu.webp?inline'
import sakuraUrl from './sakura.webp?inline'

const iron = 0x30363d,
  sandstone = 0xd5c3a7,
  blue = 0x277681,
  gold = 0xffcc76,
  white = 0xe5e2d9,
  wood = 0x654135,
  rust = 0xac4125
const sides = new T.BoxGeometry(),
  round = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  leaf = new T.IcosahedronGeometry(0.5, 1)
const paint = new T.MeshStandardMaterial({ roughness: 0.69 }),
  light = new T.MeshBasicMaterial()
const storefront = new T.MeshBasicMaterial({ map: townMap })
const bloom = new T.TextureLoader().load(sakuraUrl)
bloom.colorSpace = T.SRGBColorSpace
const cherry = foliage(new T.MeshBasicMaterial({ map: bloom, side: T.DoubleSide, alphaTest: 0.44 }))
const leaves = new T.TextureLoader().load(pineUrl)
leaves.colorSpace = T.SRGBColorSpace
const pine = foliage(new T.MeshBasicMaterial({ map: leaves, side: T.DoubleSide, alphaTest: 0.48 }))
const plane = new T.PlaneGeometry()
const skin = Array.from({ length: 16 }, (_, i) => {
  const g = sides.clone(),
    uv = g.attributes.uv
  for (let j = 0; j < uv.count; j++)
    uv.setXY(
      j,
      ((i % 4) + 0.023 + 0.954 * uv.getX(j)) / 4,
      (3 - Math.floor(i / 4) + 0.025 + 0.95 * uv.getY(j)) / 4,
    )
  return g
})
type Box = [number, number, number, number, number, number, number?]
export const cityWalls: Box[] = []
export const linkWalls: [...Box, number?][] = []
// Static details share instanced geometry. Each district can be culled as a unit.
export class SetPiece extends T.Group {
  private parts = new Map<T.Material, Map<T.BufferGeometry, { matrix: T.Matrix4; color: number }[]>>()
  addPart(
    g: T.BufferGeometry,
    m: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
    roll = 0,
    pitch = 0,
  ) {
    let byShape = this.parts.get(m)
    if (!byShape) this.parts.set(m, (byShape = new Map()))
    let batch = byShape.get(g)
    if (!batch) byShape.set(g, (batch = []))
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, a, roll, 'YXZ'))
    matrix.scale(new T.Vector3(w, h, d)).setPosition(x, y, z)
    batch.push({ matrix, color: c })
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
    roll = 0,
    pitch = 0,
  ) {
    this.addPart(sides, paint, c, x, y, z, w, h, d, a, roll, pitch)
  }
  lit(c: number, ...b: Box) {
    this.addPart(sides, light, c, ...b)
  }
  tile(
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
    roll = 0,
    pitch = 0,
  ) {
    this.addPart(skin[i], storefront, 0xffffff, x, y, z, w, h, d, a, roll, pitch)
  }
  sign(text: string, bg: string, fg: string, ...b: Box) {
    const ctx = canvas(512, 128)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 128)
    ctx.strokeStyle = fg
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 500, 116)
    ctx.fillStyle = fg
    ctx.font = 'bold 73px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 89, 462)
    const map = texture(ctx)
    map.anisotropy = mobile ? 2 : 4
    this.addPart(sides, new T.MeshBasicMaterial({ map }), 0xffffff, ...b)
  }
  tree(x: number, y: number, z: number, h: number, flower = false) {
    if (flower) {
      for (const a of [0.46, 2.03]) this.addPart(plane, cherry, 0xffefd9, x, y + h * 0.5, z, h, h, 1, a)
    } else {
      const a = Math.sin(x + z) * 2
      for (const turn of [a, a + Math.PI * 0.5])
        this.addPart(plane, pine, 0xffffff, x, y + h * 0.48, z, h * 0.81, h, 1, turn)
    }
  }
  build() {
    for (const [m, geos] of this.parts)
      for (const [g, pieces] of geos) {
        const mesh = new T.InstancedMesh(g, m, pieces.length)
        pieces.forEach(({ matrix, color }, i) => {
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, new T.Color(color))
        })
        mesh.layers.enable(3)
        if (m === paint || m === storefront) mesh.layers.enable(2)
        if (m !== paint) mesh.layers.enable(5)
        this.add(mesh)
      }
    this.parts.clear()
  }
}
function homes(group: SetPiece) {
  shrinePath(group)
  lanternStreet(group,cityWalls)
  for (const s of [-1, 1])
    for (const row of [0, 1]) {
      const mid = -720 - row * 160
      const site = -320 + 80 * s
      group.box(0x777571, site, 0.06, mid, 138, 0.12, 138)
      for (let i = -5; i <= 5; i++) {
        const z = mid + 11.75 * i,
          x = -320 + s * (22 + (i % 2) * 0.75),
          h = 6.2 + Math.cos(i * 13 + s) * 0.71
        if (s === 1 && i >= 0 && i <= 3 && row === 0) continue
        const a = (-s * Math.PI) / 2
        machiya(group,x,h,z,s,i)
        group.tile(6, x, h * 0.5, z, 11.4, h, 11.3, a)
        group.tile(i === -3 ? 5 : i === 1 ? 2 : 4, x - s * 5.69, 1.62, z, 10.95, 3, 0.16, a)
        cityWalls.push([x, h / 2, z, 11.4, h, 11.25])
        for (const side of [-1, 1]) {
          group.tile(7, x + side * 3.1, h + 0.42, z, 6.88, 0.38, 11.8, 0, -side * 0.32)
          group.box(iron, x + side * 6.33, h - 0.6, z, 0.14, 0.22, 11.83)
        }
        group.box(iron, x, h + 1.5, z, 0.43, 0.42, 11.86)
        group.box(wood, x - s * 5.98, 3.23, z, 1.11, 0.18, 11.3)
        for (const k of [-1, 1]) group.box(wood, x - s * 5.93, 1.6, z + k * 5.39, 0.18, 3.2, 0.18)
        if (i % 3 === 0 && (z< -780 || z> -708)) group.tree(-320 + s * 14.35, 0, z, 6.92, true)
        if (i % 2 === 0) {
          group.box(0x625f55, -320 + s * 12, 4.5, z, 0.22, 9, 0.22)
          group.box(iron, -320 + s * 12, 8.4, z, 1.72, 0.12, 0.1)
          for (const k of [-1, 0, 1])
            group.box(iron, -320 + s * 12 + k * 0.74, 8.57, z + 11.75, 0.039, 0.039, 23.5)
        }
        for (let n = 0; n < 3; n++) {
          if(s===1 && n===0 && row===1)continue
          group.tile(n === 1 ? 4 : 6, site + s * (n * 33 - 29), 4, z, 10, 8, 28, a)
          group.tile(7, site + s * (n * 33 - 29), 8.24, z, 11, 0.46, 30, a)
          cityWalls.push([site + s * (n * 33 - 29), 4, z, 28, 8, 10])
        }
      }
    }
  // Temple garden and an open path through the torii.
  for (const sign of [-1, 1]) {
    group.addPart(round, paint, rust, -304, 2.63, -696 + sign * 3, 0.54, 5.26, 0.54)
    group.box(iron, -304, 0.57, -696 + sign * 3, 0.64, 1.14, 0.64)
    group.tree(-300, 0, -696 + sign * 11, 10, true)
  }
  for (const [y, d, c] of [
    [4, 8, rust],
    [5.3, 9, rust],
    [5.72, 10, iron],
  ])
    group.box(c, -304, y, -696, 0.86, 0.43, d)
  cityWalls.push([-284, 6.5, -696, 15, 13, 18])
  for (let i = 0; i < 28; i++){
    const x=-292+14*Math.sin(i), z=-697+18*Math.cos(i)
    if(Math.abs(z+696)>10)group.tree(x,0,z,6+2*Math.sin(7*i),i%3===0)
  }
}
function alley(g: SetPiece) {
  nightMarket(g)
  strip(g)
  for (const s of [-1, 1]) {
    const a = (-s * Math.PI) / 2
    for (let i = 0; i < 16; i++) {
      const z = 805 + i * 10,
        x = -240 + 18 * s
      const h = 14 + 2 * ((i + 3 * s + 6) % 4)
      if ((s === 1 && i === 11) || (s === -1 && i === 4)) {
        // Recessed drive-in bay. The rolling shutter retracts into the lintel.
        g.tile(8, x, h / 2 + 2.3, z, 10, h - 4.6, 25, a)
        g.box(iron, x, 4.55, z, 25, 0.15, 10)
        g.box(0x343d45, x, 0.022, z, 25, 0.03, 9.8)
        for (const k of [-1, 1]) {
          g.box(0x867967, x, 1.6, z + k * 4.71, 24.92, 2.82, 0.065)
          g.lit(gold, x, 1.14, z + k * 4.66, 24.7, 0.14, 0.042)
        }
        workshop(g,s,z)
        cityWalls.push([x, (h+4.6)/2, z, 25, h-4.6, 10], [-240+s*30, 2.3, z, 1, 4.6, 10])
        for (const k of [-1, 1]) {
          g.box(iron, x, 2.3, z + k * 4.87, 25, 4.6, 0.25)
          cityWalls.push([x, 2.3, z + k * 4.87, 25, 4.6, 0.25])
          g.lit(0xe7fcff, x, 4.44, z + k * 2, 21, 0.08, 0.19)
          g.lit(gold, -240+15*s, 0.045, z + k * 2.3, 10, 0.05, 0.12)
        }

        continue
      }
      upstairs(g,s,i,z,h)
      g.tile(8, x, h / 2, z, 9.97, h, 25, a)
      g.tile([0, 2, 4, 9, 3, 5][(i + s + 6) % 6], x - 12.52 * s, 2.1, z, 9.82, 4.2, 0.14, a)
      cityWalls.push([x, h / 2, z, 25, h, 10])
      g.tile(11, -240 + s * 49, 6, z, 9.94, 12, 37, a)
      cityWalls.push([-240 + s * 49, 6, z, 37, 12, 10])
      g.box(iron, x - s * 13.19, 4.37, z, 1.45, 0.26, 10)
      g.box(iron, x - s * 12.77, 5.8, z - 4.5, 0.15, 11.6, 0.15)
      g.lit(i % 3 ? gold : 0xfa8663, x - s * 13.41, 4.15, z, 0.13, 0.12, 6.9)
      if (i % 2) g.tile(1, x - 12.96 * s, 1.11, z + 3, 1.52, 2.22, 0.86, a)
      if (i % 3 === 1)
        for (let k = -2; k <= 2; k++)
          g.addPart(round, light, 0xfa683c, x - s * 13.65, 3.53, z + k * 1.42, 0.53, 0.84, 0.53)
      g.box(iron, x - 13 * s, 8, z, 0.052, 0.052, 10)
      if (i % 3 === 0)
        for (const k of [0, 0.23, 0.39]) g.box(iron, -240, 7.66 + k, z, 10.3, 0.05, 0.047, 0, 0.052)
    }
  }
  g.box(iron, -240, 8.6, 880.5, 11, 0.64, 55)
  cityWalls.push([-240, 8.6, 880.5, 11, 0.64, 55])
  for (let i = 0; i < 10; i++) g.lit(0xffda9a, -240, 8.22, 855 + 5.5 * i, 6, 0.09, 0.18)
  g.sign('夜市   /   AKARI', '#221b20', '#ffca8b', -240, 5.5, 926, 9.6, 1.94, 0.32)
  g.sign('MIDNIGHT   •   88', '#140f1f', '#ffa1d5', -240, 5.43, 836, 9.6, 1.8, 0.28)
}
function heights(g: SetPiece) {
  mountainPass(g)
  highlands(g,cityWalls)
  // Paired edges share the same height samples as the car. A continuous
  // triangle strip avoids steps and open joints on the switchbacks.
  const paving = canvas(512, 512)
  paving.fillStyle = '#adaeb4'
  paving.fillRect(0, 0, 512, 512)
  // Tileable wheel wear, exposed aggregate and patched tarmac on the ridge.
  for (let lane = 0; lane < 4; lane++) {
    for (const edge of [-21, 21]) {
      const x = 64 + lane * 128 + edge
      const band = paving.createLinearGradient(x - 17, 0, x + 17, 0)
      band.addColorStop(0, '#15161a00')
      band.addColorStop(0.5, '#15161a32')
      band.addColorStop(1, '#15161a00')
      paving.fillStyle = band
      paving.fillRect(x - 17, 0, 34, 512)
    }
  }
  const img = paving.getImageData(0, 0, 512, 512)
  for (let j = 0; j < img.data.length; j += 4) {
    const v = (Math.random() - 0.57) * 92
    for (let k = 0; k < 3; k++) img.data[j + k] += v
  }
  paving.putImageData(img, 0, 0)
  const grain = texture(paving)
  grain.wrapT = grain.wrapS = T.RepeatWrapping
  grain.anisotropy = mobile ? 2 : 8
  function ribbon(offset: number, w: number, h: number, color: number) {
    const vertices: number[] = [],
      indices: number[] = []
    mountainLine.forEach((p, i) => {
      for (const side of [-1, 1]) vertices.push(p.x + offset + side * w * 0.5, p.y + h, p.z)
      if (i) {
        const n = i * 2
        indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const uv = mountainLine.flatMap((p) => [0, -p.z / 24, 1, -p.z / 24])
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.add(
      new T.Mesh(
        geo,
        new T.MeshStandardMaterial({
          color: w > 20 ? 0x676974 : color,
          map: w > 20 ? grain : null,
          side: T.DoubleSide,
          roughness: 0.69,
        }),
      ),
    )
  }
  ribbon(0, 24, 0.049, 0x45464b)
  for (const s of [-1, 1]) {
    ribbon(s * 0.18, 0.11, 0.087, 0xe4ac45)
    ribbon(s * 10, 0.16, 0.08, white)
  }
  g.box(0x425044, -1440, 0.011, -1440, 932, 0.02, 932)
  for (let i = 1; i < mountainLine.length; i++) {
    const p = mountainLine[i],
      q = mountainLine[i - 1]
    const x = (p.x + q.x) / 2,
      y = (p.y + q.y) / 2,
      z = (p.z + q.z) / 2
    const tunnel = i > 36 && i < 49

    for (const s of [-1, 1]) {
      const left=p.x+s*(s<0?11.46:eastEdge(p.z)-.04)
      const right=q.x+s*(s<0?11.46:eastEdge(q.z)-.04)
      const X=(left+right)/2,turn=Math.atan2(right-left,5),len=Math.hypot(right-left,5),pitch=Math.atan2(p.y-q.y,len)
      g.box(0x878b89, X, y + 0.71, z, 0.22, 0.35, len + 0.4, turn, 0, pitch)
      g.box(iron, X, y - 0.6, z, 0.16, 2.54, 0.17)
      if (i % 2 === 0) g.lit(gold, X - s * 0.16, y + 0.87, z, 0.1, 0.13, 0.18)
      cityWalls.push([X, y + 0.29, z, 0.46, 2.75, len + 0.42, turn])
      if (tunnel) {
        g.tile(14, x + s * 19, y + 4, z, 10, 13, 5.3)
        g.lit(gold, x + s * 5, y + 9.63, z, 1, 0.17, 2)
      }
    }
    if (tunnel) {
      g.box(iron, x, y + 11, z, 30, 2, 5.4)
      cityWalls.push([x, y + 11, z, 30, 2, 5.4])
    }
  }
}
const parasol = new T.ConeGeometry(2.7, 0.93, 10)
const rim = new T.TorusGeometry(0.33, 0.025, 6, 20).rotateY(Math.PI / 2)
function bicycle(i: number) {
  const g = new SetPiece()
  const c = [0xe4aa47, 0x539ab5, 0xf2e7c9, 0x964337][i % 4]
  for (const s of [-1, 1]) {
    g.addPart(rim, paint, iron, 0, 0.35, s * 0.54, 1, 1, 1)
    g.box(iron, 0, 0.61, s * 0.43, 0.043, 0.64, 0.046, 0, 0, -s * 0.43)
    g.box(c, 0, 0.54, s * 0.22, 0.048, 0.61, 0.046, 0, 0, s * 0.82)
    g.box(iron, 0, 0.4, s * 0.26, 0.055, 0.055, 0.6)
    g.box(iron, s * 0.105, 0.71, 0.09, 0.14, 0.49, 0.18, 0, 0, 0.6)
    g.box(c, s * 0.162, 1.15, -0.27, 0.099, 0.52, 0.092, 0, 0, 0.44)
  }
  g.box(iron, 0, 0.94, -0.35, 0.54, 0.048, 0.046)
  g.box(c, 0, 0.72, 0, 0.05, 0.054, 0.7)
  g.addPart(leaf, paint, c, 0, 1.19, 0, 0.41, 0.66, 0.34, 0, 0, -0.53)
  g.addPart(leaf, paint, 0xc28c65, 0, 1.56, -0.19, 0.23, 0.29, 0.24)
  g.addPart(leaf, paint, white, 0, 1.66, -0.19, 0.27, 0.16, 0.34)
  g.lit(0xff5441, 0, 0.76, 0.43, 0.097, 0.06, 0.031)
  g.build()
  return g
}
function waterfront(g: SetPiece) {
  sailClub(g)
  for(const z of [277,349,421,493])cityWalls.push([666,2.28,z,7,4.56,14])
  g.name='Royal Marina'
  for(let i=0;i<7;i++){
    const z=273.5+i*39
    g.box(wood,691,-14.96,z,43,.62,2.45)
    for(let j=0;j<7;j++){
      const x=672+j*6.4
      g.box(iron,x,-15.2,z,0.41,4.7,.41)
      g.lit(gold,x,-12.83,z,.32,.25,.32)
      g.box(0xb68c6b,x+2.9,-14.63,z,5.68,.08,2.32)
    }
  }
  for (let n = 0; n < 9; n++) {
    const z = 241 + 36 * n
    g.box(sandstone, 661.5, -8.5, z, 18, 17, 35.98)
    // The retaining wall is visible from the launch and from the slalom.
    g.box(iron,670.62,-14.3,z,.32,4.3,36)
    g.box(wood,670.86,-12.23,z,.59,.32,36)
    g.box(iron,670.81,-1.08,z,.76,1.26,36)
    for(const dz of [-14,-7,0,7,14]){
      g.box(0x746b63,670.85,-6.52,z+dz,.99,12.96,1.34)
      g.box(iron,671.21,-12.7,z+dz,.7,7.8,.82)
      g.lit(gold,671.4,-3.6,z+dz,.13,1.8,.21)
    }
    for(const dz of [-.55,.55])g.box(0xd49439,670.94,-7.3,z+3+dz,.13,15.2,.13)
    for(let rung=0;rung<24;rung++)g.box(0xd49439,670.94,-.42-rung*.61,z+3,.14,.075,1.13)
    g.box(iron, 670, 0.56, z, 0.14, 1.12, 36)
    g.lit(gold, 669.82, 1.2, z, 0.17, 0.073, 36)
    for (const k of [-1, 1]) {
      g.box(wood, 664, 0.4, z + k * 8, 3.4, 0.8, 1.46)
      g.tree(664, 0.7, z + k * 8, 3.1 + (n % 2), true)
      g.box(iron, 669, 1, z + k * 13, 0.16, 2, 0.16)
      g.lit(gold, 669, 2, z + k * 13, 0.23, 0.42, 0.23)
    }
    for (let j = 0; j < 12; j++) g.box(0x786d63, 662, 0.014, z - 17.91 + j * 3, 15.9, 0.019, 0.035)
    g.box(blue, 658, 0.023, z, 4, 0.022, 35.99)
    for (let j = 0; j < 6; j++) g.box(white, 658, 0.04, z - 17 + j * 6, 0.092, 0.012, 2.56)
    if(n%2)continue
    g.box(wood, 663.6, 0.54, z, 3, 0.12, 0.87)
    g.addPart(round, paint, iron, 663.6, 1.67, z, 0.083, 3.35, 0.083)
    g.addPart(parasol, paint, n % 2 ? 0xe1c0a1 : 0xf1e9d5, 663.6, 3.44, z, 1, 1, 1)
    for (let s of [-1, 1]) g.box(wood, 663.6, 0.3, z + s * 1.24, 2.45, 0.55, 0.46)
  }
}
function harbour(g: SetPiece) {
  cargoTerminal(g)
  pierSix(g,cityWalls)
  // Cargo steamer moored outside the customs pier, clear of the office foundations.
  g.box(0x772f23, 821, -14.5, -168, 32, 10, 171)
  g.box(iron, 821, -8.34, -168, 32.7, 5.85, 173)
  for (let i = -5; i <= 5; i++)
    for (let j = -2; j <= 2; j++)
      for (let k = 0; k < 2 + ((i * i + j * j) % 3); k++)
        g.tile(10, 821 + 5.72 * j, -4 + k * 3, -158 + i * 12.64, 12.4, 2.96, 5.61, Math.PI / 2)
  for (let i = 0; i < 4; i++) {
    g.box(white, 821, -3 + 3.72 * i, -235, 26, 3.8, 19)
    g.box(iron, 821, -2 + 3.72 * i, -235, 26.24, 1.31, 19.21)
  }
  g.box(rust, 821, 13, -237, 7, 13, 6)
  g.box(0x615c53, 690, -8, -200, 76, 15.9, 305)
  for (let i = 0; i < 14; i++) {
    if (i % 3 === 2) continue
    const z = -69 - i * 20
    if(depots.some(center=>Math.abs(center-z)<19))continue
    g.tile(10, 658, 1.71, z, 11, 3.4, 4.6, -Math.PI / 2)
    if (i % 4 === 0) g.tile(11, 658, 5.07, z, 11, 3.2, 4.58, -Math.PI / 2)
  }
}
function skyport(g: SetPiece) {
  airfield(g,cityWalls)
  controlTower(g)
  const { x, y, z } = pad
  g.box(iron, x, y - 1.54, z, 40, 3, 44)
  g.box(0x565c61, x, y - 0.12, z, 39, 0.24, 43)
  cityWalls.push([x, y - 1.5, z, 40, 3, 44])
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) g.box(iron, x + k * 14, 24, z + j * 14, 4.6, 84, 4.6)
    g.box(iron, x + 19 * k, y + 0.45, z, 0.46, 0.96, 42)
    g.box(iron, x, y + 0.45, z + 21 * k, 38, 0.96, 0.46)
    cityWalls.push([x + 19 * k, y + 0.45, z, 0.44, 0.96, 42], [x, y + 0.45, z + 21 * k, 38, 0.96, 0.44])
    for (let j = -6; j <= 6; j++)
      g.lit(j % 2 ? gold : 0x47e5bd, x + 18 * k, y + 0.18, z + j * 3, 0.31, 0.24, 0.61)
  }
  for (let j = 0; j < 40; j++) {
    const a = (j * Math.PI) / 20
    g.lit(0xe5b856, x + 12 * Math.sin(a), y + 0.039, z + 12 * Math.cos(a), 1.92, 0.064, 0.35, a)
  }
  const ctx = canvas(256, 256)
  ctx.fillStyle = '#dbdacf'
  ctx.font = '900 146px sans-serif'
  ctx.fillText('03', 43, 178)
  const number = new T.Mesh(plane, new T.MeshBasicMaterial({ map: texture(ctx), alphaTest: 0.45 }))
  number.scale.setScalar(13)
  number.rotation.x = -Math.PI / 2
  number.position.set(x, y + 0.07, z)
  g.add(number)
  for (let i = 0; i < 6; i++) {
    const X = x + 27 + 10 * i
    g.box(0x66737b, X, 23, z - 21, 10, 89, 54)
    g.tile(12, X, y + 5, z - 21, 10, 11, 50)
    g.box(iron, X, y + 11, z - 21, 10, 1.4, 56)
    g.lit(gold, X, y + 10, z + 6, 10, 0.16, 0.18)
    g.tree(X, y + 11.77, z, 6, true)
  }
  cityWalls.push([x + 52, 33, z - 21, 60, 93, 54])
  g.sign('SKYPORT   /   03', '#1d3245', '#abfff3', x + 50, y + 14.3, z + 5, 21, 4, 0.24)
}
function station(g: SetPiece) {
  platforms(g)
  concourse(g)
  // Twin station concourses flank the east-west deck.
  for (const s of [-1, 1]) {
    const x = -320 + 17 * s
    for (const z of [-354, -366]) {
      g.box(iron, x, 8.5, z, 3, 17, 2)
      g.lit(gold, x - 1.51 * s, 8.6, z, 0.086, 14, 0.42)
    }
    g.tile(12, x, 13.97, -360, 8, 5, 9)
    g.box(iron, x, 17, -360, 10, 0.58, 10)
    for (let j = 0; j < 39; j++) g.box(0x8a898b, x, 0.15 * j, -338 - j * 0.49, 4, j * 0.3, 0.54)
    cityWalls.push([x, 3, -348, 4, 6, 17])
  }
  g.sign('スカイレール   /   SKYRAIL', '#1a3146', '#e3fff6', -320, 9.78, -352, 14.5, 1.98, 0.34)
  for (let i = -6; i <= 6; i++) {
    g.box(iron, -320 + 6 * i, 18, -361, 0.16, 6, 0.16)
    g.box(white, -320 + 6 * i, 21, -358, 6.13, 0.21, 9)
    g.lit(gold, -320 + 6 * i, 20.76, -354, 5.77, 0.11, 0.19)
  }
  for (const s of [-1, 1]) g.box(iron, -320, 12.1, -358 + s * 0.76, 90, 0.27, 0.16)
}
function express(g: SetPiece) {
  for (let i = -2; i <= 2; i++) {
    const x = i * 12
    g.box(white, x, 14.45, 0, 11.76, 3.3, 2.94)
    g.box(iron, x, 12.7, 0, 11, 0.69, 2.74)
    g.box(blue, x, 13.48, 0, 11.82, 0.26, 3.02)
    for (let j = -4; j <= 4; j++) {
      const X = x + j * 1.27
      g.box(iron, X, 14.61, 0, 1.12, j % 3 === 0 ? 2.51 : 1.46, 3.04)
      g.lit(j % 2 ? 0x839caa : 0xdbccb0, X, 14.68, 0, 0.96, 1.13, 3.06)
      g.box(iron, X, 14.64, 0, 0.048, 1.17, 3.08)
    }
    g.box(iron, x, 16.21, 0, 7, 0.36, 2.33)
  }
}
export async function streetscape(parent: T.Scene, pause: () => Promise<void>) {
  const sites: { g: SetPiece; x: number; z: number; r: number }[] = []
  function site(x: number, z: number, r: number, build: (g: SetPiece) => void) {
    const g = new SetPiece()
    build(g)
    g.build()
    parent.add(g)
    sites.push({ g, x, z, r })
    return g
  }
  let deadline = performance.now() + 12
  for (const b of boroughs) {
    site(b.x, b.z, 585, (g) => mixedStreets(g, b, cityWalls))
    if (performance.now() >= deadline) {
      await pause()
      deadline = performance.now() + 12
    }
  }
  const engine = site(-1600, -560, 570, freight)
  site(-320, -800, 490, homes)
  const arcade = site(-240, 880, 350, alley)
  const shutter = new T.Mesh(skin[9], storefront)
  shutter.scale.set(9.7, 4.58, 0.13)
  shutter.rotation.y = -Math.PI / 2
  shutter.position.set(-234.5, 2.29, 915)
  const westShutter=shutter.clone()
  westShutter.position.set(-245.5,2.29,845)
  arcade.add(shutter,westShutter)
  site(-1440, -1440, 990, heights)
  const promenade = site(640, 394, 590, waterfront)
  cityWalls.push([666.5,6.27,421,6,3.08,10.4])
  const floatYachts = fleet(promenade)
  const riders = Array.from({ length: mobile ? 3 : 5 }, (_, i) => {
    const g = bicycle(i)
    promenade.add(g)
    return g
  })
  site(730, -172, 660, harbour)
  site(665, -7, 405, (g) => {
    g.name = 'Tideway customs'
    customs(g, cityWalls)
    const van = serviceVehicle('delivery')
    van.position.set(658.5, 0.03, 6.2)
    g.add(van)
    cityWalls.push([658.5, 1.4, 6.2, 2.3, 2.8, 5.3])
  })
  site(pad.x, pad.z, 830, skyport)
  const stairDetails = new SetPiece()
  // The visible stair opening must always have its shell, even from flight.
  site(0, 18.3, Infinity, (g) => entrances(g, stairDetails))
  for (const x of [-14, 14]) cityWalls.push([x, 1.49, 18.3, 2.25, 2.98, 4.1])
  stairDetails.build()
  parent.add(stairDetails)
  sites.push({g:stairDetails,x:0,z:18.3,r:95})
  site(-320,-320,540,g=>flyover(g,linkWalls))
  const terminal = site(-320, -358, 380, station)
  const train = new SetPiece()
  express(train)
  rollingStock(train)
  train.build()
  const doorMaterial = new T.MeshPhysicalMaterial({
      color: '#253740',
      metalness: 0.38,
      roughness: 0.24,
      clearcoat: 0.72,
    }),
    doorGlass = new T.MeshBasicMaterial({ color: '#72d8df' })
  const doorPanels = new T.InstancedMesh(new T.BoxGeometry(0.49, 2.22, 0.055), doorMaterial, 40)
  const doorPanes = new T.InstancedMesh(new T.PlaneGeometry(0.31, 1.08), doorGlass, 40)
  const doors: { x: number; side: number; leaf: number }[] = []
  for (let car = -2; car <= 2; car++)
    for (const doorway of [-3, 3])
      for (const side of [-1, 1])
        for (const leaf of [-1, 1])
          doors.push({ x: car * 12 + doorway * 1.235 + leaf * 0.247, side, leaf })
  doorPanels.count = doorPanes.count = doors.length
  for (const mesh of [doorPanels, doorPanes]) {
    mesh.layers.enable(3)
    mesh.layers.enable(5)
    mesh.frustumCulled = false
    train.add(mesh)
  }
  const doorDummy = new T.Object3D()
  parent.add(train)
  let lastOpening = -1
  const loads = gantries.map((_, i) => {
    const load = new SetPiece()
    load.name = 'Quay load ' + i
    load.tile(i % 2 ? 11 : 10, 0, 0, 0, 10, 3, 3)
    load.box(iron, 0, 1.59, 0, 9.7, 0.19, 2.8)
    for (const s of [-1, 1]) {
      load.box(0xd08d29, s * 4.6, 1.76, 0, 0.65, 0.36, 3)
      load.lit(gold, s * 4.6, 1.85, 1.51, 0.26, 0.15, 0.04)
    }
    load.build()
    const cables = new SetPiece()
    for (const s of [-1, 1])
      for (const d of [-1, 1]) cables.box(iron, s * 4.45, 0.5, d * 1.18, 0.083, 1, 0.083)
    for (const side of [-1, 1]) cables.box(iron, side * 4.45, 1, 0, 0.51, 0.044, 4.25)
    cables.build()
    parent.add(load, cables)
    return { load, cables, lastAge: -1 }
  })
  return (t: number, hour: number, p: T.Vector3) => {
    mountainClock(t)
    localTime.hour = hour
    const distance = Math.hypot(Math.max(0, -235 - p.x), p.z - 915)
    shutter.position.y = 2.29 + 4.6 * T.MathUtils.smoothstep(23 - distance, 0, 14)
    const westDistance=Math.hypot(Math.max(0,p.x+245),p.z-845)
    westShutter.position.y=2.29+4.6*T.MathUtils.smoothstep(23-westDistance,0,14)
    const limit = mobile ? 0.81 : 1
    for (const { g, x, z, r } of sites) g.visible = (x - p.x) ** 2 + (z - p.z) ** 2 < (r * limit) ** 2
    engine.position.set(-1554 + 50 * Math.sin(t * 0.31), 19.4, -560)
    if (promenade.visible) floatYachts(t,p)
    if (promenade.visible)
      riders.forEach((r, i) => {
        const u = (t * 5 + 115 * i + 64) % 536
        const z = 248 + Math.abs(u - 268)
        r.visible = Math.abs(z - p.z) < 125 && Math.abs(p.x - 658) < 135
        if (!r.visible) return
        r.position.set(u < 268 ? 657 : 659, 0, z)
        r.rotation.y = u < 268 ? 0 : Math.PI
        r.rotation.z = 0.026 * Math.sin(t * 7 + i)
      })
    pine.color.setScalar(0.42 + 0.6 * climate.conditions.value.x)
    cherry.color.copy(pine.color)
    storefront.color.setScalar(0.66 + 0.34 * climate.conditions.value.x)
    terminal.visible &&= !brokenSpans.has(railId(-320, -358))
    train.visible = terminal.visible
    const phase = t % 20
    train.position.set(shuttleX(t),0,-358)
    const opening = T.MathUtils.smoothstep(phase, 5.62, 6.16) * (1 - T.MathUtils.smoothstep(phase, 10.78, 11.08))
    if (terminal.visible && opening !== lastOpening) {
    lastOpening = opening
    doors.forEach(({ x, side, leaf }, i) => {
      const shifted = x + leaf * 0.46 * opening
      doorDummy.position.set(shifted, 14.35, side * 1.54)
      doorDummy.rotation.set(0, 0, 0)
      doorDummy.scale.set(1, 1, 1)
      doorDummy.updateMatrix()
      doorPanels.setMatrixAt(i, doorDummy.matrix)
      doorDummy.position.set(shifted, 14.37, side * 1.574)
      doorDummy.rotation.set(0, side < 0 ? Math.PI : 0, 0)
      doorDummy.scale.set(1, 1, 1)
      doorDummy.updateMatrix()
      doorPanes.setMatrixAt(i, doorDummy.matrix)
    })
    doorPanels.instanceMatrix.needsUpdate = doorPanes.instanceMatrix.needsUpdate = true
    }
    loads.forEach((rig, i) => {
      const { load, cables } = rig
      const crane = gantries[i]
      const attached = crane.age < 0
      load.visible = p.x > 315 && Math.abs(p.z - crane.z) < 450
      cables.visible = load.visible && attached
      if (!load.visible || (!attached && rig.lastAge === crane.age)) return
      rig.lastAge = crane.age
      if (attached) {
        travel(crane, t, i)
        load.position.set(crane.x, crane.y, crane.z)
        load.rotation.z = 0
        cables.position.set(crane.x, crane.y + 1.85, crane.z)
        // The lower truss slopes upward from the shore end of the boom.
        cables.scale.y = 18 + (crane.x - 666) * 0.043 - cables.position.y
      } else {
        const pose = dropped(crane, crane.age)
        load.position.set(pose.x, pose.y, crane.z)
        load.rotation.z = pose.roll
      }
    })
  }
}
