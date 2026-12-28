import * as T from 'three'
import { climate } from './climate'

// Local X follows the road. Local +Z points to the asphalt. Bake small
// colour gradients into the geometry rather than allocating a light per bed.
type Point = [number, number, number]
function surface() {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const ink = new T.Color()
  function vertex(p: Point, color: number, value = 1) {
    pos.push(...p)
    ink.setHex(color).multiplyScalar(value).toArray(colors, colors.length)
    return pos.length / 3 - 1
  }
  function quad(a: Point, b: Point, c: Point, d: Point, color: number, base = 1, top = 1) {
    const i = vertex(a, color, base)
    vertex(b, color, base)
    vertex(c, color, top)
    vertex(d, color, top)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // Open-bottomed, with the end caps omitted on the small inset elements.
  function rail(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    caps = true,
  ) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2,
      t = y + h
    quad([a, t, r], [b, t, r], [b, t, l], [a, t, l], color)
    quad([a, y, r], [b, y, r], [b, t, r], [a, t, r], color, 0.35, 0.85)
    quad([b, y, l], [a, y, l], [a, t, l], [b, t, l], color, 0.35, 0.85)
    if (!caps) return
    quad([a, y, l], [a, y, r], [a, t, r], [a, t, l], color, 0.4, 0.8)
    quad([b, y, r], [b, y, l], [b, t, l], [b, t, r], color, 0.4, 0.8)
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
  }
  return { quad, rail, vertex, indices, finish }
}

// Flush cast-iron intake. Only the upper faces of the vanes and the dark
// inset underneath them need to render at road level.
export function intake() {
  const { quad, finish } = surface()
  // Grates are instanced across all nearby streets. Avoid extruding each
  // vane into a box when only the cap or the street-facing side is visible.
  function cap(x: number, y: number, z: number, w: number, d: number, color: number) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2
    quad([a, y, r], [b, y, r], [b, y, l], [a, y, l], color)
  }
  function face(x: number, y: number, z: number, w: number, h: number, color: number) {
    const a = x - w / 2,
      b = x + w / 2
    quad([a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], color, 0.42, 0.94)
  }
  const iron = 0x5c5c5b
  cap(0, 0.003, 0, 1.22, 0.54, 0x101519)
  for (const s of [-1, 1]) {
    cap(0, 0.018, s * 0.251, 1.22, 0.04, iron)
    cap(s * 0.58, 0.018, 0, 0.056, 0.46, iron)
    for (const z of [-0.17, 0.17]) cap(s * 0.58, 0.02, z, 0.03, 0.03, 0xbcb3a0)
  }
  face(0, 0, 0.271, 1.22, 0.018, iron)
  cap(0, 0.014, 0, 1.1, 0.035, 0x72624e)
  for (let j = -10; j <= 10; j++)
    cap(j * 0.052, 0.016, 0, 0.029, 0.464, j % 4 ? 0x797875 : 0x675f56)
  face(0, 0.015, -0.27, 1.16, 0.14, 0x14171b)
  face(0, 0.151, -0.2645, 1.23, 0.034, iron)
  cap(0, 0.185, -0.289, 1.23, 0.049, iron)
  for (const x of [-0.54, -0.27, 0, 0.27, 0.54]) face(x, 0.02, -0.244, 0.035, 0.13, iron)
  return {
    geometry: finish(),
    mat: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.39 }),
  }
}

function bed() {
  const { rail, quad, vertex, indices, finish } = surface()
  let seed = 421
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const stone = 0x7a7873
  rail(0, 0, 0, 2.38, 0.105, 1.04, 0x342e23)
  for (const s of [-1, 1]) {
    rail(0, 0, s * 0.51, 2.45, 0.18, 0.083, stone)
    rail(s * 1.18, 0, 0, 0.081, 0.18, 0.937, stone)
    rail(0, 0.129, s * 0.554, 2.31, 0.019, 0.009, 0xa4875e, false)
  }
  // Order the indices once. Lower presets can omit alternate leaves and
  // florets without regenerating meshes, changing the layout or adding draws.
  const extras: number[][] = [[], []]
  function detail(k: number) {
    if (k % 3 !== 0) extras[(k % 3) - 1].push(...indices.splice(-6))
  }
  // Arched sedge blades and broad leaves. Roots are dark under the canopy.
  for (let plant = 0; plant < 29; plant++) {
    const x = ((plant % 10) - 4.5) * 0.218 + rnd() * 0.072
    const z = Math.floor(plant / 10) * 0.275 - 0.3 + rnd() * 0.08
    const tall = plant % 4 === 1
    const size = 0.6 + rnd() * 0.55
    for (let k = 0; k < 13; k++) {
      const a = k * 2.4 + rnd(),
        sx = Math.sin(a),
        sz = Math.cos(a)
      const w = (tall ? 0.018 : 0.047) * size
      const reach = (0.12 + 0.27 * rnd()) * size
      const h = (0.18 + rnd() * (tall ? 0.42 : 0.19)) * size
      const color = tall ? 0xacb868 : [0x518249, 0x48784d, 0x78a65d, 0x36694a][k % 4]
      const p = (t: number, y: number, d: number): Point => [
        x + sx * t * reach + sz * d,
        0.1 + y * h,
        z + sz * t * reach - sx * d,
      ]
      const i = vertex(p(0, 0, 0), color, 0.19)
      vertex(p(0.44, 0.83, w), color, 0.88)
      vertex(p(0.44, 0.8, -w), color, 0.63)
      vertex(p(1, tall ? 1.22 : 0.72 + rnd() * 0.37, 0), color, 1.35)
      indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
      detail(k)
    }
  }
  // Flower clusters sit at varying heights among the leaves.
  for (let j = 0; j < 11; j++) {
    const x = (j - 5) * 0.187,
      z = rnd() * 0.6 - 0.3,
      h = 0.33 + rnd() * 0.14
    const color = [0xe7d2ae, 0xac70a4, 0x9b91db, 0xcf8d9c][Math.floor(rnd() * 4)]
    quad(
      [x - 0.006, 0.11, z],
      [x + 0.006, 0.11, z],
      [x + 0.006, h + 0.064, z],
      [x - 0.006, h + 0.064, z],
      0x578642,
    )
    for (let k = 0; k < 22; k++) {
      const a = k * 2.4,
        r = 0.024 * Math.sqrt(k),
        u = x + Math.cos(a) * r,
        v = z + Math.sin(a) * r
      const y = h + 0.084 - r * r * 7,
        f = 0.018 + rnd() * 0.019
      const tilt = 0.55 + rnd() * 0.82,
        dx = f * Math.sin(a),
        dz = f * Math.cos(a)
      const light = 0.64 + rnd() * 0.6
      quad(
        [u - dx, y - 0.011, v - dz],
        [u - dz, y - tilt * f, v + dx],
        [u + dx, y + 0.008, v + dz],
        [u + dz, y + tilt * f, v - dx],
        color,
        0.45,
        light,
      )
      detail(k)
    }
  }
  const low = indices.length
  indices.push(...extras[0])
  const medium = indices.length
  indices.push(...extras[1])
  return { geometry: finish(), counts: [low, medium, indices.length, indices.length] }
}

function fallenPetals() {
  const { quad, finish } = surface()
  let seed = 7821
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 190; i++) {
    const road = i < 115
    // The southern stair cutouts end 3.74 m from the nearest tree.
    const x = (rnd() - 0.5) * (road ? 10 : 7.2)
    const z = road ? 1.5 + rnd() ** 3 * 1.12 : -1.1 - rnd() ** 2 * 1.32
    const y = road ? 0.008 : 0.252
    const size = 0.014 + rnd() * 0.027
    const color = [0xd9898c, 0xffddd8, 0xbb7773, 0xefafba, 0x967248][i % 5]
    quad(
      [x - size, y, z],
      [x, y, z + size * 0.66],
      [x + size, y + 0.004, z],
      [x + 0.007, y + 0.009, z - size * 0.7],
      color,
      0.52,
      1.1,
    )
  }
  return finish()
}

type Placement = { x: number; z: number; matrix: T.Matrix4 }
function patch(
  parent: T.Group,
  name: string,
  shape: T.BufferGeometry,
  sites: Placement[],
  wind: boolean,
) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    side: T.DoubleSide,
  })
  if (wind)
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = climate.windTime
      shader.uniforms.conditions = climate.conditions
      shader.vertexShader =
        'uniform float windTime; uniform vec4 conditions;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float bend = max(0.,position.y-.18);
      float phase = instanceMatrix[3].x+.72*instanceMatrix[3].z+position.x;
      transformed.x += bend*bend*(.085+.16*conditions.z)*sin(2.2*windTime+phase);
    `,
        )
    }
  const mesh = new T.InstancedMesh(shape, mat, sites.length)
  mesh.name = name
  // The compacted instance list is already culled by distance.
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  // Up to 30 beds or 16 drifts fit a single bit mask.
  let selection = -1
  return (p: T.Vector3, range: number) => {
    let mask = 0
    for (let i = 0; i < sites.length; i++) {
      const site = sites[i]
      if ((site.x - p.x) ** 2 + (site.z - p.z) ** 2 + p.y * p.y < range * range) mask |= 1 << i
    }
    if (mask === selection) return
    selection = mask
    mesh.count = 0
    for (let i = 0; i < sites.length; i++)
      if (mask & (1 << i)) mesh.setMatrixAt(mesh.count++, sites[i].matrix)
    mesh.visible = mesh.count > 0
    mesh.instanceMatrix.needsUpdate = true
  }
}

// The tree centres are the existing 14 m retail grid's even bays.
// Keep both ends of the south station stairs clear of planting.
export function kerbside(parent: T.Group) {
  const beds: Placement[] = [],
    petals: Placement[] = []
  function place(list: Placement[], angle: number, along: number, across: number, y: number) {
    const x = along * Math.cos(angle) - across * Math.sin(angle)
    const z = -along * Math.sin(angle) - across * Math.cos(angle)
    const matrix = new T.Matrix4().makeRotationY(angle).setPosition(x, y, z)
    if (list === beds) {
      const height = 0.87 + 0.18 * Math.sin(along * 19 + angle * 3)
      matrix.scale(new T.Vector3(1, height, 1))
      if (Math.sin(along + angle) > 0) matrix.multiply(new T.Matrix4().makeRotationY(Math.PI))
    }
    list.push({ x, z, matrix })
  }
  for (let arm = 0; arm < 4; arm++) {
    const turn = (arm * Math.PI) / 2
    for (const u of [-52, -24, 24, 52]) {
      place(petals, turn, u, 12.35, 0)
      for (const s of [-1, 1]) {
        if ((arm === 1 && u === -24 && s === 1) || (arm === 3 && u === 24 && s === -1)) continue
        place(beds, turn, u + s * 2.715, 11.9, 0.245)
      }
    }
  }
  // Fill the long empty curb bays on the market approach.
  for(const u of [32,38,44]) {
    place(beds,Math.PI/2,-u,11.9,.245)
    place(beds,3*Math.PI/2,u,11.9,.245)
  }
  const { geometry, counts } = bed()
  const planting = patch(parent, 'Kasumi street gardens', geometry, beds, true)
  const scatter = patch(parent, 'Kasumi fallen blossom', fallenPetals(), petals, false)
  const plantingRange = [36, 55, 80, 105],
    scatterRange = [0, 31, 54, 78]
  return (p: T.Vector3, level: number) => {
    geometry.setDrawRange(0, counts[level])
    planting(p, plantingRange[level])
    scatter(p, scatterRange[level])
  }
}
