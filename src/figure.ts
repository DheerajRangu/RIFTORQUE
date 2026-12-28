import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// Author connected joint sections in metres. Each section is shared by the entire crowd.
type Ring = [number, number, number, number?]
export function profile(rows: Ring[], n = 12) {
  const xyz: number[] = [],
    idx: number[] = []
  rows.forEach(([y, w, d, z = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      xyz.push(Math.sin(a) * w, y, z + Math.cos(a) * d)
      const k = j * n + i,
        b = j * n + ((i + 1) % n)
      if (j) idx.push(k - n, b - n, k, b - n, b, k)
    }
  })
  for (let i = 1; i < n - 1; i++) {
    const j = (rows.length - 1) * n
    idx.push(0, i + 1, i, j, j + i, j + i + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function build() {
  const parts: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, c: number, x = 0, y = 0, z = 0, rz = 0, rx = 0) {
    g.rotateX(rx)
    g.rotateZ(rz)
    g.translate(x, y, z)
    if (!(g instanceof T.PlaneGeometry)) g.deleteAttribute('uv')
    const count = g.attributes.position.count
    const colors = new Float32Array(count * 3),
      tint = new T.Color(c)
    for (let i = 0; i < count; i++) {
      const light = 0.88 + 0.12 * Math.cos(i * 27.45)
      colors.set([light * tint.r, light * tint.g, light * tint.b], 3 * i)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
    add(new T.BoxGeometry(w, h, d), c, x, y, z, a)
  }
  function finish() {
    const g = mergeGeometries(parts)
    parts.length = 0
    return g
  }
  return { add, box, finish }
}
