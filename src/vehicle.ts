import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { basic, glow, canvas, texture } from './car'

// Fixed pieces with the same finish share one draw call.
export function batch(group: T.Group) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  for (const o of [...group.children]) {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.material.transparent) continue
    o.updateMatrix()
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrix)
    g.deleteAttribute('uv')
    g.deleteAttribute('tangent')
    if (!g.attributes.normal) g.computeVertexNormals()
    if (!parts.has(o.material)) parts.set(o.material, [])
    parts.get(o.material)!.push(g)
    group.remove(o)
  }
  for (const [m, gs] of parts) group.add(new T.Mesh(mergeGeometries(gs), m))
}
export function kestrel() {
  const root = new T.Group(),
    body = new T.Group(),
    shell = new T.Group()
  root.add(body)
  body.add(shell)
  const paint = new T.MeshPhysicalMaterial({
    color: '#e26227',
    metalness: 0.57,
    roughness: 0.213,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
  })
  const trim = new T.MeshStandardMaterial({ color: '#1c2328', metalness: 0.58, roughness: 0.34 })
  const alloy = new T.MeshStandardMaterial({ color: '#74868b', metalness: 0.83, roughness: 0.24 })
  const windowMat = new T.MeshPhysicalMaterial({
    color: '#0d1a24',
    metalness: 0.67,
    roughness: 0.09,
    clearcoat: 1,
  })
  const air = basic('#06090e'),
    lime = basic('#ffc570'),
    led = basic('#fe2616'),
    core = basic('#ffb696'),
    blue = basic('#b9edff')
  const rubber = new T.MeshStandardMaterial({ color: '#111316', roughness: 0.74 })
  function mesh(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, parent = shell) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.012,
    parent = shell,
  ) {
    return mesh(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z, parent)
  }
  function spline(m: T.Material, width: number, pts: number[][], parent = shell) {
    return mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 32, width, 8),
      m,
      0,
      0,
      0,
      parent,
    )
  }
  // Longitudinal splines interpolate a series of rounded body cross sections.
  function loft(m: T.Material, rows: number[][], exponent = 0.56) {
    const curves = Array.from({ length: 48 }, (_, k) => {
      const a = (Math.PI * k) / 24
      const pow = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), exponent)
      return new T.CatmullRomCurve3(
        rows.map(
          ([z, x, y, w, h]) => new T.Vector3(x + w * pow(Math.cos(a)), y + h * pow(Math.sin(a)), z),
        ),
        false,
        'catmullrom',
        0.36,
      )
    })
    const v: number[] = [],
      ix: number[] = []
    for (let j = 0; j <= 56; j++)
      for (let k = 0; k < 48; k++) {
        v.push(...curves[k].getPoint(j / 56).toArray())
        const a = j * 48 + k,
          b = j * 48 + ((k + 1) % 48)
        if (j) ix.push(a - 48, b - 48, a, b - 48, b, a)
        if (k > 0 && k < 47) {
          if (j === 0) ix.push(0, b, a)
          if (j === 56) ix.push(j * 48, a, b)
        }
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    mesh(g, m)
  }
  loft(paint, [
    [-2.54, 0, 0.31, 0.74, 0.13],
    [-2.28, 0, 0.39, 1.01, 0.22],
    [-1.5, 0, 0.47, 1.06, 0.29],
    [-0.6, 0, 0.48, 0.95, 0.31],
    [0.55, 0, 0.48, 0.94, 0.3],
    [1.46, 0, 0.52, 1.07, 0.34],
    [2.08, 0, 0.53, 1.09, 0.32],
    [2.39, 0, 0.59, 0.97, 0.22],
    [2.42, 0, 0.6, 0.87, 0.185],
  ])
  loft(
    windowMat,
    [
      [-1.46, 0, 0.687, 0.67, 0.045],
      [-1, 0, 0.79, 0.81, 0.15],
      [-0.26, 0, 0.925, 0.787, 0.336],
      [0.29, 0, 0.936, 0.75, 0.363],
      [0.79, 0, 0.86, 0.709, 0.344],
      [1.68, 0, 0.825, 0.556, 0.11],
      [1.93, 0, 0.83, 0.38, 0.05],
    ],
    0.76,
  )
  loft(
    trim,
    [
      [1.73, 0, 0.431, 0.92, 0.262],
      [2.26, 0, 0.45, 1.06, 0.28],
      [2.42, 0, 0.475, 1.024, 0.276],
      [2.459, 0, 0.51, 0.93, 0.23],
    ],
    0.51,
  )
  loft(air, [
    [2.42, 0, 0.565, 0.99, 0.203],
    [2.47, 0, 0.565, 0.96, 0.18],
    [2.49, 0, 0.56, 0.91, 0.157],
  ])
  box(trim, 0, 0.224, 0, 1.78, 0.13, 4.55, 0.052)
  box(trim, 0, 0.197, 2.31, 1.64, 0.063, 0.42, 0.03)
  // Kestrel coast package: a low glasshouse, deep ducktail and a stepped rear valance.
  for (let i = -3; i <= 3; i++) box(trim, 0.131 * i, 0.208, 2.36, 0.025, 0.166, 0.43).rotation.x = -0.24
  loft(
    paint,
    [
      [-0.38, 0, 1.227, 0.41, 0.021],
      [-0.13, 0, 1.258, 0.573, 0.052],
      [0.42, 0, 1.261, 0.6, 0.058],
      [0.71, 0, 1.202, 0.61, 0.056],
      [0.91, 0, 1.146, 0.578, 0.033],
    ],
    0.37,
  )
  loft(
    paint,
    [
      [1.57, 0, 0.813, 0.91, 0.107],
      [2.07, 0, 0.834, 1.09, 0.112],
      [2.36, 0, 0.86, 1.087, 0.113],
      [2.49, 0, 0.903, 1.058, 0.065],
      [2.55, 0, 0.944, 1.045, 0.026],
    ],
    0.36,
  )
  box(trim, 0, 0.94, 2.53, 2.118, 0.025, 0.099, 0.01)
  box(air, 0, 0.676, 2.482, 2.044, 0.356, 0.121, 0.058)
  // Local pivots keep loose parts spinning around their own centre of mass.
  const fittings: T.Group[] = []
  function fitting(x: number, y: number, z: number) {
    const group = new T.Group()
    group.position.set(x, y, z)
    body.add(group)
    fittings.push(group)
    return group
  }
  const bumper = fitting(0, 0.39, 2.45)
  box(paint, 0, 0.051, 0.026, 2.08, 0.104, 0.118, 0.032, bumper)
  box(trim, 0, -0.054, -0.017, 1.95, 0.164, 0.18, 0.072, bumper)
  box(air, 0, 0.63, 2.529, 0.576, 0.221, 0.059, 0.03)
  box(alloy, 0, 0.64, 2.556, 0.42, 0.148, 0.02, 0.009)
  for (let i = -3; i <= 3; i++) box(trim, i * 0.094, 0.791, 2.549, 0.055, 0.021, 0.012)
  for (const side of [-1, 1]) {
    box(air, side * 0.784, 0.325, 2.5, 0.411, 0.186, 0.101, 0.045)
    box(alloy, side * 0.784, 0.329, 2.541, 0.348, 0.137, 0.063, 0.041)
    box(air, side * 0.784, 0.329, 2.575, 0.311, 0.102, 0.018, 0.031)
    box(trim, side * 0.784, 0.329, 2.58, 0.013, 0.102, 0.014)
    box(paint, side * 1.012, 0.657, 2.364, 0.17, 0.413, 0.278, 0.081).rotation.z = side * -0.079
    box(alloy, side * 0.778, 0.235, 2.53, 0.31, 0.018, 0.068)
    box(trim, side * 0.944, 0.229, 2.385, 0.137, 0.084, 0.29, 0.036).rotation.z = side * 0.165
    for (let j = 0; j < 3; j++)
      box(alloy, side * (0.491 + 0.032 * j), 0.336, 2.524, 0.011, 0.1, 0.028).rotation.z = -side * 0.19
    box(trim, side * 0.385, 0.626, 2.542, 0.142, 0.204, 0.021)
    for (let i = 0; i < 4; i++) box(air, side * 0.382, 0.555 + i * 0.047, 2.557, 0.149, 0.028, 0.012)
    box(led, side * 0.363, 0.429, 2.541, 0.174, 0.021, 0.016)
  }
  // Under-cut spoiler, finned heat outlets and bolted exhaust surrounds.
  // All pieces participate in the same shell damage and batching pass.
  for (const k of [-1, 1]) {
    box(trim, k * 0.77, 0.98, 2.299, 0.106, 0.146, 0.31, 0.017).rotation.x = -0.24
    box(alloy, k * 0.77, 1.039, 2.306, 0.065, 0.054, 0.248, 0.01)
    box(trim, k * 1.045, 1.047, 2.31, 0.034, 0.127, 0.364, 0.015).rotation.x = -0.092
    for (let j = 0; j < 6; j++) {
      box(alloy, k * (0.651 + j * 0.053), 0.329, 2.589, 0.008, 0.084, 0.015).rotation.z = k * 0.19
      box(trim, k * (0.063 + j * 0.063), 0.273, 2.516, 0.017, 0.121, 0.19).rotation.x = -0.25
    }
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        mesh(
          new T.CylinderGeometry(0.013, 0.013, 0.013, 6),
          alloy,
          k * 0.784 + u * 0.17,
          0.326 + v * 0.074,
          2.586,
        ).rotation.x = Math.PI / 2
      }
    box(led, k * 0.733, 0.833, 2.563, 0.516, 0.018, 0.017, 0.006)
    box(core, k * 0.737, 0.833, 2.572, 0.486, 0.006, 0.009)
  }
  box(trim, 0, 1.062, 2.312, 2.09, 0.044, 0.263, 0.019).rotation.x = -0.093
  box(paint, 0, 1.083, 2.397, 2.083, 0.028, 0.091, 0.01).rotation.x = -0.093
  box(led, 0, 1.05, 2.449, 0.59, 0.019, 0.014, 0.006)
  const headlight = basic('#d4ffff')
  box(air, 0, 0.297, -2.511, 1.49, 0.178, 0.134, 0.058)
  box(trim, 0, 0, 0, 1.936, 0.059, 0.328, 0.012, fitting(0, 0.147, -2.435))
  for (let j = -5; j <= 5; j++)
    box(trim, j * 0.122, 0.3, -2.582, 0.021, 0.124, 0.038).rotation.z = j * 0.047
  for (const side of [-1, 1]) {
    const points = [
      [0.34, 0.475, -2.5],
      [0.71, 0.495, -2.438],
      [0.913, 0.526, -2.292],
      [0.974, 0.57, -2.08],
    ]
    spline(
      air,
      0.063,
      points.map(([x, y, z]) => [x * side, y, z]),
    )
    spline(
      headlight,
      0.018,
      points.map(([x, y, z]) => [x * side, y + 0.03, z - 0.057]),
    )
    spline(
      blue,
      0.01,
      points.map(([x, y, z]) => [x * side, y - 0.009, z - 0.064]),
    )
    spline(trim, 0.021, [
      [side * 0.46, 0.556, -2.399],
      [side * 0.62, 0.755, -1.543],
      [side * 0.73, 0.802, -1.246],
    ])
    box(trim, side * 0.824, 0.284, -2.38, 0.259, 0.136, 0.236, 0.025).rotation.y = -side * 0.49
    box(lime, side * 0.796, 0.182, -2.53, 0.262, 0.015, 0.038)
    for (let i = 0; i < 5; i++)
      box(trim, side * 0.737, 0.76 - i * 0.009, -1.46 - i * 0.067, 0.179, 0.019, 0.04).rotation.x = -0.1
  }
  const signals = [basic('#321c0c'), basic('#321c0c')]
  const wheels: T.Group[] = [],
    wings: T.Group[] = [],
    thrusters: T.Sprite[] = [],
    lamps: T.Sprite[] = [],
    fans: T.Group[] = []
  for (const s of [-1, 1]) {
    loft(paint, [
      [0.07, s * 0.79, 0.668, 0.145, 0.088],
      [0.84, s * 0.851, 0.711, 0.202, 0.182],
      [1.54, s * 0.885, 0.768, 0.255, 0.237],
      [2.07, s * 0.887, 0.77, 0.251, 0.193],
      [2.4, s * 0.77, 0.796, 0.295, 0.092],
      [2.49, s * 0.72, 0.82, 0.242, 0.046],
    ])
    spline(paint, 0.057, [
      [s * 0.79, 0.75, -1.18],
      [s * 0.61, 1.19, -0.255],
      [s * 0.55, 1.222, 0.465],
      [s * 0.58, 0.941, 1.64],
      [s * 0.71, 0.864, 2.37],
    ])
    spline(trim, 0.014, [
      [s * 0.83, 0.743, -1.18],
      [s * 0.651, 1.14, -0.255],
      [s * 0.59, 1.18, 0.465],
      [s * 0.64, 0.932, 1.61],
    ])
    spline(lime, 0.016, [
      [s * 1.01, 0.238, -1.47],
      [s * 0.987, 0.212, 0.3],
      [s * 1.054, 0.289, 1.32],
    ])
    box(air, s * 0.998, 0.51, 0.69, 0.071, 0.419, 0.663, 0.035).rotation.x = 0.36
    for (let i = 0; i < 4; i++)
      box(trim, s * 1.039, 0.346 + i * 0.088, 0.622 + i * 0.033, 0.018, 0.022, 0.526, 0.008).rotation.y =
        s * 0.032
    spline(trim, 0.009, [
      [s * 1.01, 0.742, -0.886],
      [s * 0.994, 0.561, -0.78],
      [s * 0.973, 0.283, -0.59],
      [s * 0.979, 0.263, 0.23],
      [s * 1.006, 0.73, 0.484],
    ])
    box(alloy, s * 0.983, 0.727, 0.27, 0.044, 0.028, 0.157, 0.008)
    const mirror = fitting(s * 1.089, 0.956, -0.732)
    box(alloy, s * 0.006, -0.003, 0.082, 0.203, 0.053, 0.016, 0.008, mirror).rotation.y = -s * 0.25
    box(paint, 0, 0, 0, 0.265, 0.086, 0.156, 0.041, mirror).rotation.y = -s * 0.25
    spline(trim, 0.027, [
      [s * 0.79, 0.85, -0.796],
      [s * 1.103, 0.951, -0.72],
    ])
    box(trim, s * 0.887, 0.954, 1.928, 0.244, 0.022, 0.534).rotation.x = 0.16
    for (let j = 0; j < 5; j++)
      box(alloy, s * 0.887, 0.993 - j * 0.013, 1.78 + j * 0.079, 0.194, 0.019, 0.027).rotation.x = 0.28
    for (const z of [-1.47, 1.53]) {
      const wheel = new T.Group()
      wheel.position.set(s * 0.957, 0.373, z)
      root.add(wheel)
      wheels.push(wheel)
      mesh(new T.CylinderGeometry(0.373, 0.373, 0.37, 48), rubber, 0, 0, 0, wheel).rotation.z =
        Math.PI / 2
      for (let j = -2; j <= 2; j++)
        mesh(new T.TorusGeometry(0.368, 0.007, 6, 44), air, j * 0.067, 0, 0, wheel).rotation.y =
          Math.PI / 2
      mesh(new T.TorusGeometry(0.285, 0.022, 8, 44), alloy, s * 0.19, 0, 0, wheel).rotation.y =
        Math.PI / 2
      for (let i = 0; i < 7; i++)
        box(trim, s * 0.197, 0, 0, 0.03, 0.567, 0.026, 0.008, wheel).rotation.x = (i * Math.PI) / 7
      mesh(new T.CylinderGeometry(0.228, 0.228, 0.009, 28), alloy, s * 0.188, 0, 0, wheel).rotation.z =
        Math.PI / 2
      for (let i = 0; i < 7; i++)
        box(alloy, s * 0.214, 0, 0, 0.01, 0.557, 0.009, 0.004, wheel).rotation.x =
          (i * Math.PI) / 7 + 0.044
      mesh(new T.CylinderGeometry(0.061, 0.061, 0.035, 18), trim, s * 0.21, 0, 0, wheel).rotation.z =
        Math.PI / 2
      mesh(new T.TorusGeometry(0.046, 0.006, 6, 18), alloy, s * 0.231, 0, 0, wheel).rotation.y =
        Math.PI / 2
      for (let j = 0; j < 28; j++) {
        const a = (j * Math.PI) / 14
        mesh(
          new T.BoxGeometry(0.284, 0.008, 0.012),
          air,
          0,
          0.373 * Math.cos(a),
          0.373 * Math.sin(a),
          wheel,
        ).rotation.set(a, 0.26, 0, 'XYZ')
      }
      batch(wheel)
    }
    const blinker = signals[s > 0 ? 1 : 0]
    box(blinker, s * 0.766, 0.834, 2.553, 0.496, 0.031, 0.029, 0.01)
    box(blinker, s * 0.953, 0.586, -2.36, 0.16, 0.04, 0.07)
    box(blinker, s * 1.12, 0.947, -0.815, 0.17, 0.019, 0.044)
    for (let k = 0; k < 5; k++)
      box(trim, s * (0.51 + k * 0.081), 0.85, 2.034, 0.027, 0.052, 0.38, 0.01).rotation.x = -0.12
    // Deep separate light wells with slanted light blades and a side repeater.
    for (let i = 0; i < 4; i++) {
      const x = s * (0.532 + i * 0.124)
      const y = 0.683 + i * 0.005
      box(trim, x, y, 2.546, 0.118, 0.238, 0.039, 0.016).rotation.z = -s * 0.24
      box(led, x, y, 2.567, 0.064, 0.11 + i * 0.033, 0.026, 0.013).rotation.z = -s * 0.24
      box(core, x + s * 0.01, y, 2.583, 0.014, 0.088 + i * 0.033, 0.009, 0.004).rotation.z = -s * 0.24
    }
    box(lime, s * 1.096, 0.76, 2.287, 0.024, 0.04, 0.226)
    box(trim, s * 1.072, 0.967, 2.342, 0.036, 0.09, 0.382).rotation.x = -0.11
    spline(paint, 0.079, [
      [s * 0.51, 1.21, 0.72],
      [s * 0.558, 1.094, 1.178],
      [s * 0.658, 0.946, 1.86],
    ])
    for (let n = 0; n < 5; n++)
      box(air, s * 0.81, 0.964, 1.89 + 0.075 * n, 0.196, 0.02, 0.038, 0.006).rotation.x = -0.07
    const lamp = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ff1526',
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    lamps.push(lamp)
    lamp.scale.set(0.94, 0.53, 1)
    lamp.position.set(s * 0.74, 0.683, 2.62)
    body.add(lamp)
    const wing = new T.Group()
    wing.name = 'wing'
    wings.push(wing)
    body.add(wing)
    wing.position.set(s * 0.74, 0.699, 0.13)
    // Cranked gull wing with a recessed inboard lift fan and a swept, split tip.
    const shape = new T.Shape()
    const outline = [
      [0, -0.69],
      [1.38, -0.34],
      [2.09, 0.11],
      [3.53, 0.64],
      [3.63, 1.21],
      [2.8, 1.15],
      [2.36, 1.46],
      [1.31, 1.48],
      [0, 1.03],
    ]
    outline.forEach(([x, z], j) => (j ? shape.lineTo(s * x, z) : shape.moveTo(s * x, z)))
    shape.closePath()
    mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.073,
        bevelThickness: 0.014,
        bevelSize: 0.022,
        bevelSegments: 2,
      }),
      paint,
      0,
      0,
      0,
      wing,
    ).rotation.x = Math.PI / 2
    for (const [j, k] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
    ]) {
      const [x, z] = outline[j],
        [u, v] = outline[k]
      box(
        trim,
        (s * (x + u)) / 2,
        0,
        (z + v) / 2,
        Math.hypot(u - x, v - z),
        0.08,
        0.07,
        0.01,
        wing,
      ).rotation.y = -s * Math.atan2(v - z, u - x)
    }
    box(trim, s * 2.13, 0.021, 0.796, 0.024, 0.019, 1.346, 0.008, wing)
    box(trim, s * 2.37, 0.022, 0.83, 0.16, 0.028, 1.19, 0.006, wing)
    box(blue, s * 2.25, 0.024, 0.787, 0.051, 0.02, 1.25, 0.004, wing)
    box(trim, s * 3.56, 0.107, 0.922, 0.074, 0.315, 0.632, 0.018, wing).rotation.z = -s * 0.36
    box(s > 0 ? blue : led, s * 3.61, 0.259, 0.93, 0.077, 0.045, 0.548, 0.008, wing).rotation.z =
      -s * 0.36
    for (const [r, h, mat] of [
      [0.744, 0.021, trim],
      [0.652, 0.036, alloy],
      [0.592, 0.043, air],
      [0.166, 0.075, trim],
      [0.103, 0.09, lime],
    ] as const) {
      mesh(new T.CylinderGeometry(r, r, 0.041, 40), mat, s * 0.998, h, 0.545, wing)
    }
    const fan = new T.Group()
    wing.add(fan)
    fans.push(fan)
    fan.position.set(s * 0.998, 0.076, 0.545)
    for (let j = 0; j < 15; j++) {
      const a = (j * 2 * Math.PI) / 15
      box(
        alloy,
        0.367 * Math.sin(a),
        0,
        0.367 * Math.cos(a),
        0.06,
        0.015,
        0.425,
        0.005,
        fan,
      ).rotation.set(0.19, a + 0.29, 0)
    }
    batch(fan)
    batch(wing)
    const jet = lamp.clone()
    jet.material = lamp.material.clone()
    jet.material.color.set('#79daff')
    jet.position.set(s * 0.784, 0.329, 2.64)
    thrusters.push(jet)
    body.add(jet)
  }
  for (let j = 0; j < 7; j++) {
    const t = j / 7
    box(trim, 0, 1.17 - t * 0.213, 0.97 + t * 0.79, 1.12 + t * 0.17, 0.026, 0.082, 0.008).rotation.x =
      0.21
  }
  box(led, 0, 1.193, 0.943, 0.62, 0.021, 0.04, 0.006)
  batch(shell)
  const badge = canvas(480, 150)
  badge.fillStyle = '#eee6c9'
  badge.fillRect(0, 0, 480, 150)
  badge.fillStyle = '#23292b'
  badge.fillRect(0, 0, 52, 150)
  badge.fillStyle = '#ba4c22'
  badge.fillRect(55, 0, 12, 150)
  badge.font = '900 98px monospace'
  badge.textAlign = 'center'
  badge.fillStyle = '#0b1014'
  badge.fillText('NC·017', 268, 109)
  mesh(
    new T.PlaneGeometry(0.401, 0.139),
    new T.MeshBasicMaterial({ map: texture(badge) }),
    0,
    0.639,
    2.57,
    body,
  )
  // Active aerofoil pivots into the airflow while braking and stows before flight.
  const aero = new T.Group(),
    foil = new T.Group()
  body.add(aero)
  aero.add(foil)
  aero.position.set(0, 0.77, 2.208)
  for (const s of [-1, 1]) {
    box(trim, s * 0.462, -0.126, 0, 0.044, 0.27, 0.085, 0.009, aero)
    box(alloy, s * 0.462, -0.132, 0.048, 0.027, 0.265, 0.016, 0.004, aero)
    box(trim, s * 0.942, 0, 0.019, 0.025, 0.112, 0.312, 0.012, foil)
  }
  box(trim, 0, 0, 0, 1.891, 0.052, 0.271, 0.023, foil)
  box(alloy, 0, 0.024, -0.069, 1.848, 0.01, 0.08, 0.004, foil)
  box(led, 0, 0.009, 0.136, 0.922, 0.013, 0.011, 0.003, foil)
  batch(foil)
  batch(aero)
  const wingPaint = paint.clone()
  for (const wing of wings)
    for (const piece of wing.children)
      if (piece instanceof T.Mesh && piece.material === paint) piece.material = wingPaint
  return {
    wings,
    wheels,
    root,
    body,
    shell,
    fittings,
    paint,
    pose(
      speed: number,
      steer: number,
      lift: number,
      boost: boolean,
      t: number,
      dt: number,
      brake = false,
    ) {
      wingPaint.color.copy(paint.color)
      const deployed = (1 - lift) * T.MathUtils.smoothstep(speed, 18, 36)
      aero.position.y = T.MathUtils.damp(aero.position.y, 0.765 + 0.445 * deployed, 6, dt)
      foil.rotation.x = T.MathUtils.damp(foil.rotation.x, -deployed * (brake ? 0.8 : 0.095), 9, dt)
      aero.visible = aero.position.y > 0.865
      signals.forEach((m, i) =>
        m.color.set(
          Math.abs(steer) > 0.45 && Number(steer > 0) === i && Math.sin(t * 8) > 0
            ? '#ffac24'
            : '#36170b',
        ),
      )
      led.color.set(brake ? '#ff6444' : '#fa180d')
      core.color.set(brake ? '#fff3bb' : '#ff8955')
      for (const lamp of lamps) lamp.material.opacity = brake ? 0.96 : 0.38
      wingPaint.color.copy(paint.color)
      wheels.forEach((w) => {
        w.position.y =
          0.373 +
          Math.min(0.033, Math.abs(body.rotation.z) * 0.36) *
            Math.sign(w.position.x * body.rotation.z) *
            0.32
        w.rotation.order = 'YXZ'
        if (w.position.z < 0) w.rotation.y = -steer * 0.38 * (1 - lift)
        w.rotation.x -= (speed * dt) / 0.373
      })
      wings.forEach((w, i) => {
        fans[i].rotation.y += (i ? 1 : -1) * dt * lift * (8 + Math.abs(speed) * 0.15)
        w.visible = lift > 0.008
        // Sweep the hinges aft while the telescoping sections retract.
        w.rotation.y = (i ? -1 : 1) * (0.81 * (1 - lift))
        w.scale.x = Math.max(0.001, lift)
        w.scale.z = 0.35 + 0.65 * lift
        w.rotation.z = (i ? 1 : -1) * (0.094 - 0.17 * steer * (i ? 1 : -1))
      })
      for (const jet of thrusters) {
        jet.visible = boost || lift > 0.1
        jet.scale.setScalar((boost ? 1.26 : 0.56) * (1 + 0.105 * Math.sin(t * 41)))
      }
      body.rotation.z = -steer * (0.044 + lift * 0.32)
    },
  }
}
