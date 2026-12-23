// Bake original scene data for Unity. Positions, normals, winding and transforms
// are converted together because the two engines face opposite Z directions.
import * as T from 'three'
import { kestrel, batch } from '../src/vehicle'
import { car } from '../src/car'
import { city } from '../src/city'
import { bay } from '../src/bay'
import { kasumi } from '../src/kasumi'
import { towers } from '../src/blocks'
import { highway, unit, count, at, span, beacon } from '../src/geography'
const sources = import.meta.glob('../src/*.png', { eager: true, query: '?inline', import: 'default' })
export async function capture() {
  const scene = new T.Scene()
  const harbour = bay(scene, new T.Texture(), { value: 0 }, { value: 0 })
  scene.remove(harbour.sea)
  const makeCity = city(scene)
  makeCity(0, 0)
  kasumi(scene)
  const hero = kestrel()
  hero.pose(0, 0, 1, false, 0, 0)
  for (const w of hero.root.children) if (w !== hero.body) w.name = 'wheel'
  const van = car('#fc7840')
  batch(van.body)
  const output = new ArrayBuffer(64 * 1024 * 1024),
    view = new DataView(output)
  let offset = 0
  function int(n) {
    view.setInt32(offset, n, true)
    offset += 4
  }
  function f(n) {
    if (!Number.isFinite(n)) throw Error('Non-finite vertex')
    view.setFloat32(offset, n, true)
    offset += 4
  }
  const images = new Map(),
    materials = new Map(),
    meshes = new Map(),
    parts = []
  function record(object, group) {
    if (!object.isMesh || object.material.transparent) return
    const mat = object.material,
      g = object.geometry
    if (!materials.has(mat)) materials.set(mat, materials.size)
    if (!meshes.has(g)) meshes.set(g, meshes.size)
    const transforms = []
    for (let i = 0; i < (object.isInstancedMesh ? object.count : 1); i++) {
      const m = new T.Matrix4()
      if (object.isInstancedMesh) object.getMatrixAt(i, m)
      m.premultiply(object.matrixWorld)
      transforms.push(m.elements)
    }
    if (transforms.length) parts.push({ group, g, mat, transforms })
  }
  for (const [root, type] of [
    [scene, 0],
    [hero.root, 1],
    [van.root, 6],
  ]) {
    root.updateMatrixWorld(true)
    root.traverseVisible((o) => {
      let group = type
      for (let p = o; p; p = p.parent) {
        if (p.name === 'Station express') group = 4
        if (p.name === 'Harbour ferry') group = 5
        if (p.name === 'wheel') group = 9
        if (p.name === 'wing') group = p.position.x < 0 ? 2 : 3
      }
      record(o, group)
    })
  }
  const deck = new T.Mesh(harbour.geo, new T.MeshBasicMaterial())
  record(deck, 7)
  const pavement = new T.Mesh(new T.PlaneGeometry(1292, 1792), new T.MeshBasicMaterial())
  pavement.rotation.x = -Math.PI / 2
  pavement.position.set(6, -0.012, 0)
  pavement.updateMatrixWorld()
  record(pavement, 8)
  for (let i = 0; i < 500 && [...materials.keys()].some((m) => m.map && !m.map.image); i++)
    await new Promise((resolve) => setTimeout(resolve, 30))
  int(0x3155434e)
  int(materials.size)
  for (const m of materials.keys()) {
    let id = -1
    if (m.map) {
      const img = m.map.image
      if (!img) throw Error('Texture missing')
      const src = img.src || img.toDataURL()
      if (!images.has(src)) {
        const known = Object.keys(sources).find((k) => sources[k] === src)
        const key = images.size
        images.set(src, key)
        await window.saveTexture(
          key,
          known ? known.split('/').pop() : null,
          known ? null : src.split(',')[1],
        )
      }
      id = images.get(src)
    }
    int(id)
    for (const n of [
      ...m.color.toArray(),
      m.metalness ?? 0,
      m.roughness ?? 1,
      m.isMeshBasicMaterial ? 1 : 0,
      m.alphaTest || 0,
      ...(m.map?.offset.toArray() || [0, 0]),
      ...(m.map?.repeat.toArray() || [1, 1]),
    ])
      f(n)
  }
  int(meshes.size)
  let triangles = 0
  for (const g of meshes.keys()) {
    if (!g.attributes.normal) g.computeVertexNormals()
    const { position: p, normal: n, uv, color: c } = g.attributes
    int(p.count)
    for (let i = 0; i < p.count; i++) {
      f(p.getX(i))
      f(p.getY(i))
      f(-p.getZ(i))
      f(n.getX(i))
      f(n.getY(i))
      f(-n.getZ(i))
      f(uv?.getX(i) ?? 0)
      f(uv?.getY(i) ?? 0)
      f(c?.getX(i) ?? 1)
      f(c?.getY(i) ?? 1)
      f(c?.getZ(i) ?? 1)
    }
    const size = g.index?.count ?? p.count
    int(size)
    triangles += size / 3
    for (let i = 0; i < size; i += 3) for (const j of [i, i + 2, i + 1]) int(g.index?.getX(j) ?? j)
  }
  int(parts.length)
  for (const { group, g, mat, transforms } of parts) {
    int(group)
    int(meshes.get(g))
    int(materials.get(mat))
    int(transforms.length)
    for (const m of transforms)
      for (let i = 0; i < 16; i++) f(m[i] * ((i % 4 === 2) !== (Math.floor(i / 4) === 2) ? -1 : 1))
  }
  const boxes = []
  function wall(x, y, z, w, h, d, yaw = 0) {
    boxes.push([x, y, -z, w, h, d, (-yaw * 180) / Math.PI])
  }
  for (let i = -4; i <= 3; i++)
    for (let j = -5; j <= 5; j++) {
      const x = (i + 0.5) * 160,
        z = (j + 0.5) * 160
      wall(x, 5, z, 137, 10, 137)
      for (const t of towers(x, z)) wall(t.x, t.h / 2 + t.tier / 2, t.z, t.w, t.h + t.tier, t.d)
    }
  for (let j = -2; j <= 2; j++) wall(0, 11.4, j * 160 - 38, 1280, 2.3, 10.3)
  for (let i = -2; i <= 2; i++) wall(160, 8, (i + 0.5) * 160, 23, 1, 90)
  wall(0, 13.7, -38, 32, 8.8, 11)
  wall(652, 0.45, 0, 1, 1, 1258)
  for (const sign of [-1, 1]) wall(652, 0.45, sign * 790, 1, 1, 270)
  wall(beacon.x, 46, beacon.z, 11, 96, 11)
  for (let i = 0; i < count; i += 2)
    for (const k of [-1, 1]) {
      const p = at((i + 1) * unit, k * 10.42)
      wall(p.x, 0.42, p.z, 0.88, 1, unit * 2.35, highway[i].angle)
    }
  for (const d of [381, 581, span - 566, span - 356])
    for (let h = 4; h < 56; h += 4)
      for (const k of [-1, 1]) {
        const p = at(d, k * (11.8 - (h - 1) * 0.194))
        wall(p.x, h + 2, p.z, 2.6, 4, 2.9, highway[Math.round(d / unit)].angle)
      }
  int(boxes.length)
  for (const b of boxes) for (const v of b) f(v)
  int(highway.length)
  f(unit)
  for (const p of highway) {
    f(p.x)
    f(-p.z)
  }
  int(0x21444e45)
  for (let i = 0; i < offset; i += 262144) {
    const data = new Uint8Array(output, i, Math.min(262144, offset - i))
    let chunk = ''
    for (let j = 0; j < data.length; j += 8192)
      chunk += String.fromCharCode(...data.subarray(j, j + 8192))
    await window.appendChunk(btoa(chunk))
  }
  return {
    bytes: offset,
    materials: materials.size,
    meshes: meshes.size,
    images: images.size,
    triangles,
    boxes: boxes.length,
    groups: Array.from({ length: 10 }, (_, g) =>
      parts.filter((a) => a.group === g).reduce((k, a) => k + a.transforms.length, 0),
    ),
  }
}
