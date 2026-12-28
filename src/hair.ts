import { receivesSun } from './lighting'
import * as T from 'three'
import { build } from './figure'

// Each style fits the same skull. The locks start at the part and follow
// the volume of the head before curving down past the temple or nape.
export function hairstyle(style: number) {
  const { add, finish } = build()
  const bob = style === 1,
    crop = style === 2
  function hairline(a: number) {
    const side = 1 - Math.cos(a)
    return 0.085 - 0.086 * side + 0.005 * Math.sin(a * 2.2) + 0.003 * Math.cos(a * 13)
  }
  const rows = 15,
    cols = 72
  const p: number[] = [],
    ix: number[] = [],
    fibres: number[] = []
  for (let j = 0; j <= rows + 1; j++) {
    const t = Math.min(j / rows, 1)
    for (let k = 0; k < cols; k++) {
      const a = (k / cols) * Math.PI * 2 - Math.PI
      const arc = Math.acos((hairline(a) - 0.024) / 0.149) * t
      const h = 0.024 + Math.cos(arc) * (crop ? 0.125 : 0.129) - (j > rows ? 0.01 : 0)
      const sweep = 0.12 * Math.sin(arc * 2)
      const ripple = 1 + 0.017 * Math.cos(a * 27 + t * 7) + 0.013 * Math.sin(a * 17 + t * 9)
      const r = Math.sin(arc) * ripple * (j > rows ? 0.73 : 1 + 0.06 * Math.cos(arc) ** 2)
      p.push(
        (crop ? 0.095 : 0.096) * r * Math.sin(a + sweep),
        h,
        (crop ? 0.121 : 0.122) * r * Math.cos(a + sweep) - 0.003,
      )
      fibres.push((k / cols) * 248, t, 1)
      if (j) {
        const i = j * cols + k,
          n = j * cols + ((k + 1) % cols)
        ix.push(i - cols, i, n, n, n - cols, i - cols)
      }
    }
  }
  const scalp = new T.BufferGeometry()
  scalp.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  scalp.setIndex(ix)
  scalp.computeVertexNormals()
  add(scalp, 0xc3b5b0)
  function lock(points: number[][], radius: number, tone: number, taper = 0.15) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const segments = radius < 0.003 ? 6 : 9
    const g = new T.TubeGeometry(path, segments, radius, 5)
    const pos = g.attributes.position
    for (let i = 0; i <= segments; i++) {
      const middle = path.getPointAt(i / segments)
      const s =
        (1 - (1 - taper) * T.MathUtils.smoothstep(i / segments, 0.42, 1)) *
        (0.68 + 0.32 * Math.sin((i / segments) * Math.PI))
      for (let j = 0; j < 6; j++) {
        const k = i * 6 + j
        fibres.push(j * 3.7, i / segments, 0)
        pos.setXYZ(
          k,
          middle.x + s * (pos.getX(k) - middle.x),
          middle.y + s * (pos.getY(k) - middle.y),
          middle.z + s * (pos.getZ(k) - middle.z),
        )
      }
    }
    // Tube normals already agree across the seam. Retain them through the taper.
    add(g, tone)
  }
  if (crop) {
    for (let k = 0; k < 21; k++) {
      const a = (k - 10) * 0.13 + 0.024 * Math.sin(k * 3.7),
        u = Math.sin(a),
        v = Math.cos(a)
      lock(
        [
          [u * 0.087, 0.032 + 0.046 * v + 0.008 * Math.sin(3.1 * k), 0.097 * v],
          [u * 0.069, 0.098, 0.083 * v],
          [u * 0.052, 0.134, 0.032 * v],
          [u * 0.034, 0.139, -0.03],
        ],
        0.004,
        k % 3 ? 0xe1d6cd : 0xb2aaa6,
      )
    }
  } else
    for (const side of [-1, 1]) {
      for (let i = 0; i < 17; i++) {
        const t = i / 16,
          a = t * Math.PI * 0.89
        const x = Math.cos(a),
          z = Math.sin(a)
        const lockWidth = 0.007 + 0.004 * Math.cos((t - 0.4) * 3) + 0.002 * Math.sin(i * 2.78)
        const endY = bob
          ? -0.131 - 0.012 * Math.sin(i * 2.7) - 0.036 * t
          : 0.028 - 0.049 * t + 0.014 * Math.sin(i * 2.7)
        const path = [
          [-0.022, 0.139 - 0.049 * x * x, 0.089 * x],
          [side * 0.04, 0.144 - 0.058 * x * x + 0.003 * Math.sin(i * 4), 0.103 * x],
          [side * (0.069 + 0.018 * z), 0.096 - 0.042 * x, 0.087 * x],
          [side * (0.077 + 0.021 * z), 0.035 + 0.008 * Math.sin(i * 7), 0.057 * x],
          [side * (0.077 + 0.015 * z), endY, 0.045 * x - 0.009],
        ]
        if (bob) path.splice(4, 0, [side * (0.092 + 0.018 * z), -0.054, 0.069 * x - 0.014])
        lock(
          path,
          lockWidth,
          i % 4 === 1 ? 0xfce7d4 : i % 3 === 0 ? 0xaba5a1 : 0xd9cfca,
          bob ? 0.54 : 0.16,
        )
      }
      // Flyaways trace the part into the temples instead of a straight cap edge.
      for (let k = 0; k < 6; k++) {
        const t = k / 5
        const r = side * (0.052 + t * 0.028)
        lock(
          [
            [-0.02, 0.113 - 0.028 * t, 0.078 + t * 0.018],
            [side * 0.028, 0.101 - 0.028 * t, 0.099 + t * 0.012],
            [r, 0.074 - 0.026 * t, 0.083 - t * 0.011],
            [r + side * 0.004, 0.044 - t * 0.043 + 0.012 * Math.sin(k * 3.55), 0.079 - t * 0.033],
          ],
          0.0027 + 0.0005 * Math.sin(k * 5),
          k % 2 ? 0xd3bda9 : 0xffffff,
          0.03,
        )
      }
      if (bob)
        for (let j = 0; j < 8; j++) {
          const a = j * 0.16
          const x = side * Math.sin(a) * 0.096,
            z = -Math.cos(a) * 0.112
          lock(
            [
              [x * 0.45, 0.121, z * 0.37],
              [x * 0.9, 0.065, z],
              [x, -0.047, z],
              [x * 1.05, -0.164 + 0.008 * Math.sin(j * 2), z * 0.88],
            ],
            0.021,
            0xd7cdc9,
            0.85,
          )
        }
    }
  const g = finish()
  g.setAttribute('fibre', new T.Float32BufferAttribute(fibres, 3))
  return g
}

export function hairMaterial() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 })
  receivesSun(mat)
  const light = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    light.call(mat, s, r)
    s.vertexShader =
      'attribute vec3 fibre; varying vec3 hairST;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 hairST=fibre;`,
      )
    s.fragmentShader =
      'varying vec3 hairST;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 float curl=hairST.x+.19*sin(hairST.y*7.+hairST.x*.123);
 float fibreLight=sin(curl*6.28)+.54*sin(curl*11.2+hairST.y*1.4);
 float hairFade=1.-smoothstep(.24,1.23,fwidth(curl));
 float roots=smoothstep(.03,.62,hairST.y);
 diffuseColor.rgb*=(.72+.31*roots)*(.98+.29*hairFade*fibreLight+.16*sin(curl*1.17));
 `,
      )
  }
  return mat
}
