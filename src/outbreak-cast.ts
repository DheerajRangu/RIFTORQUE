import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { run as s, zone, horde } from './outbreak-rules'
import { glow } from './car'

// Author connected joint sections in metres. Each section is shared by the entire crowd.
type Ring = [number, number, number, number?]
function profile(rows: Ring[], n = 12) {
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
function build() {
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
export function outbreakCast(root: T.Group) {
  const { add, box, finish } = build()
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide })
  // Wet cloth and skin pick up cool sky light and warm rim light from road flares.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 garment;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     garment=position;`,
      )
    shader.fragmentShader =
      'varying vec3 garment;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float grazing=1.-max(0.,dot(normal,normalize(vViewPosition)));
      vec3 rim=mix(vec3(.085,.155,.225),vec3(.245,.086,.024),smoothstep(-.6,.62,normal.x));
      float fold=sin(garment.y*87.+sin(garment.x*23.)+garment.z*11.);
      float detail=1.-smoothstep(4.,18.,length(vViewPosition));
      outgoingLight*=1.+detail*.115*fold;
      outgoingLight+=rim*grazing*grazing*(.39+.61*max(normal.y,0.));
      #include <opaque_fragment>`,
      )
  }
  const light = new T.MeshBasicMaterial({ vertexColors: true })
  const pools: T.InstancedMesh[] = []
  let exposure = 1
  const lamp = new T.Vector3()
  const obj = new T.Object3D(),
    bone = new T.Matrix4(),
    tint = new T.Color()
  function pool(cap = 90, material: T.Material = mat) {
    const m = new T.InstancedMesh(finish(), material, cap)
    if (cap <= 2) m.layers.enable(5)

    pools.push(m)
    root.add(m)
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return (matrix: T.Matrix4, c = 0xffffff) => {
      m.setMatrixAt(m.count, matrix)
      m.setColorAt(m.count++, tint.setHex(c).multiplyScalar(material === mat ? exposure : 1))
    }
  }
  // The light pass only needs silhouettes. One draw for up to 87 articulated
  // bodies, with a simplified head, torso, arms and legs attached to the joints.
  const silhouettes = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), mat, 90 * 6)
  silhouettes.layers.set(7)
  silhouettes.frustumCulled = false
  silhouettes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(silhouettes)
  const silhouettePose = new T.Matrix4()
  function cast(parent: T.Matrix4, y: number, xRadius: number, height: number, depth: number) {
    silhouettePose.makeScale(xRadius, height, depth)
    silhouettePose.elements[13] = y
    silhouettePose.premultiply(parent)
    silhouettes.setMatrixAt(silhouettes.count++, silhouettePose)
  }
  const cloth = 0xe4dfda,
    boot = 0x251f20
  add(
    profile([
      [-0.12, 0.165, 0.106],
      [-0.065, 0.19, 0.13],
      [0.04, 0.166, 0.115],
      [0.078, 0.181, 0.129],
      [0.099, 0.17, 0.116],
      [0.12, 0.18, 0.128],
      [0.154, 0.174, 0.114],
      [0.198, 0.193, 0.13],
      [0.23, 0.19, 0.125],
      [0.32, 0.225, 0.14],
      [0.4, 0.227, 0.118],
      [0.45, 0.185, 0.095],
      [0.49, 0.082, 0.084],
    ]),
    cloth,
  )
  box(0x282424, 0, 0.016, 0, 0.353, 0.048, 0.246)
  box(0xada69d, 0, 0.017, 0.127, 0.07, 0.037, 0.01)
  box(0x474341, 0, 0.248, 0.13, 0.012, 0.4, 0.018)
  for (const k of [-1, 1]) {
    box(0x9d9289, k * 0.106, 0.278, 0.119, 0.116, 0.108, 0.04)
    box(0x545051, k * 0.106, 0.314, 0.14, 0.116, 0.03, 0.015)
    box(0x393434, k * 0.127, 0.244, 0.091, 0.029, 0.39, 0.066, k * -0.14)
  }
  for (const k of [-1, 1]) {
    box(0xb8a891, 0.055 * k, 0.432, 0.106, 0.067, 0.137, 0.023, k * 0.53)
    box(0x524c48, 0.108 * k, 0.23, -0.11, 0.038, 0.414, 0.042, k * 0.23)
    box(0xb6aaa2, 0.134 * k, 0.348, -0.119, 0.055, 0.034, 0.017, k * 0.23)
  }
  const torso = pool()
  add(
    profile(
      [
        [-0.05, 0.066, 0.068],
        [0.08, 0.07, 0.075],
        [0.103, 0.055, 0.072, 0.044],
        [0.13, 0.073, 0.086, 0.039],
        [0.19, 0.092, 0.104, 0.032],
        [0.225, 0.092, 0.1, 0.029],
        [0.27, 0.093, 0.105, 0.024],
        [0.316, 0.084, 0.087, 0.023],
        [0.347, 0.055, 0.06, 0.017],
        [0.355, 0.027, 0.035, 0.014],
      ],
      16,
    ),
    0xf5dac2,
  )
  add(
    profile(
      [
        [0.173, 0.016, 0.019],
        [0.183, 0.023, 0.028],
        [0.228, 0.01, 0.01],
      ],
      7,
    ),
    0xdeb398,
    0,
    0,
    0.131,
  )
  for (const k of [-1, 1]) {
    box(0x402e25, 0.04 * k, 0.215, 0.126, 0.055, 0.017, 0.012, k * 0.14)
    box(0x2c211f, 0.041 * k, 0.237, 0.124, 0.067, 0.012, 0.017, k * 0.19)
    add(new T.SphereGeometry(0.018, 7, 5).scale(0.68, 1.65, 1), 0xc29c83, k * 0.093, 0.18, 0.022)
  }
  box(0x562e29, 0, 0.151, 0.124, 0.064, 0.014, 0.012)
  for (const k of [-1, 1]) {
    add(new T.SphereGeometry(0.029, 8, 5).scale(1.27, 0.77, 0.55), 0xe2bb9c, k * 0.051, 0.185, 0.109)
    box(0x714637, k * 0.044, 0.198, 0.126, 0.049, 0.008, 0.008, -k * 0.22)
    box(0x6e4337, k * 0.012, 0.179, 0.152, 0.009, 0.005, 0.007)
  }
  add(new T.SphereGeometry(0.035, 8, 5).scale(1.27, 0.51, 0.54), 0xe4bea8, 0, 0.126, 0.111)
  const head = pool()
  // Strapped filtration masks for a subset of infected workers.
  for (const k of [-1, 1]) {
    box(0x373b34, k * 0.088, 0.16, 0.035, 0.018, 0.029, 0.176, k * 0.13)
    add(new T.CylinderGeometry(0.034, 0.032, 0.05, 10), 0x393732, k * 0.062, 0.144, 0.139, 0, Math.PI / 2)
    add(
      new T.CylinderGeometry(0.023, 0.023, 0.012, 10),
      0xa98146,
      k * 0.062,
      0.144,
      0.167,
      0,
      Math.PI / 2,
    )
  }
  add(new T.SphereGeometry(0.073, 10, 6).scale(1.04, 0.86, 0.8), 0x4b5147, 0, 0.148, 0.123)
  box(0x171d20, 0, 0.133, 0.177, 0.053, 0.042, 0.018)
  const filterMask = pool()
  add(
    profile([
      [0.24, 0.095, 0.098, 0.003],
      [0.287, 0.102, 0.113, 0.014],
      [0.33, 0.088, 0.098, 0.024],
      [0.366, 0.046, 0.043, 0.024],
    ]),
    0x312921,
  )
  for (const k of [-1, 1]) {
    add(new T.SphereGeometry(0.036, 7, 5).scale(0.54, 1.86, 1.72), 0x392d26, k * 0.08, 0.22, -0.012)
  }
  add(new T.SphereGeometry(0.087, 8, 6).scale(0.94, 1.14, 0.64), 0x322821, 0, 0.222, -0.055)
  const hair = pool()
  for (const k of [-1, 1]) box(0xff672b, k * 0.04, 0.216, 0.135, 0.036, 0.017, 0.021)
  const eyes = pool(90, light)
  add(
    profile(
      [
        [-0.38, 0.056, 0.064],
        [-0.28, 0.071, 0.083],
        [-0.13, 0.085, 0.091],
        [0.005, 0.082, 0.081],
        [0.055, 0.043, 0.043],
      ],
      9,
    ),
    cloth,
  )
  box(0x595555, 0, -0.245, 0, 0.13, 0.025, 0.145)
  const sleeves = pool(180)
  add(
    profile(
      [
        [-0.287, 0.038, 0.036],
        [-0.226, 0.043, 0.046],
        [-0.12, 0.062, 0.065],
        [-0.042, 0.064, 0.065],
        [0.034, 0.045, 0.052],
      ],
      9,
    ),
    0xe1c3ac,
  )
  box(0x272831, 0, -0.235, 0, 0.083, 0.034, 0.083)
  box(0xc0a188, 0, -0.311, 0, 0.066, 0.092, 0.075)
  for (let i = 0; i < 4; i++) box(0xd6b89f, 0, -0.38 + 0.004 * i, (i - 1.5) * 0.019, 0.025, 0.072, 0.015)
  const forearms = pool(180)
  add(
    profile(
      [
        [-0.46, 0.07, 0.064],
        [-0.425, 0.073, 0.08],
        [-0.33, 0.077, 0.086],
        [-0.18, 0.096, 0.107],
        [-0.02, 0.106, 0.105],
        [0.048, 0.091, 0.081],
      ],
      9,
    ),
    0x38404a,
  )
  box(0x232731, 0, -0.22, 0.024, 0.181, 0.154, 0.16)
  const thighs = pool(180)
  add(
    profile(
      [
        [-0.44, 0.067, 0.069],
        [-0.34, 0.062, 0.064],
        [-0.29, 0.055, 0.067],
        [-0.155, 0.077, 0.086, -0.015],
        [-0.052, 0.076, 0.081],
        [0.036, 0.071, 0.067],
      ],
      9,
    ),
    0x353c44,
  )
  add(
    profile(
      [
        [-0.45, 0.065, 0.131, 0.049],
        [-0.42, 0.072, 0.142, 0.047],
        [-0.37, 0.069, 0.105, 0.03],
        [-0.29, 0.063, 0.071],
      ],
      10,
    ),
    boot,
  )
  box(0x202127, 0, -0.424, 0.04, 0.126, 0.044, 0.252)
  box(0x161a20, 0, -0.044, 0.071, 0.122, 0.122, 0.047)
  const calves = pool(180)
  box(0x3c4c51, 0, 0.22, -0.14, 0.35, 0.43, 0.16)
  box(0x82928c, 0, 0.26, -0.22, 0.25, 0.055, 0.015)
  for (const k of [-1, 1]) {
    box(0xffac1d, k * 0.112, 0.25, 0.15, 0.079, 0.39, 0.025, k * -0.2)
    box(0xfbffda, k * 0.112, 0.24, 0.17, 0.078, 0.04, 0.014)
  }
  // Chest radio, antenna, pack webbing and waist belt.
  box(0x22272c, -0.116, 0.33, 0.186, 0.083, 0.111, 0.043)
  box(0x252430, -0.142, 0.421, 0.18, 0.009, 0.104, 0.009)
  box(0x202126, 0, 0.041, 0, 0.373, 0.064, 0.274)
  for (const k of [-1, 1]) {
    box(0x8b623a, k * 0.149, 0.081, 0.144, 0.094, 0.107, 0.065)
    box(0x46433a, k * 0.149, 0.107, 0.184, 0.098, 0.039, 0.018)
    box(0x283237, k * 0.102, 0.21, -0.225, 0.029, 0.413, 0.018)
  }
  const vest = pool(2)
  box(0x9efbff, -0.115, 0.356, 0.212, 0.055, 0.014, 0.01)
  const radios = pool(2, light)
  box(0xfff8d5, 0, 0.265, 0.154, 0.067, 0.028, 0.012) // helmet lamp
  const lamps = pool(2, light)
  for (const k of [-1, 1]) {
    box(0xffda48, k * 0.114, 0.289, 0.187, 0.078, 0.032, 0.021)
    box(0xfbffe0, k * 0.114, 0.202, 0.183, 0.078, 0.023, 0.018)
  }
  const tape = pool(2, light)
  add(
    profile([
      [0.243, 0.115, 0.131, 0.017],
      [0.287, 0.12, 0.13],
      [0.35, 0.094, 0.104],
      [0.384, 0.041, 0.045],
    ]),
    0xffac31,
  )
  box(0x353332, 0, 0.265, 0.135, 0.087, 0.042, 0.029)
  const hat = pool(2)
  for (const k of [-1, 1]) {
    add(new T.SphereGeometry(0.128, 10, 7), 0x4e3832, 0.206 * k, 0.376, 0)
    for (let i = 0; i < 4; i++) {
      add(
        new T.ConeGeometry(0.043, 0.21 + i * 0.02, 7),
        0xe2c29e,
        k * (0.155 + i * 0.046),
        0.482 - i * 0.029,
        0,
        -k * (0.22 + i * 0.33),
      )
      box(0x862d18, k * (0.103 - i * 0.009), 0.365 - i * 0.053, 0.137, 0.157, 0.031, 0.053, k * 0.28)
    }
  }
  const spines = pool(1)
  // Respirator with filters and a plated brow for the second wave.
  for (const k of [-1, 1]) {
    add(new T.CylinderGeometry(0.034, 0.04, 0.052, 12), 0x787772, k * 0.065, 0.145, 0.128, 0, Math.PI / 2)
    add(new T.CylinderGeometry(0.026, 0.026, 0.01, 12), 0x18191b, k * 0.065, 0.145, 0.158, 0, Math.PI / 2)
    box(0x413f41, k * 0.044, 0.252, 0.135, 0.092, 0.028, 0.033, k * 0.26)
  }
  box(0x302e30, 0, 0.155, 0.143, 0.087, 0.079, 0.049)
  const mask = pool(1)
  for (const k of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const r = 0.085 - j * 0.009
      add(
        new T.SphereGeometry(r, 10, 7).scale(1.16, 0.62, 1),
        0x72787b,
        k * (0.19 + j * 0.036),
        0.433 - j * 0.045,
        0.032,
        -k * 0.32,
      )
      box(0x2e3439, k * 0.104, 0.295 - j * 0.061, 0.154, 0.185, 0.058, 0.05, k * 0.26)
    }
  }
  const shell = pool(1)
  for (const k of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      add(
        new T.ConeGeometry(0.034, 0.255 - j * 0.046, 9),
        0xccad82,
        k * (0.066 + j * 0.029),
        0.404 - j * 0.035,
        -0.012,
        -k * (0.29 + j * 0.32),
        -0.32,
      )
      add(
        new T.ConeGeometry(0.009, 0.045, 6),
        0xf4d6ab,
        k * (0.014 + j * 0.02),
        0.126,
        0.137,
        Math.PI + k * 0.25,
      )
    }
  }
  const crown = pool(1)
  add(new T.TorusGeometry(0.067, 0.017, 8, 18), 0x412828, 0, 0.293, 0.184)
  const collar = pool(1)
  add(new T.SphereGeometry(0.059, 12, 8), 0xffffff, 0, 0.293, 0.185)
  const core = pool(1, light)
  // Alternate hood silhouette and scavenged shoulder straps.
  add(new T.SphereGeometry(0.121, 10, 8).scale(1, 1.28, 1.04), 0x514b43, 0, 0.237, -0.019)
  const hood = pool()
  box(0x3e312b, 0, 0.226, 0.142, 0.054, 0.48, 0.022, -0.56)
  box(0x998469, 0.019, 0.259, 0.159, 0.073, 0.046, 0.02, -0.56)
  const strap = pool()
  add(new T.PlaneGeometry(2.2, 1.45).rotateX(-Math.PI / 2), 0xffffff)
  const shadows = pool(
    90,
    new T.MeshBasicMaterial({ map: glow, color: 0x000000, transparent: true, depthWrite: false }),
  )
  const base = new T.Object3D(),
    hip = new T.Matrix4(),
    spine = new T.Matrix4(),
    upper = new T.Matrix4()
  function joint(
    parent: T.Matrix4,
    x: number,
    y: number,
    z: number,
    rx = 0,
    rz = 0,
    w = 1,
    h = 1,
    d = 1,
  ) {
    obj.position.set(x, y, z)
    obj.rotation.set(rx, 0, rz)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    return bone.multiplyMatrices(parent, obj.matrix)
  }
  const colors = [0x815144, 0x51606a, 0x667054, 0x524650, 0x937059, 0x374454]
  let sinYaw = 0,
    cosYaw = 1
  const up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  // Orient the existing instanced mesh sections along the solved bones.
  function section(points: T.Vector3[], a: number, b: number, length: number) {
    const v = axis.subVectors(points[b], points[a])
    obj.position.copy(points[a])
    obj.scale.set(1, v.length() / Math.abs(length), 1)
    obj.quaternion.setFromUnitVectors(up, v.normalize().multiplyScalar(Math.sign(length)))
    obj.updateMatrix()
    return bone.multiplyMatrices(base.matrix, obj.matrix)
  }
  function fallen(id: number, coat: number, skin: number, down: number) {
    const pts = horde[id].rig.points
    base.position.y -= 0.66 * (1 - T.MathUtils.smoothstep(down, 0, 0.26))
    base.updateMatrix()
    spine.copy(section(pts, 0, 1, 0.423))
    torso(spine, coat)
    cast(spine, 0.22, 0.228, 0.32, 0.132)
    if (id % 2) strap(spine)
    const skull = section(pts, 1, 2, 0.24)
    head(skull, skin)
    if (id % 4 === 2) filterMask(skull)
    cast(skull, 0.22, 0.1, 0.14, 0.12)
    if (id % 3 === 1) hood(skull)
    if (id % 3 === 0) hair(skull)
    for (let i = 3; i <= 9; i += 6) {
      upper.copy(section(pts, i, i + 1, -0.43))
      thighs(upper)
      cast(upper, -0.24, 0.096, 0.26, 0.09)
      calves(section(pts, i + 1, i + 2, -0.43))
      upper.copy(section(pts, i + 3, i + 4, -0.34))
      sleeves(upper, coat)
      cast(upper, -0.19, 0.078, 0.21, 0.078)
      forearms(section(pts, i + 4, i + 5, -0.35), skin)
    }
  }
  function pose(
    x: number,
    z: number,
    yaw: number,
    id: number,
    scale: number,
    kind: number,
    down = 0,
    speed = 0,
  ) {
    const boss = kind === 2,
      human = kind === 1
    const dx = lamp.x - x,
      dz = lamp.z - z
    const distance = dz * cosYaw + dx * sinYaw
    const flash =
      s.flash > 0 ? s.flash * 24 * Math.max(0, 1 - Math.hypot(s.hitX - x, s.hitZ - z) / 11) : 0
    // Per-instance headlight response keeps lighting affordable on mobile.
    const beam = Math.max(0, 1 - Math.abs(dx * cosYaw - dz * sinYaw) / (4 + Math.abs(distance) * 0.28))
    exposure =
      flash +
      (human ? 3.3 : boss ? 2.1 : 1.34) +
      (distance > 0 ? beam * Math.max(0, 1 - distance / 48) * 3.8 : 0)
    const phase = s.time * (human ? 2 : boss ? 3.4 : 3.1 + speed * 1.64) + id * 3.7
    const fall = boss && s.fall ? T.MathUtils.smoothstep(1 - s.fall, 0, 0.88) : 0
    const running = !boss && !human && Math.hypot(dx, dz) < 94 && Math.abs(lamp.x) < 11
    const stride = (human ? 0 : boss ? 0.16 : running ? 0.33 + speed * 0.061 : 0.025) * (1 - fall)
    const skin = human ? (id < 0 ? 0xac785b : 0xffceaa) : boss ? 0x9b8573 : 0xafb49a
    const coat = human ? 0x325968 : boss ? [0x744338, 0x485563, 0x614453][s.wave] : colors[id % 6]
    base.position.set(x, 0.024, z)
    base.rotation.set(0, yaw, 0, 'YXZ')
    base.scale.setScalar(scale)
    base.updateMatrix()
    shadows(base.matrix)
    if (down) return fallen(id, coat, skin, down)
    base.rotation.x = (boss ? -1 : 1) * fall * 1.53
    base.rotation.z = fall * Math.sin(id * 23) * 0.46
    base.position.y += scale * (0.21 * fall + (boss ? 0 : 0.48 * Math.sin(Math.PI * fall)))

    if (boss && s.fall) base.position.y -= scale * (1 - T.MathUtils.smoothstep(s.fall, 0, 0.21))
    base.updateMatrix()
    hip.copy(
      joint(
        base.matrix,
        0,
        0.865 - stride * 0.053 * Math.cos(phase * 2) + (human ? 0.006 * Math.sin(phase) : 0),
        0,
      ),
    )
    const tilt =
      (1 - fall) *
      (human ? -0.03 : boss ? 0.12 + (s.warning > 0 ? 0.22 : 0) : 0.23 + 0.08 * Math.cos(phase))
    const wide = boss ? 1.74 : human ? 0.96 : 1 + ((id % 3) - 1) * 0.07
    spine.copy(joint(hip, 0, 0, 0, tilt, 0.049 * Math.sin(phase), wide, 1, boss ? 1.4 : 1))
    torso(spine, coat)
    cast(spine, 0.22, 0.228, 0.32, 0.132)
    if (boss) {
      if (s.wave !== 1) spines(spine)
      if (s.wave > 0) shell(spine)
      collar(spine)
      core(spine, s.warning > 0 ? 0xff2611 : s.wave === 1 ? 0x80ecff : 0xffae46)
    } else if (!human && id % 2) strap(spine)
    if (human) {
      vest(spine)
      tape(spine)
      radios(spine)
    }
    const skull = joint(
      spine,
      0,
      0.423,
      0.035,
      -tilt * 0.72,
      human ? 0 : 0.12 * Math.sin(phase),
      boss ? 0.78 : 1,
      1,
      1,
    )
    head(skull, skin)
    if (id % 4 === 2) filterMask(skull)
    cast(skull, 0.22, 0.1, 0.14, 0.12)
    if (human) {
      hat(skull)
      lamps(skull)
    } else {
      eyes(skull)
      if (boss && s.wave === 1) mask(skull)
      if (boss && s.wave === 2) crown(skull)
      if (!boss && id % 3 === 1) hood(skull)
      if (id % 3 === 0 && !boss) hair(skull)
    }
    for (const k of [-1, 1]) {
      const swing = Math.sin(phase) * stride * k
      // Solve both segments to an ankle target. Raise the recovering foot
      // while the support foot travels backwards relative to the pelvis.
      const lift = Math.max(0, k * Math.cos(phase))
      const vertical = 0.846 - stride * (0.053 * Math.cos(2 * phase) + 0.36 * lift * lift)
      const forward = swing * 0.69
      const knee = 2 * Math.acos(Math.min(1, Math.hypot(vertical, forward) / 0.88))
      const thigh = -Math.atan2(forward, vertical) - knee * 0.51
      upper.copy(joint(hip, 0.106 * k * wide, 0, 0, thigh, 0, boss ? 1.58 : 1, 1, boss ? 1.48 : 1))
      thighs(upper)
      cast(upper, -0.39, 0.096, 0.46, 0.09)
      calves(joint(upper, 0, -0.43, 0, knee))
      const reach = human
        ? k > 0
          ? -2.35 + 0.25 * Math.sin(phase)
          : -0.1
        : boss
          ? s.warning > 0
            ? -2.21
            : -0.65
          : -0.64 + swing * 0.81
      upper.copy(
        joint(
          spine,
          k * 0.233,
          0.384,
          0,
          reach * (1 - fall),
          k * (0.83 * fall + (human ? 0.21 : 0.13)),
          1,
          boss ? 1.2 : 1,
          1,
        ),
      )
      sleeves(upper, coat)
      cast(upper, -0.22, 0.078, 0.315, 0.078)
      forearms(joint(upper, 0, -0.34, 0, human ? -0.5 : -0.69 + 0.24 * Math.cos(phase)), skin)
    }
  }
  return (p: T.Vector3, yaw: number) => {
    sinYaw = Math.sin(yaw)
    cosYaw = Math.cos(yaw)
    silhouettes.count = 0
    lamp.copy(p)
    for (const m of pools) m.count = 0
    for (const m of horde)
      if ((m.alive || m.down > 0) && Math.abs(m.z - p.z) < 115)
        pose(m.x, m.z, m.angle, m.id, 0.94 + 0.032 * (m.id % 5), 0, m.down, m.speed)
    if (!s.riders)
      for (const k of [-1, 1]) {
        const x = k * 4.7
        pose(x, zone().pickup + 2, Math.atan2(p.x - x, Math.max(4, p.z - zone().pickup)), k, 1.04, 1)
      }
    if (s.bossHP || s.fall)
      pose(s.bossX, s.bossZ, Math.atan2(p.x - s.bossX, p.z - s.bossZ), 0, 4.15 + s.wave * 0.63, 2)
    silhouettes.instanceMatrix.needsUpdate = true
    for (const m of pools) {
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
