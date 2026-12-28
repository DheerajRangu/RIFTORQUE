import * as T from 'three'
import { build } from './figure'
import { climate } from './climate'

const pearl = 0xf0eee5,
  steel = 0xaab7be,
  navy = 0x163346,
  oak = 0xae7142
const enamel = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.24, roughness: 0.29 })
const glazing = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.52, roughness: 0.16 })
const bulbs = new T.MeshBasicMaterial({ vertexColors: true })
// Negative Z is the bow. Each station contains longitudinal position,
// half-beam, and sheer. Split the chines so the decks have hard edges.
type Station = [number, number, number]
function loft(
  stations: Station[],
  bottom: number,
  top: number,
  lower: number,
  upper: number,
  rake = 0,
) {
  const points: number[] = [],
    indices: number[] = []
  function quad(a: number[], b: number[], c: number[], d: number[]) {
    const i = points.length / 3
    points.push(...a, ...b, ...c, ...d)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const rings = stations.map(([z, w, y]) => [
    [-w * lower, y + bottom, z],
    [w * lower, y + bottom, z],
    [w * upper, y + top, z + rake],
    [-w * upper, y + top, z + rake],
  ])
  for (let k = 1; k < rings.length; k++)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i])
    }
  const a = rings[0],
    b = rings[rings.length - 1]
  quad(a[3], a[2], a[1], a[0])
  quad(b[0], b[1], b[2], b[3])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function spar(parts: ReturnType<typeof build>, color: number, a: number[], b: number[], r: number) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const axis = end.clone().sub(start),
    center = start.lerp(end, 0.5)
  const tube = new T.CylinderGeometry(r, r, axis.length(), 6)
  tube.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()),
  )
  parts.add(tube, color, center.x, center.y, center.z)
}

export function swell(x: number, z: number, t: number) {
  return (
    (0.45 * Math.sin(x * 0.092 + z * 0.047 - t * 1.16) +
      0.19 * Math.sin(x * 0.144 - z * 0.105 - t * 1.52)) *
    (0.72 + climate.conditions.value.z)
  )
}

function yacht(kind: number) {
  const shell = build(),
    glass = build(),
    light = build()
  const hull: Station[] = [
    [-16, 0.06, 0.68],
    [-14, 1.52, 0.45],
    [-11, 2.84, 0.19],
    [-7, 3.81, 0],
    [-2, 4.12, 0],
    [6, 4.14, 0],
    [11, 3.98, 0],
    [13, 3.59, 0],
  ]
  shell.add(loft(hull, -1.65, 0.17, 0.54, 0.96), navy)
  shell.add(loft(hull, 0.17, 2.08, 0.96, 1), [0x17405a, pearl, 0x4c6474][kind])
  shell.add(loft(hull, 2.07, 2.33, 1.013, 1.02), pearl)
  shell.add(loft(hull, 2.331, 2.36, 0.97, 0.97), oak)
  shell.add(loft(hull, 0.45, 0.53, 0.98, 0.985), steel)
  const decks = kind === 1 ? 1 : 2
  for (let i = 0; i < decks; i++) {
    const y = 2.36 + i * 2.51,
      w = 3.54 - i * 0.53,
      back = 9.1 - i * 2.68
    const cabin: Station[] = [
      [-8 + i * 3.5, w * 0.55, 0],
      [-5 + i * 3, w * 0.91, 0],
      [-0.6 + i * 2, w, 0],
      [back - 1, w, 0],
      [back, w * 0.91, 0],
    ]
    shell.add(loft(cabin, y, y + 0.82, 1.02, 1), pearl)
    glass.add(loft(cabin, y + 0.82, y + 2.28, 1, 0.92, 1.38), 0x255069)
    shell.add(loft(cabin, y + 2.28, y + 2.51, 1.09, 1.07, 0.16), pearl, 0, 0, 1.05)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4 - i; j++) {
        const z = 1 + i * 2 + j * 2
        spar(shell, pearl, [side * w, y + 0.79, z], [side * w * 0.92, y + 2.32, z + 1.38], 0.087)
        light.box(0xffdb99, side * w * 0.99, y + 0.81, z + 0.79, 0.06, 0.056, 1.41)
      }
      shell.box(pearl, side * 2.95, y + 0.36, 10 - i * 2.8, 0.66, 0.72, 3.9)
      shell.box(0xe1cba1, side * 2.83, y + 0.76, 10 - i * 2.8, 0.85, 0.18, 3.59)
    }
    shell.box(oak, 0, y + 0.48, 11 - i * 2.8, 2.3, 0.13, 1)
    shell.box(steel, 0, y + 0.24, 11 - i * 2.8, 0.22, 0.48, 0.3)
  }
  for (const s of [-1, 1]) {
    let last: number[] | undefined
    for (const [z, w, y] of hull) {
      const base = [s * w, 2.32 + y, z],
        end = [s * w, 3.13 + y, z]
      spar(shell, steel, base, end, 0.048)
      if (last) spar(shell, pearl, last, end, 0.055)
      last = end
    }
    for (let i = 0; i < 6; i++) glass.box(0x0c222e, s * 4.103, 1.32, -1 + i * 1.3, 0.072, 0.5, 1.08)
    for (let j = 0; j < 4; j++) {
      const z = -0.9 + 2.4 * j
      spar(shell, steel, [s * 4.12, 3.13, z], [s * 4.29, 1.63, z], 0.032)
      shell.add(new T.CylinderGeometry(0.19, 0.18, 1.23, 9), navy, s * 4.29, 1.07, z)
    }
    for (let i = 0; i < 5; i++)
      shell.box(pearl, 2.61 * s, 2.24 - i * 0.33, 13.25 + i * 0.36, 1.36, 0.26, 0.54)
    light.box(s === 1 ? 0x6dffae : 0xff5644, s * 3.45, 4.64, -3, 0.14, 0.12, 0.54)
  }
  shell.box(oak, 0, 0.64, 14.05, 6.87, 0.22, 2.22)
  light.box(0xb8e4fb, 0, 0.53, 15.16, 6.23, 0.08, 0.06)
  const roof = 2.36 + decks * 2.51
  for (const s of [-1, 1]) {
    spar(shell, pearl, [s * 2.27, roof, 2], [s * 1.54, roof + 1.48, 3.45], 0.22)
    shell.add(new T.SphereGeometry(0.52, 10, 7), pearl, s * 1.29, roof + 2.01, 3.45)
    shell.box(0xd7c098, s * 1.1, 2.59, -9.84, 1.91, 0.29, 2.72)
  }
  shell.box(pearl, 0, roof + 1.52, 3.45, 4, 0.24, 1.27)
  const tall = kind === 1 ? 19 : kind === 2 ? 12 : 6.1
  spar(shell, steel, [0, roof, 2], [0, roof + tall, 2], 0.099)
  shell.box(pearl, 0, roof + 3.13, 2, 3.52, 0.17, 0.34)
  if (kind === 1) {
    for (const d of [-1, 1]) spar(shell, steel, [0, roof + tall, 2], [0, 3, d * 12], 0.036)
    shell.box(navy, 0, roof + 2.14, 7.35, 0.48, 0.38, 10.73)
  }
  light.box(0xff7357, 0, roof + tall + 0.1, 2, 0.24, 0.2, 0.24)
  return [shell.finish(), glass.finish(), light.finish()]
}

export function fleet(parent: T.Group) {
  const pose = new T.Object3D()
  const scale = [0.93, 0.84, 1, 0.79, 1, 0.88, 1]
  const boats = Array.from({ length: 3 }, (_, kind) => {
    const batches = yacht(kind).map((geometry, i) => {
      const mesh = new T.InstancedMesh(geometry, [enamel, glazing, bulbs][i], 3)
      mesh.name = 'Royal Marina yachts ' + kind
      mesh.layers.enable(4)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      parent.add(mesh)
      return mesh
    })
    return batches
  })
  return (t: number, eye: T.Vector3) => {
    for (let k = 0; k < boats.length; k++) {
      const group = boats[k]
      let count = 0
      for (let i = k; i < 7; i += 3) {
        const z = 254 + i * 39,
          x = 696 + 4 * (i % 3)
        if (Math.abs(z - eye.z) > 230 || Math.abs(x - eye.x) > 325) continue
        pose.position.set(x, -16 + swell(x, z, t) * 0.57, z)
        pose.rotation.set(
          0.014 * Math.cos(t * 1.2 + i),
          i % 2 ? Math.PI : 0,
          0.023 * Math.sin(0.83 * t + i),
          'YXZ',
        )
        pose.scale.setScalar(scale[i])
        pose.updateMatrix()
        for (const mesh of group) mesh.setMatrixAt(count, pose.matrix)
        count++
      }
      for (const mesh of group) {
        mesh.count = count
        mesh.visible = count > 0
        if (count) mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
}

export function launchHull() {
  const boat = new T.Group(),
    shell = build(),
    glass = build(),
    light = build()
  const body: Station[] = [
    [-4, 0.08, 0.33],
    [-3.4, 0.72, 0.2],
    [-2.1, 1.19, 0.08],
    [0.2, 1.37, 0],
    [2.2, 1.32, 0],
    [3.4, 1.16, 0],
  ]
  shell.add(loft(body, -0.72, 0.23, 0.44, 0.98), navy)
  shell.add(loft(body, 0.22, 0.89, 0.98, 1), 0xe0612d)
  shell.add(loft(body, 0.88, 0.99, 1.02, 1.02), pearl)
  shell.add(loft(body, 0.99, 1, 0.91, 0.91), oak)
  const cabin: Station[] = [
    [-1.95, 0.64, 0],
    [-1, 1, 0],
    [0.8, 1.05, 0],
    [1.52, 0.79, 0],
  ]
  glass.add(loft(cabin, 1, 1.65, 1, 0.79, 0.63), 0x20394d)
  shell.add(loft(cabin, 1.65, 1.74, 0.85, 0.78), pearl, 0, 0, 0.63)
  for (const side of [-1, 1]) {
    shell.box(navy, 0.52 * side, 1.09, 2.67, 0.88, 0.19, 1.11)
    for (let i = 0; i < 3; i++)
      shell.box(0x9f937b, 0.52 * side, 1.196, 2.31 + i * 0.32, 0.84, 0.019, 0.028)
    shell.box(0x252830, side * 0.49, 0.44, 3.66, 0.61, 1.11, 0.81)
    shell.box(steel, side * 0.49, 0.93, 3.66, 0.63, 0.16, 0.83)
    light.box(0xff6131, side * 0.49, 0.78, 4.08, 0.51, 0.08, 0.04)
    spar(shell, steel, [side * 1.22, 1, -1.36], [side * 1.22, 1.31, -1.04], 0.038)
    spar(shell, steel, [side * 1.22, 1.31, -1.04], [side * 1.32, 1.31, 2.66], 0.035)
    spar(shell, steel, [side * 1.32, 1.31, 2.66], [side * 1.29, 1, 2.8], 0.038)
  }
  boat.add(
    new T.Mesh(shell.finish(), enamel),
    new T.Mesh(glass.finish(), glazing),
    new T.Mesh(light.finish(), bulbs),
  )
  return boat
}
