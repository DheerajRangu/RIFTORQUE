import { passSites, reserved, nearLane } from './basin-map'
import { channel, forgetWall } from './basin-land'
import { railTown, forgetConvoy } from './basin-rail'
import * as T from 'three'
import { canvas, texture } from './car'
import rockURL from './ember-rock.webp?inline'
import type { Put, Mat } from './scenery'
import { mobile } from './mobile'

// Each outline is a closed, eroded superellipse. Undercuts share a height
// profile but the vertical fracture pattern is different on every bluff.
export function bluff(variant: number) {
  const n = mobile ? 21 : 33
  const xyz: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    faces: number[] = []
  const levels = [
    [-0.06, 1.18],
    [0.08, 1.06],
    [0.19, 0.97],
    [0.24, 0.92],
    [0.26, 0.81],
    [0.49, 0.78],
    [0.55, 0.82],
    [0.59, 0.76],
    [0.8, 0.72],
    [0.91, 0.68],
    [0.934, 0.72],
    [0.987, 0.68],
    [1, 0.56],
    [1.01, 0.001],
  ]
  const shape = (v: number) => Math.sign(v) * Math.abs(v) ** (0.47 + 0.15 * Math.sin(variant))
  for (let i = 0; i <= n; i++) {
    const a = ((i % n) * 2 * Math.PI) / n,
      x = shape(Math.cos(a)),
      z = shape(Math.sin(a))
    const scar =
      0.08 * Math.cos(7 * a + variant) + 0.05 * Math.cos(13 * a + variant * 3) + 0.07 * Math.sin(4 * a)
    for (let j = 0; j < levels.length; j++) {
      const [y, w] = levels[j]
      const r = w * (1 + scar + 0.033 * Math.cos(a * 6 + j * 2) + 0.06 * y * Math.sin(a * 3 + variant))
      const lift = y + 0.036 * Math.sin(3 * a + variant) * w + 0.014 * x + 0.012 * Math.cos(j * 0.7 + a)
      xyz.push(x * r + 0.12 * y * Math.sin(variant), lift, z * r)
      uv.push((i / n) * 5 + 0.035 * Math.sin(y * 7 + a), lift * 2.5)
      const value =
        (0.64 + 0.36 * Math.min(1, j / 3)) * (0.94 + scar) * ([4, 7, 9].includes(j) ? 0.72 : 1)
      rgb.push(value, value * (0.86 + y * 0.15), value * (0.84 + y * 0.17))
      if (i && j) {
        const k = i * levels.length + j,
          b = k - levels.length
        faces.push(b - 1, b, k, k, k - 1, b - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export const chutes = [18, 65, 112, 171, 215, 273, 323]
export let sandstone: T.Texture | null = null
export function forgetTrain() {
  forgetConvoy()
  forgetWall()
  sandstone = null
}
export function canyon(
  parent: T.Group,
  path: T.Vector3[],
  put: Put,
  mat: Mat,
  materials: Map<string, T.Material>,
  road: T.MeshStandardMaterial,
  floor: T.MeshStandardMaterial,
  obstacles: { x: number; z: number; r: number; h: number; hull?: Float32Array }[],
) {
  let seed = 61103
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rock = new T.TextureLoader().load(rockURL)
  sandstone = rock
  rock.colorSpace = T.SRGBColorSpace
  rock.wrapS = rock.wrapT = T.RepeatWrapping
  rock.anisotropy = 4
  const shapes: T.BufferGeometry[] = []
  for (let j = 0; j < 5; j++) {
    const k = 'mesa' + j
    shapes.push(bluff(j * 2))
    mat(k, ['#ffebdd', '#f8d8bb', '#ffe9cd', '#ffece4', '#fbe0d1'][j], shapes[j])
    const m = materials.get(k) as T.MeshStandardMaterial
    m.map = rock
    m.vertexColors = true
    m.flatShading = false
    m.side = T.DoubleSide
    m.roughness = 0.95
  }
  const shade = canvas(1536, 1536)
  shade.fillStyle = '#fff'
  shade.fillRect(0, 0, 1536, 1536)
  shade.translate(768, 768)
  shade.fillStyle = '#545050'
  const shadow = (x: number, z: number, r: number, h: number) => {
    shade.beginPath()
    shade.ellipse(x + h * 0.46, z + h * 0.18, r + h * 0.52, r * 0.9, 0.37, 0, Math.PI * 2)
    shade.fill()
  }
  mat('outcrop', '#eab791', new T.DodecahedronGeometry(1, 0))
  const scree = materials.get('outcrop') as T.MeshStandardMaterial
  scree.map = rock
  const mesa = (x: number, z: number, r: number, h: number, i: number) => {
    const a = rand() * Math.PI * 2,
      depth = r * (0.88 + rand() * 0.19)
    put('mesa' + (i % 5), x, 0, z, r, h, depth, a)
    // Match the solid to the lower apron and narrower summit. Sample the
    // render mesh at four elevations instead of using a vertical cylinder.
    const points: number[] = [],
      attr = shapes[i % 5].attributes.position
    for (let k = 0; k < attr.count - 14; k += 42)
      for (const j of [0, 2, 7, 11]) {
        const u = attr.getX(k + j) * r,
          v = attr.getZ(k + j) * depth
        points.push(
          Math.cos(a) * u + Math.sin(a) * v,
          attr.getY(k + j) * h,
          Math.cos(a) * v - Math.sin(a) * u,
        )
      }
    obstacles.push({ x, z, r: r * 0.94, h, hull: new Float32Array(points) })
    shadow(x, z, r, h)
    // Columnar buttresses and aprons of fractured sandstone around the base.
    for (let j = 0; j < 3; j++) {
      const f = a + 2.094 * j
      const b = r * (0.18 + 0.18 * rand()),
        height = h * (0.18 + rand() * 0.65)
      const bx = x + Math.cos(f) * r * 0.86,
        bz = z + Math.sin(f) * r * 0.86
      put('mesa' + ((i + j + 2) % 5), bx, 0, bz, b, height, b * 1.2, f)
      shadow(bx, bz, b, height)
    }
    for (let j = 0; j < 12; j++) {
      const a = rand() * 6.28,
        l = r + rand() * 8,
        size = 1 + rand() ** 2 * 7
      put(
        'outcrop',
        x + Math.cos(a) * l,
        size * 0.22,
        z + Math.sin(a) * l,
        size,
        size * 0.67,
        size * 0.8,
        a,
        rand() * 0.42,
      )
    }
  }

  // Sun-baked double yellow paint, cracked joints and tyres polished into the pavement.
  const asphalt = canvas(1024, 1024),
    data = asphalt.createImageData(1024, 1024)
  for (let x = 0; x < 1024; x++) {
    const u = Math.abs(x - 512) / 512,
      worn = 12 * Math.cos(49 * u) + 4 * Math.cos(199 * u)
    for (let y = 0; y < 1024; y++) {
      const k = (y * 1024 + x) * 4,
        sand = Math.max(0, u - 0.64) ** 2 * 7
      const v = 54 + rand() * 59 + worn + 4 * Math.sin(y * 0.032 + x * 0.016)
      data.data[k] = v + 88 * sand
      data.data[k + 1] = v + 54 * sand
      data.data[k + 2] = v + 4 + 31 * sand
      data.data[k + 3] = 255
    }
  }
  asphalt.putImageData(data, 0, 0)
  for (const x of [38, 985, 243, 781, 504, 520]) {
    asphalt.fillStyle = Math.abs(x - 512) < 18 ? '#e9aa32cb' : '#fff7e3b5'
    if (x === 243 || x === 781) for (let y = 0; y < 1024; y += 512) asphalt.fillRect(x, y, 6, 166)
    else asphalt.fillRect(x, 0, 7, 1024)
  }
  for (let j = 0; j < 95; j++) {
    let x = rand() * 1024,
      y = rand() * 1024
    asphalt.beginPath()
    asphalt.moveTo(x, y)
    for (let k = 0; k < 14; k++) asphalt.lineTo((x += rand() * 12 - 4), (y += rand() * 15 - 4))
    asphalt.strokeStyle = '#2c262779'
    asphalt.lineWidth = 0.6 + rand() * 1.9
    asphalt.stroke()
  }
  road.map!.dispose()
  road.map = texture(asphalt)
  road.map.wrapT = road.map.wrapS = T.RepeatWrapping
  road.map.anisotropy = 8
  road.color.set('#e8dcd3')
  road.roughness = 0.79
  mat('iron', '#4e392e')
  mat('rust', '#985033')
  mat('zinc', '#95897a')
  // Several hundred dry twigs in one cutout. Cross the cards to keep a
  // broken silhouette when the camera passes the shrub.
  mat('brush', '#fff6de', new T.PlaneGeometry(1, 1))
  const brush = materials.get('brush') as T.MeshStandardMaterial
  const scrub = canvas(192, 138)
  for (let j = 0; j < 170; j++) {
    const t = Math.sin(j * 3.15 + 1.7 * j),
      x = 96 + 85 * t * Math.cos(j * 16),
      y = 106 - 91 * (1 - t * t * 0.71) * (0.58 + 0.39 * Math.cos(j * 37))
    scrub.beginPath()
    scrub.moveTo(96 + t * 18, 138)
    scrub.lineTo(x * 0.62 + 32, y * 0.75 + 28)
    scrub.lineTo(x, y)
    scrub.strokeStyle = j % 2 ? '#604529' : '#886e44'
    scrub.lineWidth = 1.8
    scrub.stroke()
    scrub.fillStyle = ['#4a482d', '#897c40', '#69693a', '#aa8c56'][j % 4]
    for (let k = 0; k < 12; k++)
      scrub.fillRect(x + Math.sin(k * 7 + j) * 9, y + Math.cos(k * 23 + j) * 9, 3.4, 4)
  }
  brush.map = texture(scrub)
  brush.alphaTest = 0.37
  brush.side = T.DoubleSide
  mat('sage', '#596438', new T.CylinderGeometry(0.83, 1, 1, 7))
  mat('tar', '#2f2827')
  mat('amber', '#ffb037', undefined, true)
  mat('paint', '#e4d5ad')
  channel(parent, rock, put, mat, materials, rand, shade, path)
  railTown(parent, put, mat, materials, mesa, shadow, rand)
  shade.fillRect(-185, 337, 690, 5)
  for (const [i, { p, dx, dz }] of passSites.entries()) {
    mesa(p.x + dx * 39, p.z + dz * 39, 17, 68 + i * 6, i)
  }
  for (let i = 0; i < 360; i++) {
    const p = path[i],
      b = path[i + 1],
      yaw = Math.atan2(b.x - p.x, b.z - p.z)
    const dx = Math.cos(yaw),
      dz = -Math.sin(yaw)
    const place = (key: string, d: number, y: number, w: number, h: number, l: number, tilt = 0) =>
      put(key, p.x + dx * d, y, p.z + dz * d, w, h, l, yaw, tilt)
    if (i % 6 === 0) {
      place('iron', -18, 5.3, 0.29, 10.6, 0.27)
      place('iron', -18, 9.63, 3.76, 0.22, 0.23)
      for (const d of [-19.4, -16.6]) {
        place('tar', d, 9.97, 0.19, 0.52, 0.19)
        const end = path[(i + 6) % 360],
          after = path[(i + 7) % 360],
          a = Math.atan2(after.x - end.x, after.z - end.z)
        const x = p.x + d * dx,
          z = p.z + dz * d,
          ex = end.x + d * Math.cos(a),
          ez = end.z - d * Math.sin(a)
        for (let j = 0; j < 5; j++) {
          const t = (j + 0.5) / 5,
            l = Math.hypot(ex - x, ez - z) / 5
          put(
            'tar',
            x + (ex - x) * t,
            10.15 - 4 * t * (1 - t),
            z + (ez - z) * t,
            l + 0.04,
            0.053,
            0.053,
            Math.atan2(z - ez, ex - x),
            Math.atan((8 * t - 4) / (l * 5)),
          )
        }
      }
    }
    for (const side of [-1, 1]) {
      if (nearLane(p.x + dx * side * 17, p.z + dz * side * 17, 13)) continue
      if (i % 3 === 0) {
        place('paint', side * 14.6, 0.56, 0.17, 1.12, 0.17)
        place('amber', side * 14.6, 0.93, 0.2, 0.17, 0.2)
      }
      if (i % 21 === 0) {
        place('sage', side * 22, 2.2, 0.37, 4.4, 0.37)
        for (const k of [-1, 1]) {
          place('sage', side * 22 + k * 0.59, 1.8, 0.16, 1.41, 0.16, -k * 1.12)
          place('sage', side * 22 + k * 1.12, 2.6, 0.22, 1.5, 0.22)
        }
      }
      for (let j = 0; j < 3; j++) {
        const d = side * (15 + rand() * 9),
          r = 0.34 + rand() * 0.74
        const bx = p.x + d * dx + rand(),
          bz = p.z + d * dz + rand() * 4
        for (const a of [yaw, yaw + Math.PI / 2])
          put('brush', bx, r * 0.53, bz, r * 2.35, r * 1.18, 1, a)
        shadow(bx, bz, r, 0.7 * r)
      }
    }
  }
  // Steep cuts visibly mark the rockfall sectors.
  for (const [i, k] of chutes.entries()) {
    const p = path[k],
      b = path[k + 1],
      yaw = Math.atan2(b.x - p.x, b.z - p.z),
      side = i % 2 ? 1 : -1
    const x = p.x + Math.cos(yaw) * side * 42,
      z = p.z - Math.sin(yaw) * side * 42
    mesa(x, z, 19, 39 + (i % 3) * 10, i)
    for (const j of [k - 6, k + 6]) {
      const q = path[j],
        b = path[j + 1],
        a = Math.atan2(b.x - q.x, b.z - q.z)
      const x = q.x + Math.cos(a) * side * 15.5,
        z = q.z - Math.sin(a) * side * 15.5
      put('zinc', x, 1.41, z, 0.13, 2.82, 0.13)
      put('amber', x, 2.8, z, 1.45, 1.45, 0.13, a, 0.785)
      put('tar', x, 2.97, z, 0.14, 0.66, 0.16, a)
      put('tar', x, 2.46, z, 0.15, 0.15, 0.16, a)
    }
  }

  // Project the same sun mask onto asphalt and soil with no extra render pass.
  const occlusion = texture(shade)
  for (const m of [road, floor]) {
    const before = m.onBeforeCompile.bind(m)
    const cache = m.customProgramCacheKey()
    m.customProgramCacheKey = () => cache + '-canyon'
    m.onBeforeCompile = (s, r) => {
      before(s, r)
      s.uniforms.bluffShadow = { value: occlusion }
      s.fragmentShader =
        'uniform sampler2D bluffShadow;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       float lightMask=texture2D(bluffShadow,vec2(.5)+landPos.xz*vec2(1.,-1.)/1536.).r;
       outgoingLight*=mix(vec3(.39,.43,.53),vec3(1.),lightMask);
       #include <opaque_fragment>`,
        )
    }
  }
  road.addEventListener('dispose', () => occlusion.dispose())
  return (x: number, z: number, r: number, h: number, i: number) => {
    if (!reserved(x, z, r)) mesa(x, z, r, h, i)
  }
}
