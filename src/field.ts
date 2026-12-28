import * as T from 'three'
import asphalt from './pavement.webp?inline'
import sandstone from './ember-rock.webp?inline'
import { mobile } from './mobile'

const loader = new T.TextureLoader()
export const pavement = loader.load(asphalt)
export const strata = loader.load(sandstone)
for (const tex of [pavement, strata]) {
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = mobile ? 2 : 8
}
const chassis = new T.MeshStandardMaterial({ roughness: 0.54, metalness: 0.26 })
const lit = new T.MeshBasicMaterial()
const mineral = new T.MeshStandardMaterial({ roughness: 0.94, flatShading: true })
function detail(m: T.MeshStandardMaterial, hard: boolean) {
  m.customProgramCacheKey = () => (hard ? 'alloy-skin' : 'mineral-skin')
  m.onBeforeCompile = (s) => {
    s.uniforms.detailTex = { value: hard ? pavement : strata }
    s.vertexShader =
      'varying vec3 site;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec4 elem=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 elem=instanceMatrix*elem;
 #endif
 site=(modelMatrix*elem).xyz;
 #include <project_vertex>`,
      )
    s.fragmentShader =
      'uniform sampler2D detailTex;varying vec3 site;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec2 wall=vec2(site.x+site.z*.85,site.y+site.z*.13);
 vec3 grit=texture2D(detailTex,(wall+site.xz*.2)*.085).rgb;
 diffuseColor.rgb*=mix(.46,1.,smoothstep(-.06,1.6,site.y));
 ${
   hard
     ? `vec2 seams=abs(fract(wall*vec2(.354,.667))-.5)/max(vec2(.0001),fwidth(wall)*.47);
 diffuseColor.rgb*=(.84+.3*grit.r)*(1.-.25*(1.-smoothstep(.0,1.,min(seams.x,seams.y))));`
     : `float grain=dot(grit,vec3(.55,.35,.1));
 diffuseColor.rgb*=.39+grain*1.43;`
 }
 `,
      )
  }
}
detail(chassis, true)
detail(mineral, false)
const block = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 18),
  cap = new T.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
const reflector = new T.LatheGeometry(
  Array.from({ length: 13 }, (_, j) => new T.Vector2(j / 24, 0.16 * (j / 12) ** 2)), 32,
).rotateX(Math.PI / 2)
const foil = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.4, metalness: 0.45 })
const fractured = new T.IcosahedronGeometry(0.5, 1)
const pos = fractured.attributes.position
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
    y = pos.getY(i),
    z = pos.getZ(i)
  const k = 1 + 0.17 * Math.sin(19 * x + 13 * z + 9 * y) + 0.14 * Math.cos(9 * y - 13 * z)
  pos.setXYZ(i, x * k, y * k, z * k)
}
fractured.computeVertexNormals()
const glass = new T.MeshStandardMaterial({ roughness: 0.18, metalness: 0.65, color: 0x95b2c5 })
type Batch = { g: T.BufferGeometry; m: T.Material; values: T.Matrix4[]; colors: number[] }
// Static meshes share GPU buffers across the course and city. Instance data belongs to one site.
export class Field {
  private groups = new Map<string, Batch>()
  private dummy = new T.Object3D()
  constructor(public root: T.Group) {}
  piece(
    g: T.BufferGeometry,
    m: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    roll = 0,
    pitch = 0,
  ) {
    const key = g.uuid + m.uuid
    let group = this.groups.get(key)
    if (!group) {
      group = { g, m, values: [], colors: [] }
      this.groups.set(key, group)
    }
    const o = this.dummy
    o.position.set(x, y, z)
    o.rotation.set(pitch, yaw, roll, 'YXZ')
    o.scale.set(w, h, d)
    o.updateMatrix()
    group.values.push(o.matrix.clone())
    group.colors.push(c)
  }
  dish(x: number, y: number, z: number, yaw: number) {
    this.piece(reflector, foil, 0xbdcbd4, x, y, z, 13, 13, 13, yaw)
  }
  build() {
    for (const { g, m, values, colors } of this.groups.values()) {
      const mesh = new T.InstancedMesh(g, m, values.length)
      mesh.userData.field = true
      const color = new T.Color()
      values.forEach((v, i) => {
        mesh.setMatrixAt(i, v)
        mesh.setColorAt(i, color.setHex(colors[i]))
      })
      mesh.layers.enable(3)
      mesh.layers.enable(5)
      if (m !== lit && g !== plane) mesh.layers.enable(2)
      this.root.add(mesh)
    }
    this.groups.clear()
  }
  local(x: number, z: number, a = 0) {
    const ca = Math.cos(a),
      sa = Math.sin(a)
    return (
      c: number,
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      kind: 'box' | 'lamp' | 'glass' | 'rock' | 'pipe' | 'dome' = 'box',
      turn = 0,
      roll = 0,
      pitch = 0,
    ) => {
      const g = kind === 'pipe' ? tube : kind === 'dome' ? cap : kind === 'rock' ? fractured : block
      this.piece(
        g,
        kind === 'rock' ? mineral : kind === 'glass' ? glass : kind === 'lamp' ? lit : chassis,
        c,
        x + u * ca + v * sa,
        y,
        z - u * sa + v * ca,
        w,
        h,
        d,
        a + turn,
        roll,
        pitch,
      )
    }
  }
}
const seal = 0x282d32,
  enamel = 0xdedacd,
  frame = 0x696d71
export function habitat(
  f: Field,
  x: number,
  z: number,
  r: number,
  a: number,
  lunar: boolean,
  n: number,
) {
  const add = f.local(x, z, a),
    accent = lunar ? 0x9aa7bb : 0xc95726
  const h = r * (lunar ? 0.53 : 0.76)
  add(frame, 0, 0.61, 0, 2 * r, 1.22, 2 * r, 'pipe')
  add(enamel, 0, h * 0.54, 0, r * 1.92, h, r * 1.92, 'pipe')
  for (const [t, w, c] of [
    [0.21, 0.14, accent],
    [0.59, 0.27, seal],
    [0.85, 0.048, frame],
    [1.02, 0.11, enamel],
  ]) {
    add(c, 0, h * t, 0, 1.97 * r, h * w, 1.97 * r, 'pipe')
  }
  add(lunar ? 0xaaaebb : 0xebe0cc, 0, 1.07 * h, 0, 1.83 * r, h * (lunar ? 1.54 : 0.65), 1.83 * r, 'dome')
  for (let j = 0; j < 18; j++) {
    const k = ((j + 0.5) * Math.PI) / 9
    const u = Math.sin(k) * r * 0.975,
      v = Math.cos(k) * r * 0.975
    add(frame, u, h * 0.58, v, r * 0.038, h * 0.92, 0.28, 'box', k)
    add(
      j % 5 === n % 5 ? 0xffcd8e : 0x628299,
      u,
      h * 0.59,
      v,
      r * 0.24,
      h * 0.13,
      0.21,
      j % 5 === n % 5 ? 'lamp' : 'glass',
      k,
    )
  }
  const top = h * (lunar ? 1.82 : 1.38)
  add(frame, 0, top, 0, r * 0.58, 0.47, r * 0.58, 'pipe')
  add(seal, 0, top + 1.84, 0, 0.19, 3.68, 0.19, 'pipe')
  add(0xff6142, 0, top + 3.71, 0, 0.26, 0.28, 0.26, 'lamp')
  // Pressure lock with a reinforced hatch, sidelight and access ramp.
  add(seal, 0, 1.87, r, 4.4, 3.74, 2.1)
  add(accent, 0, 1.82, r + 1.09, 3.7, 3.64, 0.24)
  add(frame, 0, 1.59, r + 1.23, 2.3, 3.18, 0.21)
  add(0x262b32, 0, 2.1, r + 1.35, 1.58, 0.62, 0.1, 'glass')
  add(0xffdfae, 0, 3.32, r + 1.26, 2.3, 0.1, 0.21, 'lamp')
  add(frame, 0, 0.15, r + 2.38, 3.4, 0.32, 2.5, 'box', 0, 0, 0.11)
  for (const side of [-1, 1]) {
    add(frame, r * 0.56 * side, 1.6, r * 0.85, 1.3, 3.2, 1.3, 'pipe')
    add(enamel, r * 0.56 * side, 1.8, r * 0.85, 1.42, 2.15, 1.42, 'pipe')
  }
}
export function colony(f: Field, x: number, z: number, a: number, s: number, lunar: boolean, i: number) {
  const add = f.local(x, z, a),
    rust = lunar ? 0xb0bbc5 : 0xa34c29
  const r = 7.3 + (i % 3) * 0.92
  habitat(f, x + Math.cos(a) * s * 36, z - Math.sin(a) * s * 36, r, a - (s * Math.PI) / 2, lunar, i)
  for (let j = -4; j <= 4; j++) {
    const span = 16 + 5 * Math.abs(Math.sin(j * 31 + i)),
      w = 1.6 + 2 * Math.cos(j * 13 + i) ** 2
    add(rust, s * span, 0.18, 4 * j, w, 1.3 + Math.sin(i + 7 * j), w * 1.4, 'rock', j)
  }
  // Low service gantry and paired insulated steam lines.
  for (const y of [1.05, 1.65]) add(frame, s * 23, y, 14, 0.48, 21, 0.48, 'pipe', 0, 0, Math.PI / 2)
  for (let v = 4; v < 26; v += 5) {
    add(seal, 23 * s, 0.96, v, 1.07, 1.92, 0.33)
    add(enamel, 23 * s, 2, v, 1.35, 0.18, 0.54)
  }
  if (lunar) {
    // Raised regolith rim with a scalloped lip.
    for (let n = 0; n < 21; n++) {
      const t = (n * 2 * Math.PI) / 21
      add(
        0x80818a,
        42 * s + 11 * Math.sin(t),
        0,
        24 + 11 * Math.cos(t),
        5.7,
        2.6 + Math.sin(t * 7),
        4.7,
        'rock',
        t,
      )
    }
  } else {
    for (let k = 0; k < 4; k++) {
      const ox = s * (48 + k * 7)
      add(rust, ox, 2, 18, 12, 12 + k * 3, 18, 'rock', k)
      add(0xb4623a, ox, 6 + k * 1.33, 18, 10, 6, 17, 'rock', k)
    }
  }
}

// Both sides of a street use the same local frame. Facing +Z points toward the carriageway.
import { towersMap, retail, homes } from './surfaces'
import pineURL from './matsu.webp?inline'
import sakuraURL from './sakura.webp?inline'
const plane = new T.PlaneGeometry()
function foliage(url: string) {
  const map = loader.load(url)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.46 })
}
const needles = foliage(pineURL),
  flowers = foliage(sakuraURL)
export function grove(
  f: Field,
  x: number,
  y: number,
  z: number,
  h: number,
  a: number,
  blossom = false,
  snow = false,
) {
  for (const angle of [a, a + 1.57])
    f.piece(
      plane,
      blossom ? flowers : needles,
      snow ? 0xc7dbff : blossom ? 0xffe2ce : 0xe0eac9,
      x,
      y + h * 0.485,
      z,
      h * (blossom ? 1 : 0.83),
      h,
      1,
      angle,
    )
}
function frontage(map: T.Texture, u: number, v: number, w: number, h: number, power: number) {
  const t = map.clone()
  t.offset.set(u, v)
  t.repeat.set(w, h)
  t.needsUpdate = true
  return new T.MeshStandardMaterial({
    map: t,
    emissiveMap: t,
    emissive: 0xffebda,
    emissiveIntensity: power,
    roughness: 0.35,
    metalness: 0.16,
  })
}
const skyline = [0, 1, 2].map((i) => frontage(towersMap, i / 3 + 0.004, 0.003, 0.325, 0.994, 0.44))
const market = [0, 1, 2, 3].map((i) => frontage(retail, 0.005, i * 0.25 + 0.005, 0.99, 0.24, 0.55))
const home = frontage(homes, 0.01, 0.01, 0.98, 0.98, 0.16)
export function residence(
  f: Field,
  x: number,
  z: number,
  angle: number,
  n: number,
  height: number,
  w = 20,
) {
  const add = f.local(x, z, angle)
  const finish = n % 4 ? skyline[n % 3] : home
  const wall = n % 2 ? 0x484852 : 0x898983,
    beacon = n % 3 ? 0xe5b567 : 0x65a5c5
  const floors = Math.max(1, Math.floor(height / 28)),
    dh = (height - 5) / floors
  for (let i = 0; i < floors; i++) {
    const y = 5 + i * dh,
      r = w - (i === floors - 1 && floors > 2 ? 3 : 0)
    f.piece(block, finish, 0xffffff, x, y + dh / 2, z, r, dh, r, angle)
    add(wall, 0, y, 0, r + 0.8, 0.49, r + 0.8)
    for (const k of [-1, 1]) add(seal, k * (r / 2 - 0.28), y + dh / 2, r / 2, 0.48, dh, 0.59)
    if (n % 2 === 0) {
      for (let m = 1; m < dh / 4; m++) {
        const floor = y + m * 4
        add(wall, 1, floor, r / 2 + 0.64, r * 0.57, 0.23, 1.55)
        add(0x89c2d5, 1, floor + 0.55, r / 2 + 1.37, r * 0.57, 0.89, 0.08, 'glass')
        add(frame, 1, floor + 1.07, r / 2 + 1.37, r * 0.57, 0.075, 0.08)
      }
    }
  }
  add(frame, 0, height, 0, w - 1, 0.72, w - 1)
  add(wall, 2, height + 1.14, 0, 6, 2.04, 7)
  for (let j = 0; j < 3; j++) add(seal, 2, height + 2.24, 2 * j - 2, 1.55, 0.36, 1.55, 'pipe')
  add(frame, -4, height + 3, 3, 0.18, 6, 0.18)
  add(0xdf4836, -4, height + 6, 3, 0.24, 0.29, 0.24, 'lamp')
  // Recessed arcade, load-bearing columns, furnished window bays and canopy.
  add(seal, 0, 2.5, -1, w, 5, w - 2)
  f.piece(
    block,
    market[n % 4],
    0xffffff,
    x + Math.sin(angle) * (w / 2 - 1.62),
    2.33,
    z + Math.cos(angle) * (w / 2 - 1.62),
    w - 0.8,
    4.36,
    0.3,
    angle,
  )
  for (let j = -2; j <= 2; j++) {
    add(wall, j * w * 0.237, 2.45, w / 2 - 0.22, 0.42, 4.9, 0.51)
    if (j === 2) continue
    const u = (j + 0.5) * w * 0.237
    add(beacon, u, 3.65, w / 2 - 0.78, 2.8, 0.082, 0.14, 'lamp')
    if (j !== 0) {
      add(0x755338, u, 0.93, w / 2 - 0.59, 2, 0.12, 1.01)
      add(seal, u, 0.46, w / 2 - 0.59, 0.14, 0.96, 0.15)
      add(0xfde2ae, u, 1.31, w / 2 - 0.59, 0.26, 0.67, 0.25, 'lamp')
    } else {
      for (const s of [-1, 1]) add(0x78a0ae, u + s * 0.91, 1.6, w / 2 - 0.15, 1.77, 3.1, 0.16, 'glass')
    }
  }
  add(frame, 0, 4.44, w / 2 + 0.6, w, 0.35, 2.16)
  add(beacon, 0, 4.35, w / 2 + 1.69, w - 0.9, 0.08, 0.09, 'lamp')
}
const crystalGeo = new T.CylinderGeometry(0.26, 0.61, 1, 6, 4)
const quartz = new T.MeshStandardMaterial({ roughness: 0.14, metalness: 0.42, flatShading: true })
const sweet = new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.11 })
const candy = new T.TorusGeometry(0.43, 0.072, 7, 30)
const slab = 0x827868
const shelf = new T.SphereGeometry(0.5, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2)
export function vergeSite(f: Field, id: number, x: number, z: number, a: number, s: number, n: number) {
  const face = a - (s * Math.PI) / 2,
    at = (d: number) => [x + Math.cos(a) * s * d, z - Math.sin(a) * s * d] as const
  const add = f.local(...at(21), face)
  const rnd = (i: number) => 0.5 + 0.5 * Math.sin(67 * i + 39 * n + id)
  // Distance from road centre at least 14 m. Curbs and furniture keep clear of all grid exits.
  if (id === 1 || id === 8 || id === 10 || id === 14) {
    add(frame, 0, 4.75, 5, 0.19, 9.5, 0.19, 'pipe')
    add(seal, 0, 9.41, 6.45, 0.16, 0.18, 3.2)
    add(0xffd598, 0, 9.27, 7.62, 0.49, 0.12, 1.26, 'lamp')
    add(0x54514d, 0, 0.48, 5, 0.57, 0.96, 0.57, 'pipe')
    if (id === 8 || id === 14) {
      add(0x68686c, 0, 0.092, 3, 15, 0.19, 5.7)
      for (let i = -2; i <= 2; i++) {
        add(seal, i * 3, 0.2, 5.62, 1.26, 0.025, 0.45)
        for (let j = -3; j <= 3; j++) add(frame, i * 3 + j * 0.15, 0.222, 5.62, 0.061, 0.02, 0.39)
      }
    }
  }
  if (id === 1) {
    // Crossarm poles, insulators, transformer tank and roadside gabions.
    add(0x5f4230, 0, 6, -2, 0.31, 12, 0.31, 'pipe')
    for (const h of [10.2, 11.4]) {
      add(0x795642, 0, h, -2, 0.2, 0.24, 4.3)
      for (let k = -2; k <= 2; k++) add(0x637575, 0, h + 0.24, k - 2, 0.19, 0.36, 0.19, 'pipe')
    }
    add(0x89897f, 0, 8, -1.38, 0.91, 1.7, 0.91, 'pipe')
    for (let j = -4; j <= 4; j++) add(0xa16a49, 2 * j, 0.37, 2, 2.77, 1 + rnd(j), 1.72, 'rock', j)
  } else if (id === 2 || id === 3 || id === 5) {
    for (let j = -3; j <= 3; j++) {
      const d = 24 + 10 * rnd(j),
        h = (id === 5 ? 22 : id === 3 ? 7 : 10) * (1 + rnd(j + 7))
      const [u, v] = at(d)
      grove(f, u + j * 3.6 * Math.cos(face), 0, v - j * 3.6 * Math.sin(face), h, j, id === 3, id === 2)
      add(
        id === 2 ? 0xe8f2ff : 0x656052,
        3 * j,
        0.42,
        2 * rnd(j),
        3,
        1.9 * rnd(j + 2) + 0.45,
        3,
        'rock',
        j,
      )
    }
    if (id === 5) {
      for (let j = 0; j < 5; j++) {
        add(0x694333, 2, 1 + j * 0.63, 2, 0.73, 8 - j * 0.57, 0.73, 'pipe', 0, Math.PI / 2)
      }
    } else if (id === 3) {
      for (const k of [-5, 5]) {
        add(0x625848, k, 1.14, 3, 0.44, 2.3, 0.44, 'pipe')
        add(seal, k, 2.47, 3, 1.28, 0.26, 1.28)
        add(0xffbc69, k, 2.91, 3, 0.83, 0.78, 0.83, 'lamp')
        add(seal, k, 3.49, 3, 1.55, 0.32, 1.55)
      }
    } else {
      for (let j = 0; j < 3; j++) add(0xabc2cd, j * 6, 2, -10, 13, 7 + rnd(j) * 11, 12, 'rock', j)
    }
  } else if (id === 4) {
    // Voussoirs follow the tangent to the arch instead of a painted arch texture.
    for (const k of [-1, 1]) {
      add(slab, k * 6, 4.25, 0, 2.3, 8.5, 3.6)
      for (let j = 0; j < 4; j++) add(0xa19272, k * 6, 2.6 * j + 0.46, 0, 2.72, 0.58, 4.04)
    }
    for (let j = 0; j <= 16; j++) {
      const t = (Math.PI * j) / 16
      add(
        j % 2 ? 0xa49178 : slab,
        6 * Math.cos(t),
        8.5 + 6 * Math.sin(t),
        0,
        2.1,
        1.27,
        3.51,
        'box',
        0,
        t,
      )
    }
    for (let j = 0; j < 8; j++)
      add(0x5e7445, j - 3, 13.2 - 3 * rnd(j), 2, 0.64, 2 + 6 * rnd(j), 0.62, 'rock', j)
  } else if (id === 6 || id === 7) {
    for (let j = -5; j <= 5; j++) {
      const h = 4 + rnd(j) * 14
      add(id === 6 ? 0x413639 : 0x626375, j * 2, 0.7, 1, 4, 4, 5, 'rock', j)
      if (id === 6) {
        add(0x302b2f, j * 2, h * 0.19, -3, 6, h, 7, 'rock', j)
        add(0xfb6326, j * 2, h * 0.19, -1.46, 0.2, h * 0.53, 0.21, 'lamp', 0, Math.sin(j) * 0.28)
      } else {
        const [u, v] = at(23)
        f.piece(
          crystalGeo,
          quartz,
          [0x8ca7cf, 0x639eaf, 0xaf95cb][(j + 6) % 3],
          u + 2 * j * Math.cos(face),
          h * 0.39,
          v - 2 * j * Math.sin(face),
          3,
          h,
          3,
          j,
          0.26 * Math.sin(j),
        )
      }
    }
  } else if (id === 8) {
    add(0x454755, 0, 7.4, 0, 10, 14.8, 8)
    for (let j = -3; j <= 3; j++) {
      add(j % 2 ? 0xb98250 : 0x777e82, j * 1.37, 6.1, 4.3, 0.85, 12.2, 0.85, 'pipe')
      add(seal, j * 1.37, 7.5, 4.3, 0.9, 0.27, 0.9, 'pipe')
      add(0xff9e60, j * 1.37, 13.5, 4.05, 0.94, 0.65, 0.12, 'lamp')
    }
    for (let j = 0; j < 4; j++)
      add(frame, -2 + j * 1.12, 1 + j * 0.55, 2, 1.41, 25, 1.41, 'pipe', 0, Math.PI / 2)
  } else if (id === 9 || id === 10) {
    const rust = id === 9 ? 0x747886 : 0xaa502c
    for (let j = 0; j < 6; j++) add(rust, j * 3 - 7, 1 - rnd(j), -6, 7, rnd(j + 3) * 9 + 1, 8, 'rock', j)
    if (n % 3 === 0) {
      // Six-wheel pressurised survey rover.
      add(enamel, 0, 1.47, 1, 5.9, 1.72, 2.53)
      add(seal, 1.7, 2.55, 1, 2.36, 0.91, 2.38)
      add(0x91b4d3, 1.7, 2.55, 2.21, 2.12, 0.66, 0.1, 'glass')
      add(enamel, 1.6, 3.13, 1, 2.76, 0.26, 2.61)
      for (const k of [-1, 1])
        for (let j = -1; j <= 1; j++) {
          add(seal, j * 2.15, 0.67, 1 + k * 1.26, 1.39, 0.58, 1.39, 'pipe', 0, 0, Math.PI / 2)
          add(enamel, j * 2.15, 0.67, 1 + k * 1.56, 0.77, 0.08, 0.77, 'pipe', 0, 0, Math.PI / 2)
        }
      add(frame, -2, 3, 1, 0.09, 3.88, 0.08)
      add(0xff6226, -2, 4.91, 1, 0.19, 0.24, 0.19, 'lamp')
    }
  } else if (id === 11) {
    for (const k of [-1, 1]) {
      add(frame, 5 * k, 8, 0, 1.6, 16, 3, 'box', 0, -k * 0.18)
      for (let j = 0; j < 7; j++) add(enamel, k * (6.32 - j * 0.35), 1.1 + j * 2, 0, 2.1, 0.52, 3.65)
    }
    add(seal, 0, 16, 0, 10, 3, 3)
    for (let j = -4; j <= 4; j++) add(0x8bbcd5, j, 16, 1.55, 0.76, 0.34, 0.2, 'lamp')
    add(frame, 0, 11.5, 0, 10, 0.45, 3.1)
  } else if (id === 12) {
    for (let j = -4; j <= 4; j++) {
      const h = 3 + rnd(j) * 9
      add(0x295873, j * 2, 0.32, 0, 4, 2.9, 4, 'rock', j)
      for (const k of [-1, 1]) {
        add(
          j % 2 ? 0x5ba5a1 : 0x9c5d77,
          j * 2 + 0.7 * k,
          h * 0.5,
          0,
          0.39,
          h,
          0.39,
          'pipe',
          0,
          (-k * 1.5) / h,
        )
        for (let i = 1; i < 5; i++) {
          const u = j * 2 + k * (1.4 + i * 0.11),
            [X, Z] = at(21)
          f.piece(
            shelf,
            quartz,
            j % 2 ? 0x71bdac : 0xe0a98a,
            X + u * Math.cos(face),
            (h * i) / 5,
            Z - u * Math.sin(face),
            1.9,
            0.56,
            1.44,
            face,
            k * 0.32,
          )
        }
      }
    }
  } else if (id === 13) {
    const [u, v] = at(22)
    for (let j = 0; j < 5; j++)
      f.piece(
        candy,
        sweet,
        [0xfdb4bc, 0xe7ab67, 0x71c1bc][j % 3],
        u,
        1 + j * 1.69,
        v,
        11,
        11,
        11,
        0,
        j * 0.046,
        1.57,
      )
    add(0xc6834c, 0, 4, -1, 7.9, 8, 7.9, 'pipe')
    add(0xfff3da, 0, 8, -1, 8, 5, 8, 'dome')
    add(0xa2393a, 0, 10.3, -1, 2, 2, 2, 'dome')
  } else if (id === 14) {
    residence(f, ...at(32), face, n, 24 + (n % 6) * 9)
  }
}
