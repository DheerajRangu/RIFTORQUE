import * as T from 'three'
import { mobile } from './mobile'

// Tileable four-metre asphalt grain. RG store the slopes of the same
// aggregate height field used for the B roughness and A occlusion channels.
let sharedTile: T.DataTexture | undefined
export function rainSurface() {
  if (sharedTile) return sharedTile
  const n = mobile ? 256 : 512
  const pixels = new Uint8Array(n * n * 4)
  const height = new Float32Array(n * n)
  let state = 571
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const index = (x: number, y: number) => (x & (n - 1)) + n * (y & (n - 1))
  for (let i = 0; i < n * n; i++) height[i] = rand() * 0.35
  for (let i = 0; i < n * n * 0.26; i++) {
    const x = Math.floor(rand() * n),
      y = Math.floor(rand() * n),
      r = 0.8 + rand() * 1.85,
      h = 0.2 + rand() * 0.8
    const b = Math.ceil(r)
    for (let j = -b; j <= b; j++)
      for (let k = -b; k <= b; k++) {
        const q = index(x + j, y + k)
        height[q] = Math.max(height[q], h * (1 - (j * j + k * k) / (r * r)))
      }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = index(x, y),
        a = height[k]
      pixels[k * 4] = 127 + 120 * (height[index(x - 1, y)] - height[index(x + 1, y)])
      pixels[k * 4 + 1] = 127 + 120 * (height[index(x, y - 1)] - height[index(x, y + 1)])
      pixels[k * 4 + 2] = 255 * (0.15 + 0.65 * a + 0.19 * rand())
      pixels[k * 4 + 3] = 255 * Math.min(1, 0.52 + a)
    }
  const tile = new T.DataTexture(pixels, n, n)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.magFilter = T.LinearFilter
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.anisotropy = mobile ? 1 : 4
  tile.needsUpdate = true
  sharedTile = tile
  return tile
}

// A single instanced draw, concentrated in the gutters and out of the wheel paths.
export function fallenPetals(scene: T.Scene) {
  const shape = new T.CircleGeometry(1, 8)
  const pos = shape.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setXYZ(i, x * (0.73 + 0.21 * y), y, 0.13 * x * x + 0.075 * y)
  }
  const mat = new T.MeshStandardMaterial({ roughness: 0.41, side: T.DoubleSide })
  const mesh = new T.InstancedMesh(shape, mat, mobile ? 540 : 2100)
  const m = new T.Object3D(),
    color = new T.Color()
  let state = 331
  const r = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < mesh.count; i++) {
    const bank = r() < 0.57
    const x = (r() < 0.5 ? -1 : 1) * (bank ? 8.9 + r() * 1.18 : r() * 9.9)
    const z = -68 + 128 * r()
    const size = 0.024 + r() * 0.037
    m.position.set(x, 0.012, z)
    m.rotation.set(-Math.PI / 2, 0, r() * 6.28)
    m.scale.setScalar(size)
    m.updateMatrix()
    mesh.setMatrixAt(i, m.matrix)
    mesh.setColorAt(i, color.setHSL(0.937 + r() * 0.056, 0.39 + r() * 0.33, 0.56 + r() * 0.34))
  }
  mesh.layers.set(1)
  scene.add(mesh)
  return mesh
}
