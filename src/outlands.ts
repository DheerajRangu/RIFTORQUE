import { waystations } from './waystations'
import { ridgeHeight } from './climate-detail'
import { shoulders } from './shoulders'
import { receivesSun } from './lighting'
import { fieldGear } from './field-gear'
import { buildMarsRail } from './mars-rail'
import { marsShower } from './mars-shower'
import { roadside } from './roadside'
import { heistDrive } from './heist-physics'
import { elevation, slope } from './grades.ts'
import { Field, colony, habitat, vergeSite, grove } from './field'
import { bankFloor } from './basin-land'
import { sideRoads, nearLane } from './basin-map'
import { activeRun } from './vault'
import { canyon, forgetTrain } from './ember-terrain'
import { leaves, verge, surface, facade, surfaceTime } from './verges'
import { landscape } from './scenery'
import { themeFor } from './realms'
import * as T from 'three'
import { expedition as e, routeFor, linkFor, boostLevel } from './league'
import { glow, canvas, texture } from './car'
import { mobile } from './mobile'
import { garage, earn } from './garage'

type Cell = { p: T.Vector3; mesh: T.Group; delay: number; spent: boolean; kit: boolean }
export const cells: Cell[] = []
export const obstacles: { x: number; z: number; r: number; h: number; hull?: Float32Array }[] = []
export let marsRail: T.Group | undefined
let shower: ReturnType<typeof marsShower> | undefined
export const park = new T.Group()
// Cull small instanced details in batches every 24 m on mobile. The full
// matrix arrays remain immutable, so returning to a site restores its detail.
export const detailRange = { level: mobile ? 1 : 2 }
let activeLevel = -1
const closeBatches: {
  mesh: T.InstancedMesh
  data: Float32Array
  colors?: Float32Array
  radius: number
}[] = []
function stream(mesh: T.InstancedMesh, radius: number) {
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  closeBatches.push({
    mesh,
    radius,
    data: new Float32Array(mesh.instanceMatrix.array),
    colors: mesh.instanceColor ? new Float32Array(mesh.instanceColor.array) : undefined,
  })
}
const centre = new T.Vector3(Infinity, 0, 0)
function nearby(p: T.Vector3) {
  if (
    !closeBatches.length ||
    (activeLevel === detailRange.level && centre.distanceToSquared(p) < 24 * 24)
  )
    return
  activeLevel = detailRange.level
  centre.copy(p)
  for (const { mesh, data, colors, radius } of closeBatches) {
    const range = radius * [0.64, 0.89, 1.21, 1.67][activeLevel] + Math.min(p.y, 180)
    let end = 0
    const dest = mesh.instanceMatrix.array
    for (let j = 0; j < data.length; j += 16) {
      const dx = data[j + 12] - p.x,
        dz = data[j + 14] - p.z
      if (dx * dx + dz * dz > range * range) continue
      if (colors) {
        const dst = mesh.instanceColor!.array,
          k = (j / 16) * 3,
          l = (end / 16) * 3
        dst[l] = colors[k]
        dst[l + 1] = colors[k + 1]
        dst[l + 2] = colors[k + 2]
      }
      for (let k = 0; k < 16; k++) dest[end++] = data[j + k]
    }
    if (colors) mesh.instanceColor!.needsUpdate = true
    mesh.count = end / 16
    mesh.instanceMatrix.needsUpdate = true
  }
}
let built = 0
let rotors: T.InstancedMesh | undefined
const pads: { p: T.Vector3; cooldown: number }[] = []
const drifters: T.Group[] = []
export const rings: T.Mesh[] = []
export function ringCount(map: number) {
  return [1, 2, 4].filter((bit) => garage.rings[map] & bit).length
}
export function closestRing(p: T.Vector3) {
  let closest: T.Mesh | undefined,
    dist = Infinity
  for (const r of rings) {
    if (r.visible && r.position.distanceToSquared(p) < dist) {
      closest = r
      dist = r.position.distanceToSquared(p)
    }
  }
  return closest?.position
}
let flurryCloud: T.Points | undefined
const dummy = new T.Object3D()
const effects = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 180)
const bits = Array.from({ length: 180 }, () => ({ p: new T.Vector3(), v: new T.Vector3(), age: 9 }))
let next = 0
effects.frustumCulled = false
effects.count = 0
const tint = new T.Color()
const basic = (color: string) => new T.MeshBasicMaterial({ color })
const copper = basic('#ff5c1e'),
  white = basic('#fff8bd'),
  mint = basic('#4effd7')
const basalt = new T.MeshStandardMaterial({ color: '#293543', metalness: 0.56, roughness: 0.43 })
const cube = new T.BoxGeometry()
function box(
  group: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const b = new T.Mesh(cube, m)
  b.scale.set(w, h, d)
  b.position.set(x, y, z)
  group.add(b)
  return b
}
const arch = new T.Group()
for (const s of [-1, 1]) {
  box(arch, basalt, s * 10, 4.5, 0, 0.65, 9, 0.7)
  box(arch, mint, s * 9.64, 4.5, 0, 0.16, 9, 0.74)
  for (let j = 0; j < 3; j++) box(arch, white, s * 10, 1 + j * 0.69, 0, 0.77, 0.15, 0.8)
}
box(arch, mint, 0, 9, 0, 20.5, 0.18, 0.74)
box(arch, white, 0, 0.06, 0, 20, 0.04, 0.54)
const banner = canvas(512, 128)
const label = texture(banner)
const sign = new T.Mesh(
  new T.PlaneGeometry(9.2, 2.3),
  new T.MeshBasicMaterial({ map: label, side: T.DoubleSide }),
)
sign.position.y = 9.4
arch.add(sign)
const marker = new T.Mesh(new T.OctahedronGeometry(1.15), mint)
marker.scale.y = 1.48
arch.add(marker)
let lastLabel = ''
export function updateGate(parent: T.Scene, clock: number) {
  const target = e.route[e.index]
  arch.visible = !!target && e.stage >= 0 && e.route.length !== 1
  if (!arch.visible) return
  if (arch.parent !== parent) parent.add(arch)
  arch.position.copy(target)
  arch.position.y += elevation(e.map, target.x)
  const prev = e.route[e.index - 1] ?? e.origin
  const after = e.route[e.index + 1] ?? target
  arch.rotation.y = Math.atan2(prev.x - after.x, prev.z - after.z)
  marker.rotation.y = clock * 1.9
  marker.position.y = 4.8 + 0.46 * Math.sin(clock * 2.5)
  const title =
    e.index === e.route.length - 1
      ? heistDrive.loan >= 0
        ? 'TUNNEL'
        : 'FINISH'
      : 'GATE   ' + (e.index + 1) + '   /   ' + e.route.length
  if (lastLabel !== title) {
    lastLabel = title
    banner.fillStyle = '#0a1b20'
    banner.fillRect(0, 0, 512, 128)
    banner.font = 'italic bold 52px sans-serif'
    banner.textAlign = 'center'
    banner.fillStyle = '#9effe0'
    banner.fillText(title, 256, 83)
    label.needsUpdate = true
  }
}
const materials = new Map<string, T.Material>()
const geometries = new Map<string, T.BufferGeometry>()
function terrain(id: number) {
  const ice = id === 2
  const theme = themeFor(id)
  let seed = 5512 + id
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const path = routeFor(id),
    shortcut = linkFor(id)
  const field = new Field(park)
  function lift(m: T.Matrix4) {
    const v = m.elements,
      grade = slope(id, v[12])
    v[13] += elevation(id, v[12])
    // Apply the tangent plane to lane paint and pads, leaving poles vertical.
    if (v[13] - elevation(id, v[12]) < 0.3 && Math.abs(v[5]) < 0.48) {
      v[1] += v[0] * grade
      v[9] += v[8] * grade
    }
  }
  const objects = new Map<string, T.Matrix4[]>()
  function put(
    key: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
    tilt = 0,
  ) {
    if (key === 'trunk' && (id === 5 || id === 3))
      grove(field, x, id === 5 ? h * 0.27 : 0, z, id === 5 ? h * 0.9 : h * 1.12, x, id === 3)
    if ((id === 5 || id === 3) && ['canopy', 'bright', 'blush'].includes(key) && w >= 2) return
    const list = objects.get(key) ?? []
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, turn, tilt, 'YXZ')
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    list.push(dummy.matrix.clone())
    objects.set(key, list)
  }
  function mat(key: string, color: string, geo: T.BufferGeometry = cube, lit = false) {
    if (!materials.has(key))
      materials.set(
        key,
        lit ? basic(color) : new T.MeshStandardMaterial({ color, flatShading: true, roughness: 0.83 }),
      )
    geometries.set(key, geo)
  }
  // Vary width by elevation, keeping duplicate seam vertices aligned.
  const rock = new T.CylinderGeometry(ice ? 0.22 : 0.76, 1, 1, 13, 9)
  const attr = rock.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i),
      y = attr.getY(i)
    const r = 1 + Math.sin(11 * x + 17 * z + y * 7) * 0.092 + Math.sin(y * 24) * 0.048
    const rise = ice ? Math.cos(7 * x + 3 * z) * 0.092 * (y + 0.5) : 0
    attr.setXYZ(i, x * r + y * (ice ? 0.41 : 0.16), y + rise, z * r)
  }
  rock.computeVertexNormals()
  mat('stone', ice ? '#667689' : '#a54c33', rock)
  mat('ledge', ice ? '#effcff' : '#df8752', rock)
  mat('dark', ice ? '#343f52' : '#703425', rock)

  mat('lamp', theme?.ink ?? (ice ? '#44ffe0' : '#ffbb50'), cube, true)
  mat('rail', '#434b51')
  mat('trees', '#123734', new T.ConeGeometry(1, 1, 7))
  mat('snow', '#e9faff', new T.ConeGeometry(1, 1, 7))
  mat('edge', '#e1ddd0', cube)
  mat('hazard', [9, 10, 1, 8, 14].includes(id) ? '#cf832d' : (theme?.ink ?? '#ff663e'), cube)
  // Fractured ridges surround the playable area. Each radial cross section
  // shares vertices with its neighbours so there are no gaps at the horizon.
  for (let layer = 0; layer < 2; layer++) {
    const verts: number[] = [],
      rgb: number[] = [],
      faces: number[] = []
    const cols = 430,
      rows = 20
    for (let i = 0; i <= cols; i++) {
      const a = ((i % cols) * Math.PI * 2) / cols
      const crest = ridgeHeight(id, a, layer)
      for (let j = 0; j <= rows; j++) {
        const t = j / rows
        const r = 740 + layer * 260 + Math.sin(a * 53 + j * 0.43) * 8 + Math.cos(a * 21) * 34 + t * 292
        const y =
          -30 +
          t * crest +
          Math.sin(a * 42 + 5 * t) * 12 +
          t * (Math.cos(113 * a + j * 0.39) * 9 + Math.sin(a * 163 + j * 0.55) * 6)
        verts.push(Math.sin(a) * r, y, Math.cos(a) * r)
        const albedo = new T.Color(
          theme
            ? y > 102
              ? theme.stone
              : theme.land
            : ice
              ? y > 124 + 14 * Math.sin(57 * a)
                ? '#e1ebff'
                : '#5c7285'
              : y > 121
                ? '#dc9965'
                : '#804131',
        )
        rgb.push(...albedo.multiplyScalar(0.86 + 0.14 * Math.sin(82 * a + j)).toArray())
        if (i && j) {
          const k = i * (rows + 1) + j
          faces.push(k, k - 1, k - rows - 1, k - 1, k - rows - 2, k - rows - 1)
        }
      }
    }
    const ridge = new T.BufferGeometry()
    ridge.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    ridge.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    ridge.setIndex(faces)
    ridge.computeVertexNormals()
    const mountains = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 1,
    })
    surface(mountains, id, 'rock')
    park.add(new T.Mesh(ridge, mountains))
  }
  // Bake fixed terrain shadows once instead of rendering another 3D pass per frame.
  const ground = canvas(1536, 1536)
  ground.fillStyle = theme?.land ?? (ice ? '#c7d7ed' : '#c38253')
  ground.fillRect(0, 0, 1536, 1536)
  const shade = texture(ground)
  const floor = new T.Mesh(
    id === 1 ? bankFloor() : new T.PlaneGeometry(1536, 1536, 256, 1),
    new T.MeshStandardMaterial({ map: shade }),
  )
  if (id !== 1) {
    const pos = floor.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setZ(i, elevation(id, pos.getX(i)))
    floor.geometry.computeVertexNormals()
  }
  surface(floor.material, id, 'floor')
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.025
  park.add(floor)
  let detailSeed = 71
  const noise = () => (detailSeed = (Math.imul(detailSeed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < 34000; j++) {
    ground.fillStyle = j % 2 ? '#fff3df19' : '#33163313'
    ground.fillRect(1536 * noise(), 1536 * noise(), 2 + noise() * 11, 1 + noise() * 3)
  }
  if (id === 11) {
    ground.strokeStyle = '#3a6074'
    ground.lineWidth = 1.3
    for (let k = 0; k < 1536; k += 26) {
      ground.strokeRect(k, 0, 26, 1536)
      ground.strokeRect(0, k, 1536, 26)
    }
  }
  if (id === 6) {
    ground.strokeStyle = '#ff5711'
    for (let j = 0; j < 45; j++) {
      ground.beginPath()
      let x = noise() * 1536,
        y = noise() * 1536
      ground.moveTo(x, y)
      for (let k = 0; k < 21; k++) ground.lineTo((x += noise() * 40 - 13), (y += noise() * 48 - 22))
      ground.lineWidth = noise() * 3 + 1
      ground.stroke()
    }
  }
  const stone = canvas(256, 256)
  for (let j = 0; j < 256; j++) {
    const v = 180 + Math.round(noise() * 30 + 19 * Math.sin(j * 0.33) + 13 * Math.cos(j * 0.78))
    stone.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
    stone.fillRect(0, j, 256, 1)
  }
  const strata = texture(stone)
  for (const key of ['stone', 'dark', 'ledge']) {
    const m = materials.get(key) as T.MeshStandardMaterial
    m.map = strata
  }
  // Keep the seeded obstacle layout independent of the background meshes.
  for (let i = 0; i < 288; i++) rand()
  const asphalt = canvas(256, 256)
  const data = asphalt.createImageData(256, 256)
  for (let i = 0; i < data.data.length; i += 4) {
    const v = rand() * 40 + 39 - 9 * Math.cos((i % 1024) * 0.031)
    data.data.set([v, v + 6, v + 12, 255], i)
  }
  asphalt.putImageData(data, 0, 0)
  const map = texture(asphalt)
  map.wrapT = map.wrapS = T.RepeatWrapping
  const road = new T.MeshStandardMaterial({
    map,
    color: theme
      ? id === 13
        ? '#ffcbe2'
        : id === 12
          ? '#89deea'
          : id === 14
            ? '#9b62d3'
            : '#dbe0eb'
      : ice
        ? '#adceef'
        : '#ddd3ce',
    roughness: ice ? 0.29 : [4, 7, 8, 14].includes(id) ? 0.38 : 0.72,
    side: T.DoubleSide,
  })
  surface(road, id, 'road')
  const strip = (line: T.Vector3[], wide: number, level: number, material = road) => {
    const xyz: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    let l = 0
    for (let i = 0; i < line.length; i++) {
      const p = line[i],
        a = line[i - 1] ?? (line === path ? line.at(-2)! : p),
        b = line[i + 1] ?? (line === path ? line[1] : p)
      const heading = Math.atan2(b.x - a.x, b.z - a.z)
      const dx = Math.cos(heading),
        dz = -Math.sin(heading)
      for (const sign of [-1, 1]) {
        xyz.push(
          p.x + sign * wide * dx,
          level + elevation(id, p.x + sign * wide * dx),
          p.z + sign * wide * dz,
        )
        uv.push(id === 1 ? (1 + sign) * 0.5 : sign, l / (id === 1 ? 28 : 13))
      }
      if (i === line.length - 1) break
      const size = p.distanceTo(b),
        x = (p.x + b.x) / 2,
        z = (p.z + b.z) / 2
      const turn = Math.atan2(b.x - p.x, b.z - p.z)
      const j = i * 2
      idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
      if (line === path && id !== 1) {
        if (i % 6 === 0 && ![3, 5, 11, 12, 13].includes(id)) {
          for (const side of [-1, 1]) {
            const offset = side * (wide + 3.2)
            const px = x + offset * Math.cos(turn),
              pz = z - offset * Math.sin(turn)
            put('rail', px, 2.5, pz, 0.23, 5, 0.23)
            put('hazard', px, 4.8, pz, 1.3, 0.44, 0.23, turn)
            put('edge', px, 4.3, pz, 1.3, 0.21, 0.24, turn)
          }
        }
        if (i % 2 === 0)
          for (const shift of [-6.7, 6.7])
            put(
              'edge',
              x + shift * Math.cos(turn),
              level + 0.015,
              z - shift * Math.sin(turn),
              0.15,
              0.02,
              size * 0.64,
              turn,
            )
        for (const shift of [-0.16, 0.16])
          put(
            'hazard',
            x + shift * Math.cos(turn),
            level + 0.013,
            z - shift * Math.sin(turn),
            0.115,
            0.015,
            size + 0.1,
            turn,
          )
        for (const sign of [-1, 1]) {
          const sx = x + sign * (wide - 0.32) * Math.cos(turn),
            sz = z - sign * (wide - 0.32) * Math.sin(turn)
          put('edge', sx, level + 0.015, sz, 0.21, 0.022, size + 0.14, turn)
          if (i % 4 === 0) {
            put('rail', sx, 1.1, sz, 0.19, 2.2, 0.19)
            put('lamp', sx, 2.17, sz, 0.32, 0.48, 0.32)
          }
        }
      }
      l += size
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    park.add(new T.Mesh(geo, material))
  }
  strip(path, 14, 0.016)
  strip(
    Array.from({ length: 97 }, (_, i) => shortcut[0].clone().lerp(shortcut[1], i / 96)),
    8,
    0.009,
  )
  if (id === 1) {
    const gravel = new T.MeshStandardMaterial({ color: '#b6825b', side: T.DoubleSide, roughness: 1 })
    const c = canvas(512, 512)
    const chips = c.createImageData(512, 512)
    for (let i = 0; i < 512 ** 2; i++) {
      const x = i % 512,
        y = i >> 9,
        v =
          182 +
          noise() * 72 -
          (Math.cos(0.08 * x + Math.sin(y * 0.01227) * 0.38) > 0.73 ? 28 : 0) -
          Math.abs(256 - x) * 0.13
      chips.data.set([v, v, v, 255], i * 4)
    }
    c.putImageData(chips, 0, 0)
    gravel.map = texture(c)
    gravel.map.wrapT = T.RepeatWrapping
    surface(gravel, 1, 'floor')
    sideRoads.forEach((l, i) => {
      if (i === 0) {
        strip(l.slice(0, 109), 8, 0.009)
        strip(l.slice(108, 257), 8, 0.009, gravel)
        strip(l.slice(256), 8, 0.009)
      } else strip(l, 8, 0.009 + i * 0.002)
    })
  }
  const populate =
    id === 1
      ? canyon(park, path, put, mat, materials, road, floor.material, obstacles)
      : theme
        ? landscape(id, path, put, mat, obstacles)
        : undefined
  if (theme) {
    const hoop = new T.TorusGeometry(12, 0.65, 7, 48)
    const metal = basic('#ffe069')
    for (const [j, idx] of [21, 143, 262].entries()) {
      const p = path[idx],
        ahead = path[idx + 1]
      const ring = new T.Mesh(hoop, metal)
      ring.position.set(p.x, [42, 85, 60][j], p.z)
      ring.rotation.y = Math.atan2(ahead.x - p.x, ahead.z - p.z)
      park.add(ring)
      rings.push(ring)
    }
    const padColor = { dash: '#ffbd3d', pulse: '#ff6a22', jam: '#60d9ff', warp: '#55efb2' }[theme.pad]
    mat('pad', padColor, cube, true)
    mat('base', '#152638')
    for (let i = 9; i < 360; i += 30) {
      const p = path[i],
        n = path[i + 1],
        a = Math.atan2(n.x - p.x, n.z - p.z)
      pads.push({ p: p.clone().setY(elevation(id, p.x)), cooldown: 0 })
      put('base', p.x, 0.047, p.z, 9, 0.035, 11, a)
      for (const side of [-1, 1]) {
        put(
          'pad',
          p.x + side * 4.15 * Math.cos(a),
          0.072,
          p.z - side * 4.15 * Math.sin(a),
          0.23,
          0.035,
          10.6,
          a,
        )
        for (const k of [-3, 0, 3]) {
          const dx = side * 1.73,
            dz = k
          put(
            'pad',
            p.x + dx * Math.cos(a) + dz * Math.sin(a),
            0.073,
            p.z + dz * Math.cos(a) - dx * Math.sin(a),
            3.86,
            0.025,
            0.72,
            a - side * 0.4,
          )
        }
      }
    }
  }
  const across = new T.Line3(...([shortcut[0], shortcut[1]] as [T.Vector3, T.Vector3]))
  const q = new T.Vector3(),
    test = new T.Vector3()
  for (let i = 0; i < (theme ? 280 : 460); i++) {
    const x = rand() * 1280 - 640,
      z = rand() * 1280 - 640
    const r = 9 + rand() * 36,
      h = 15 + rand() * 83
    test.set(x, 0, z)
    if (
      path.some((p) => p.distanceToSquared(test) < (r + 30) ** 2) ||
      across.closestPointToPoint(test, true, q).distanceTo(test) < r + 18
    )
      continue
    if ((id === 10 && i % 4 !== 0) || (id === 9 && i % 3 !== 0)) {
      if (i % 5 !== 0) {
        const add = field.local(x, z, i)
        const c = id === 10 ? 0xb25d38 : 0x86838a
        for (let j = 0; j < 6; j++)
          add(
            c,
            Math.sin(j * 2.3) * r * 0.38,
            0,
            Math.cos(j * 2.3) * r * 0.4,
            r * 0.96,
            h * (0.17 + 0.081 * j),
            r * 0.95,
            'rock',
            j,
          )
        obstacles.push({ x, z, r: r * 0.54, h: h * 0.24 })
        continue
      }
      const size = Math.min(20, r * (id === 10 ? 0.49 : 0.66))
      habitat(field, x, z, size, i * 1.5, id === 9, i)
      obstacles.push({ x, z, r: size, h: size * 1.06 })
      continue
    }
    if (id === 3 && i % 6) {
      grove(field, x, 0, z, 13 + h * 0.18, i, true)
      obstacles.push({ x, z, r: 1.52, h: 14 })
      continue
    }
    if (id === 5) {
      const t = 36 + h * 0.79
      grove(field, x, t * 0.24, z, t * 0.8, i)
      put('cap', x, t * 0.3, z, 2.2, t * 0.6, 2.2, i)
      obstacles.push({ x, z, r: 1.75, h: t })
      continue
    }
    if (populate) {
      populate(x, z, r, h, i)
      continue
    }
    if (ice && (i % 3 || Math.hypot(x, z) < 204)) {
      if (Math.hypot(x, z) < 160) continue
      for (let j = 0; j < 6; j++) {
        const tx = x + rand() * 12,
          tz = z + rand() * 12,
          th = 7 + rand() * 13
        grove(field, tx, 0, tz, th, j, false, true)
      }
      obstacles.push({ x: x + 6, z: z + 6, r: 7, h: 14 })
    } else {
      put('stone', x, h * 0.5, z, r, h, r, i)
      if (ice) {
        put(
          'ledge',
          x + Math.cos(i) * r * 0.105,
          h * 0.81,
          z - Math.sin(i) * r * 0.105,
          r * 0.51,
          h * 0.41,
          r * 0.51,
          i,
        )
      } else {
        put('dark', x, h * 0.42, z, r * 0.94, h * 0.102, r * 0.94, i)
        put('ledge', x, h * 0.94, z, r * 0.84, h * 0.15, r * 0.84, i)
        put('ledge', x, h * 0.16, z, r * 1.04, h * 0.09, r * 1.04, i)
      }
      for (let j = 0; j < 7; j++) {
        const size = 1.5 + noise() * 5.5,
          angle = noise() * Math.PI * 2
        put(
          'stone',
          x + r * Math.sin(angle),
          size * 0.31,
          z + r * Math.cos(angle),
          size,
          size,
          size * 0.78,
          angle,
        )
      }
      obstacles.push({ x, z, r: r * 0.9, h })
    }
  }
  if (id === 9 || id === 10) {
    for (let i = 4; i < 360; i += 14) {
      const p = path[i],
        next = path[i + 1],
        a = Math.atan2(next.x - p.x, next.z - p.z)
      const s = i % 4 ? 1 : -1
      const x = p.x + 36 * s * Math.cos(a),
        z = p.z - 36 * s * Math.sin(a)
      if (
        path.some((q) => Math.hypot(x - q.x, z - q.z) < 28) ||
        across.closestPointToPoint(test.set(x, 0, z), true, q).distanceTo(test) < 26 ||
        obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 9)
      )
        continue
      colony(field, p.x, p.z, a, s, id === 9, i)
      obstacles.push({ x, z, r: 7.3 + (i % 3) * 0.92, h: 9 })
    }
  }
  const clusters: T.Vector3[] = []
  for (let i = 2; i < 360; i += id === 14 ? 5 : 7) {
    const p = path[i],
      next = path[i + 1],
      a = Math.atan2(next.x - p.x, next.z - p.z)
    for (const s of [-1, 1]) {
      const n = i * 2 + (s > 0 ? 1 : 0)
      const x = p.x + Math.cos(a) * s * 22,
        z = p.z - Math.sin(a) * s * 22
      if (
        path.some((pt, j) => Math.abs(i - j) > 5 && Math.hypot(x - pt.x, z - pt.z) < 19) ||
        across.closestPointToPoint(test.set(x, 0, z), true, q).distanceTo(test) < 19
      )
        continue
      if (id === 1 && nearLane(x, z, 13)) continue
      if (id === 14) {
        const bx = p.x + Math.cos(a) * s * 32,
          bz = p.z - Math.sin(a) * s * 32
        if (
          path.some((q) => Math.hypot(q.x - bx, q.z - bz) < 27) ||
          obstacles.some((o) => Math.hypot(o.x - bx, o.z - bz) < o.r + 10)
        )
          continue
        obstacles.push({ x: bx, z: bz, r: 10, h: 24 + (n % 6) * 9 })
      }
      // Save each dense verge footprint so new landmarks can occupy the gaps.
      if (id > 1 && id !== 14) {
        const centre = [2, 3, 5].includes(id) ? 29 : [9, 10].includes(id) ? 27 : 22
        clusters.push(new T.Vector3(p.x + s * Math.cos(a) * centre, 0, p.z - s * Math.sin(a) * centre))
      }
      vergeSite(field, id, p.x, p.z, a, s, n)
    }
  }
  waystations(field, id, path, shortcut, obstacles, clusters)
  field.build()
  for (const mesh of park.children)
    if (mesh instanceof T.InstancedMesh && mesh.userData.field) {
      const m = new T.Matrix4()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        lift(m)
        mesh.setMatrixAt(i, m)
      }
      stream(mesh, id === 14 ? 365 : id === 12 ? 142 : 300)
    }
  shoulders(id,path,mat,put)
  const vergeMaterial=materials.get('shoulder')
  if(vergeMaterial instanceof T.MeshStandardMaterial){
    vergeMaterial.vertexColors=true
    vergeMaterial.side=T.DoubleSide
    receivesSun(vergeMaterial)
  }
  verge(id, path, put, mat, ground)
  roadside(id, path, put, mat, shortcut)
  if (objects.has('blade')) leaves(materials.get('blade') as T.MeshStandardMaterial, id)
  for (const key of [
    'body',
    'cap',
    'column',
    'canopy',
    'peak',
    'boulder',
    'trunk',
    'stone',
    'ledge',
    'dark',
    'trees',
    'snow',
    'bright',
    'crystal',
  ]) {
    const material = materials.get(key)
    if (material instanceof T.MeshStandardMaterial && objects.has(key)) {
      if (id === 14 && key === 'body') facade(material, id)
      else surface(material, id, 'rock')
      if (key === 'crystal' || id === 13) {
        material.roughness = 0.21
        material.metalness = 0.39
      }
    }
  }
  if (ice || theme?.particles) {
    const flurry = new T.BufferGeometry()
    const flakes = new Float32Array((mobile ? 720 : 2200) * 3)
    for (let i = 0; i < flakes.length; i++) flakes[i] = (rand() - 0.5) * 60
    flurry.setAttribute('position', new T.BufferAttribute(flakes, 3))
    const snow = new T.Points(
      flurry,
      new T.PointsMaterial({
        color: theme?.particles || '#eefaff',
        size: 0.081,
        transparent: true,
        opacity: 0.77,
        depthWrite: false,
      }),
    )
    flurryCloud = snow
    park.add(snow)
  }
  if (id === 12) {
    const jelly = new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.56)
    const bell = new T.MeshBasicMaterial({
      color: '#f196ff',
      transparent: true,
      opacity: 0.68,
      side: T.DoubleSide,
      depthWrite: false,
    })
    const string = new T.CylinderGeometry(0.12, 0.04, 1, 5)
    const glowMat = basic('#81f9ff')
    for (let j = 0; j < 7; j++) {
      const group = new T.Group()
      const top = new T.Mesh(jelly, bell)
      top.scale.set(10, 8, 10)
      group.add(top)
      for (let k = 0; k < 6; k++) {
        const tentacle = new T.Mesh(string, glowMat)
        tentacle.position.set(6 * Math.sin(k), -9, 6 * Math.cos(k))
        tentacle.scale.y = 18 + Math.sin(k) * 4
        group.add(tentacle)
      }
      group.scale.setScalar(0.8 + j * 0.11)
      park.add(group)
      drifters.push(group)
    }
  }
  if (ice) {
    const lake = new T.Mesh(
      new T.CircleGeometry(172, 80),
      new T.MeshPhysicalMaterial({ color: '#4c90ad', roughness: 0.19, metalness: 0.48, clearcoat: 0.7 }),
    )
    surface(lake.material, id, 'ice')
    lake.rotation.x = -Math.PI / 2
    lake.position.y = 0.002
    park.add(lake)
  } else if (!theme) {
    rotors = new T.InstancedMesh(cube, basic('#fff3da'), 36)
    rotors.frustumCulled = false
    park.add(rotors)
    for (let j = 0; j < 12; j++) {
      const x = -731 + (j % 4) * 57,
        z = 297 + Math.floor(j / 4) * 70
      put('rail', x, 26, z, 1.8, 52, 1.8)
      put('hazard', x, 52, z, 3, 3, 3)
      obstacles.push({ x, z, r: 1.2, h: 52 })
    }
  }
  for (const [key, matrices] of objects) {
    const mesh = new T.InstancedMesh(geometries.get(key)!, materials.get(key)!, matrices.length)
    matrices.forEach((m, i) => {
      lift(m)
      mesh.setMatrixAt(i, m)
    })
    if (!['edge', 'hazard', 'lamp', 'blade', 'bright', 'brush', 'trees', 'snow', 'glow'].includes(key))
      mesh.layers.enable(2)
    if (!['blade', 'boulder', 'bright', 'brush','shoulder'].includes(key)) {
      mesh.layers.enable(3)
      mesh.layers.enable(5)
    }
    if (key === 'shoulder') stream(mesh, 104)
    else if (
      [
        'brush',
        'blade',
        'boulder',
        'bright',
        'solar',
        'siding',
        'pipe',
        'rail',
        'hazard',
        'edge',
        'lamp',
        'outcrop',
        'alloy',
        'hot',
      ].includes(key)
    )
      stream(mesh, 215)
    else if (
      [
        'stone',
        'dark',
        'ledge',
        'canopy',
        'blush',
        'gold',
        'trunk',
        'tile',
        'haloRim',
        'post',
        'bulb',
        'light',
        'trim',
        'ruby',
        'ivy',
        'cap',
        'body',
        'column',
        'crystal',
        'trees',
        'snow',
        'orb',
        'halo',
        'tip',
        'peak',
      ].includes(key) ||
      key.startsWith('mesa')
    )
      stream(mesh, 540)
    park.add(mesh)
  }
  ground.save()
  ground.translate(768, 768)
  for (const o of obstacles) {
    const l = Math.max(5, o.r * 1.9)
    const patch = ground.createRadialGradient(o.x, o.z, 0, o.x, o.z, l)
    patch.addColorStop(0, '#120918bf')
    patch.addColorStop(1, '#100c1900')
    ground.fillStyle = patch
    ground.fillRect(o.x - l, o.z - l, l * 2, l * 2)
    ground.fillStyle = ice ? '#18244246' : '#2215294b'
    ground.beginPath()
    ground.ellipse(o.x + 0.36 * o.h, o.z - 0.135 * o.h, o.r + 0.4 * o.h, o.r, -0.36, 0, Math.PI * 2)
    ground.fill()
  }
  ground.restore()
  shade.needsUpdate = true
  const finish = id === 1 ? '#873d20' : ice ? '#355476' : id === 10 ? '#a05032' : '#324355'
  const crate = fieldGear(true, finish), tank = fieldGear(false, finish)
  const group = new T.Group()
  for (let i = 0; i < 36; i++) {
    const p = path[10 * i + 4],
      a = path[10 * i + 5]
    const tangent = Math.atan2(a.x - p.x, a.z - p.z)
    for (let j = 0; j < 3; j++) {
      const kit = j === 2
      const s = (i % 2 ? 1 : -1) * (kit ? -5 : 9 + j * 6)
      const position = new T.Vector3(p.x + Math.cos(tangent) * s, 0, p.z - Math.sin(tangent) * s)
      const mesh = (kit ? crate : tank).clone()
      position.y = elevation(id, position.x)
      mesh.position.copy(position)
      mesh.rotation.y = tangent
      if (!kit) {
        ground.fillStyle = '#17101c99'
        ground.beginPath()
        ground.ellipse(768 + position.x + 0.8, 768 + position.z, 2.17, 1.35, -0.28, 0, Math.PI * 2)
        ground.fill()
      }
      const light = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          color: kit ? '#38ffad' : '#ff6518',
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      light.position.y = kit ? 0.76 : 2.45
      light.scale.setScalar(id === 1 ? 2 : kit ? 5 : 7)
      mesh.add(light)
      group.add(mesh)
      cells.push({ mesh, p: position, kit, delay: 0, spent: false })
    }
  }
  park.add(group, effects)
}
export function loadPark() {
  if (built !== e.map) {
    if (built) {
      const meshAssets = new Set<T.BufferGeometry>()
      const surfaceAssets = new Set<T.Material>()
      const mapAssets = new Set<T.Texture>()
      park.traverse((o) => {
        if (o === effects) return
        if (o instanceof T.InstancedMesh) o.dispose()
        if (o.userData.field) return
        if (o instanceof T.Mesh || o instanceof T.Points) {
          if (o.geometry !== cube) meshAssets.add(o.geometry)
          if (o.material.map) mapAssets.add(o.material.map)
          if (
            o.material !== mint &&
            o.material !== basalt &&
            o.material !== white &&
            o.material !== copper
          )
            surfaceAssets.add(o.material)
        }
        if (o instanceof T.Sprite) surfaceAssets.add(o.material)
      })
      for (const asset of [...meshAssets, ...surfaceAssets, ...mapAssets]) asset.dispose()
      forgetTrain()
      rotors = undefined
      flurryCloud = undefined
      park.clear()
      materials.clear()
      geometries.clear()
    }
    obstacles.length = cells.length = pads.length = drifters.length = 0
    rings.length = 0
    closeBatches.length = 0
    centre.x = Infinity
    if (e.map) terrain(e.map)
    marsRail = e.map === 10 ? buildMarsRail(park) : undefined
    shower = e.map === 10 ? marsShower(park) : undefined
    built = e.map
  }
  if (e.map)
    for (const c of cells) {
      c.spent = false
      c.delay = 0
    }
  rings.forEach((r, k) => (r.visible = e.stage < 0 && !(garage.rings[e.map] & (1 << k))))
  for (const pad of pads) pad.cooldown = 0
  for (const b of bits) b.age = 9
  effects.count = 0
}
export function detonate(p: T.Vector3, radius: number) {
  if (!e.map) return
  for (const c of cells) if (!c.kit && !c.spent && c.p.distanceToSquared(p) < radius ** 2) c.delay = 0.01
}
export function parkStep(
  p: T.Vector3,
  dt: number,
  now: number,
  s: { damage: number; fuel: number; speed: number },
  boom: (point: T.Vector3) => void,
  jam: () => void = () => {},
  blast: () => void = () => {},
  meteorImpact?: (p: T.Vector3) => void,
) {
  if (!e.map) return
  nearby(p)
  shower?.(p, dt, s.speed, meteorImpact)
  if (marsRail) marsRail.position.x = (marsRail.position.x + dt * 32 + 840) % 1680 - 840
  surfaceTime.value = now
  if (rotors) {
    for (let j = 0; j < 36; j++) {
      const station = Math.floor(j / 3),
        angle = station + now * 0.88 + (j * 2 * Math.PI) / 3
      dummy.position.set(
        -731 + (station % 4) * 57 + Math.sin(angle) * 10,
        52 + Math.cos(angle) * 10,
        299 + Math.floor(station / 4) * 70,
      )
      dummy.rotation.set(0, 0, -angle)
      dummy.scale.set(1.2, 20, 0.65)
      dummy.updateMatrix()
      rotors.setMatrixAt(j, dummy.matrix)
    }
    rotors.instanceMatrix.needsUpdate = true
  }
  const theme = themeFor(e.map)
  if (theme) {
    if (activeRun())
      rings.forEach((r) => {
        r.visible = false
      })
    else if (e.stage < 0)
      rings.forEach((r, k) => {
        if (!r.visible || r.position.distanceToSquared(p) > 11.9 ** 2) return
        garage.rings[e.map] |= 1 << k
        const award = ringCount(e.map) === 3 ? 200 : 75
        earn(award)
        r.visible = false
        s.fuel = 100
        e.message = 'Sky ring ' + ringCount(e.map) + '/3 • +' + award + ' CR'
        e.show = 1.65
      })
    for (const pad of pads) {
      pad.cooldown -= dt
      if (pad.cooldown > 0 || Math.abs(s.speed) < 4 || pad.p.distanceToSquared(p) > 22) continue
      pad.cooldown = 8
      if (theme.pad === 'dash') {
        e.dash = 1.35
        e.message = 'Dash • hold gas'
      }
      if (theme.pad === 'warp') {
        s.damage = Math.max(0, s.damage - 15)
        s.fuel = 100
        e.message = 'Recharge • hull + nitro'
      }
      if (theme.pad === 'jam') {
        jam()
        e.message = 'Police jammed • 4s'
      }
      if (theme.pad === 'pulse') {
        detonate(p, 48)
        blast()
        e.message = 'Chain blast'
      }
      e.show = 1.05
    }
  }
  drifters.forEach((g, i) => {
    g.position.set(
      (i % 2 ? 1 : -1) * (49 + 32 * Math.sin(now * 0.12 + i)),
      49 + 18 * Math.sin(now * 0.36 + i),
      303 - i * 104,
    )
    g.rotation.z = 0.18 * Math.sin(now * 0.6 + i)
    g.children[0].scale.y = 7 + 2 * Math.sin(now * 1.7 + i)
  })
  if (flurryCloud) {
    const a = flurryCloud.geometry.attributes.position
    const last = flurryCloud.position
    const dx = last.x - p.x,
      dy = last.y - p.y,
      dz = last.z - p.z
    const wrap = (v: number) => v - 60 * Math.floor((v + 30) / 60)
    for (let i = 0; i < a.count; i++)
      a.setXYZ(
        i,
        wrap(a.getX(i) + dx + dt),
        wrap(a.getY(i) + dy - dt * (e.map === 6 || e.map === 12 ? -1 : 1) * (1.2 + (i % 4) * 0.3)),
        wrap(a.getZ(i) + dz),
      )
    a.needsUpdate = true
    last.copy(p)
  }
  for (const c of cells) {
    const distance = c.p.distanceToSquared(p)
    if (!c.spent && distance < (c.kit ? 22 : 12)) {
      if (c.kit) {
        if (s.damage > 0 || s.fuel < 96) {
          s.damage = Math.max(0, s.damage - 18 - boostLevel(4) * 6)
          s.fuel = 100
          c.spent = true
          c.delay = 20
          e.message = 'Supply • hull + nitro'
          e.show = 1
        }
      } else if (Math.abs(s.speed) > 2) c.delay = 0.01
    }
    if (c.kit && c.spent && (c.delay -= dt) <= 0) c.spent = false
    if (!c.kit && !c.spent && c.delay > 0 && (c.delay -= dt) <= 0) {
      c.spent = true
      e.broken++
      boom(c.p)
      for (const n of cells)
        if (!n.kit && !n.spent && !n.delay && n.p.distanceToSquared(c.p) < 11 ** 2) n.delay = 0.18
      for (let j = 0; j < 25; j++) {
        const bit = bits[next++ % bits.length]
        bit.age = 0
        bit.p.copy(c.p)
        bit.p.y += 1.6
        bit.v.set(Math.random() * 18 - 9, Math.random() * 14, Math.random() * 18 - 9)
      }
      if (e.broken % 2 === 0) {
        earn(10)
        e.message = 'Chain reaction  +10 CR'
        e.show = 1
      }
    }
    c.mesh.visible = !c.spent && distance < (mobile ? 145 : 220) ** 2
    if (e.map !== 1 && c.kit && c.mesh.visible) {
      c.mesh.rotation.y = now * 1.7
      c.mesh.position.y = c.p.y + 0.4 + 0.26 * Math.sin(now * 3)
    }
  }
  effects.count = 0
  for (const b of bits) {
    if (b.age > 1.65) continue
    b.age += dt
    b.v.y -= 16 * dt
    b.p.addScaledVector(b.v, dt)
    const ground = elevation(e.map, b.p.x) + 0.12
    if (b.p.y < ground) {
      b.v.y *= -0.38
      b.p.y = ground
    }
    dummy.position.copy(b.p)
    dummy.rotation.set(b.age * 6, b.age * 4, 0)
    dummy.scale.set(0.28, 0.19, 0.52)
    dummy.updateMatrix()
    effects.setMatrixAt(effects.count, dummy.matrix)
    effects.setColorAt(
      effects.count++,
      tint.setHex(b.age < 0.25 ? 0xffdf6b : b.age < 0.64 ? 0xff5522 : 0x252934),
    )
  }
  if (effects.count) effects.instanceMatrix.needsUpdate = effects.instanceColor!.needsUpdate = true
}
