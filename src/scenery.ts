import * as T from 'three'
import { themeFor } from './realms'

export type Put = (
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  turn?: number,
  tilt?: number,
) => void
export type Mat = (key: string, color: string, geo?: T.BufferGeometry, lit?: boolean) => void
type Collider = { x: number; z: number; r: number; h: number }

// Each family shares geometry and materials across the entire course.
export function landscape(id: number, path: T.Vector3[], put: Put, mat: Mat, obstacles: Collider[]) {
  const m = themeFor(id)!
  const round = new T.CylinderGeometry(1, 1, 1, 10)
  const crown = new T.IcosahedronGeometry(1, 1)
  const cone = new T.ConeGeometry(1, 1, 10)
  const cap = new T.CylinderGeometry(0.62, 1, 1, id === 6 ? 19 : 10, id === 6 ? 6 : 1)
  if (id === 6) {
    const p = cap.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        y = p.getY(i),
        r = 1 + 0.16 * Math.sin(x * 13 + z * 6 + y * 2) + 0.09 * Math.sin(z * 31 + x * 13)
      p.setXYZ(i, x * r, y + 0.16 * Math.sin(13 * z + x * 2), z * r)
    }
    cap.computeVertexNormals()
  }
  const ring = new T.TorusGeometry(1, 0.055, 5, 32)
  const paint = m.ink
  mat('body', m.stone)
  mat('column', m.stone, round)
  mat('cap', m.stone, cap)
  mat('canopy', m.leaf, crown)
  mat('peak', m.leaf, cone)
  mat('orb', id === 12 ? '#60bdae' : m.ink, crown, true)
  mat('halo', id === 11 ? '#517686' : m.ink, ring, id !== 11)
  mat('haloRim', '#72dada', new T.TorusGeometry(1, 0.012, 5, 48), true)
  mat('bulb', m.leaf, round, id !== 13)
  mat('trim', id === 14 ? '#a7606b' : m.leaf, undefined, true)
  mat('post', '#242432')
  mat('light', id === 14 ? '#428799' : paint, undefined, true)
  mat('gold', '#ffdb96', undefined, true)
  mat('blush', '#ffe6da', crown)
  const quartz = new T.CylinderGeometry(0.09, 0.97, 1, 6, 6)
  const sides = quartz.attributes.position
  for (let j = 0; j < sides.count; j++) {
    const y = sides.getY(j) + 0.5,
      k = (y > 0.92 ? 0.025 : 1 - y * 0.25) / (0.97 - 0.88 * y)
    sides.setXYZ(j, sides.getX(j) * k, sides.getY(j), sides.getZ(j) * k)
  }
  quartz.computeVertexNormals()
  mat('crystal', m.leaf, quartz)
  mat('tip', m.stone, cone)
  mat('ruby', '#c32729')
  if (id === 3) {
    const roof = new T.CylinderGeometry(0.39, 1, 1, 4, 5).rotateY(Math.PI / 4)
    const attr = roof.attributes.position
    for (let i = 0; i < attr.count; i++) {
      const y = attr.getY(i) + 0.5
      attr.setY(i, y * y - 0.5)
    }
    roof.computeVertexNormals()
    mat('tile', '#2c2c43', roof)
  }
  mat('ivy', m.leaf, cap)
  // Roadside structures repeat on the circuit, leaving the drivable lane clear.
  const step = id === 11 ? 10 : id === 3 ? 12 : 15
  for (let i = 3; i < 360; i += step) {
    const p = path[i],
      next = path[i + 1]
    const a = Math.atan2(next.x - p.x, next.z - p.z)
    const at = (k: string, s: number, y: number, w: number, h: number, d: number) =>
      put(k, p.x + Math.cos(a) * s, y, p.z - Math.sin(a) * s, w, h, d, a)
    if (id === 3) {
      for (const side of [-16, 16]) {
        at('ruby', side, 8, 1.4, 16, 1.4)
        at('post', side, 1, 1.9, 2, 1.9)
        at('gold', side, 12.7, 1.7, 0.24, 1.7)
        at('bulb', side * 0.83, 10.3, 0.75, 1.72, 0.75)
      }
      at('ruby', 0, 15.2, 39, 1.5, 2)
      at('post', 0, 16.3, 42, 0.94, 2.4)
      at('ruby', 0, 12, 36, 0.62, 0.87)
      at('gold', 0, 13.35, 1.5, 2.5, 0.67)
    } else if (id === 11) {
      at('halo', 0, 1, 19, 19, 2.8)
      at('haloRim', 0, 1, 18, 18, 3.2)
      for (let j = -6; j <= 6; j++) {
        const t = (j * Math.PI) / 14
        put(
          'post',
          p.x + Math.cos(a) * 19 * Math.sin(t),
          1 + 19 * Math.cos(t),
          p.z - Math.sin(a) * 19 * Math.sin(t),
          1.1,
          3.12,
          4.5,
          a,
          -t,
        )
      }
    } else if (id === 8 || id === 14) {
      for (const side of [-16, 16]) {
        at('post', side, 8, 1.3, 16, 1.6)
        at('light', side * 0.95, 8, 0.22, 16, 1.66)
      }
      at('post', 0, 16, 34, 1.4, 1.4)
      at('trim', 0, 15.2, 32, 0.22, 1.6)
    } else if (id === 4) {
      for (const side of [-18, 18]) {
        at('column', side, 8, 1.5, 16, 1.5)
        at('body', side, 16, 4, 2, 4)
        at('bulb', side, 14.6, 1.62, 0.36, 1.62)
        at('body', side, 1, 5, 2, 5)
      }
    } else if (id === 9 || id === 10) {
      for (const side of [-20, 20]) {
        at('body', side, 4, 0.5, 8, 0.5)
        at('light', side, 8, 0.68, 1, 0.68)
        at('post', side, 1, 2, 2, 2)
        at('trim', side, 5.8, 2.6, 0.45, 1)
      }
    }
  }
  return (x: number, z: number, r: number, h: number, i: number) => {
    const add = (key: string, y: number, w: number, height: number, d = w, turn = 0, tilt = 0) =>
      put(key, x, y, z, w, height, d, turn, tilt)
    const solid = (radius: number, height: number) => obstacles.push({ x, z, r: radius, h: height })
    switch (id) {
      case 3: {
        if (i % 6) {
          const t = 10 + h * 0.14
          add('column', t * 0.4, 1.4, t * 0.8)
          for (let j = 0; j < 5; j++) {
            const a = j * 2.4 + i
            put(
              j % 3 ? 'canopy' : 'blush',
              x + Math.cos(a) * 6,
              t + j * 1.1,
              z + Math.sin(a) * 6,
              8,
              5,
              7,
              a,
            )
            put('column', x + Math.cos(a) * 3, t * 0.76, z + Math.sin(a) * 3, 0.54, 9, 0.54, -a, -0.74)
          }
          solid(1.6, t)
        } else {
          for (let j = 0; j < 5; j++) {
            const w = 19 - j * 2
            add('ruby', j * 10 + 4, w, 8)
            add('gold', j * 10 + 5, w + 0.3, 2)
            add('tile', j * 10 + 10, w * 1.08, 6)
            for (let k = -3; k <= 3; k++)
              put('column', x + k * w * 0.15, j * 10 + 4, z + w * 0.51, 0.29, 7, 0.29)
            add('post', j * 10 + 7, w * 1.5, 0.3)
          }
          add('gold', 53, 1, 13)
          solid(9, 50)
        }
        break
      }
      case 4: {
        const n = i % 4 === 0 ? 6 : 2
        for (let k = 0; k < n; k++) {
          const w = r * 1.48 * (1 - 0.13 * k)
          add('body', k * 6 + 3, w, 6)
          add('ivy', k * 6 + 5.3, w * 0.74, 1.6, w * 0.74, 0.4)
        }
        for (const side of [-1, 1]) {
          const y = 12 + (i % 17)
          put('column', x + side * r * 0.24, 6 * n + y / 2, z, 2.1, y, 2.1)
          put('body', x + side * r * 0.24, 6 * n + y, z, 5, 2, 5)
        }
        add('orb', 6 * n + 6, 2.7, 5)
        solid(r * 0.69, 6 * n + 8)
        break
      }
      case 5: {
        const t = 42 + h * 0.86
        add('cap', t * 0.43, 4, t * 0.86)
        for (let j = 0; j < 6; j++)
          put('cap', x + Math.cos(j) * 3, 3, z - Math.sin(j) * 3, 1.9, 11, 1.6, j, 0.45)
        for (let j = 0; j < 6; j++)
          add('peak', t * (0.51 + 0.082 * j), 15 - j * 1.74, t * 0.31, 15 - j * 1.74, i + j)
        if (i % 3 === 0)
          for (let j = 0; j < 8; j++)
            put('orb', x + Math.sin(j) * 10, 4 + j, z + Math.cos(j) * 11, 0.28, 0.28, 0.28)
        solid(3.65, t)
        break
      }
      case 6: {
        const t = h * (i % 5 ? 0.66 : 1.42)
        for (let j = 0; j < 5; j++) {
          const w = r * (1 - 0.135 * j)
          add('cap', t * (0.1 + j * 0.19), w, t * 0.21, w, i)
          if (j === 4) add('bulb', t * 0.962, w * 0.55, t * 0.03, w * 0.55, i)
        }
        solid(r * 0.72, t)
        break
      }
      case 7: {
        add('crystal', h * 0.39, r * 0.42, h * 0.63, r * 0.42, i, 0.12)
        for (let j = 0; j < 5; j++) {
          const a = j * 1.257 + i
          put(
            j === 2 ? 'orb' : 'crystal',
            x + r * 0.38 * Math.cos(a),
            h * 0.2,
            z - r * 0.38 * Math.sin(a),
            r * 0.14,
            h * 0.45,
            r * 0.14,
            a,
            -0.39,
          )
        }
        add('halo', h * 0.84, r * 0.43, r * 0.43, r * 0.28, i, 0.35)
        solid(r * 0.44, h)
        break
      }
      case 8: {
        if (i % 2) {
          add('cap', h * 0.5, 10, h)
          add('bulb', h, 6.7, 3)
          for (let j = 0; j < 3; j++) add('bulb', h * 0.65 + j * 5, 8, 1)
          add('orb', h + 4, 4, 8)
          solid(9, h)
        } else {
          for (const side of [-1, 1]) put('post', x + side * 5, 32, z, 1.6, 66, 1.6, 0, side * 0.125)
          for (let j = 0; j < 8; j++) {
            add('body', 4 + j * 8, 23 - j * 2, 1, 2, 0, j % 2 ? 0.6 : -0.6)
            if (j > 4) add('light', j * 8, 37, 1.2, 1)
          }
          add('orb', 67, 2, 2)
          solid(7, 67)
        }
        break
      }
      case 9: {
        if (i % 3) {
          add('blush', 1, r * 0.7, r * 0.54)
          add('bulb', 3, r * 0.71, 1)
          add('column', 1, r * 0.8, 2)
          add('post', r * 0.5, 1, 14)
          for (let j = 0; j < 8; j++) {
            const a = j * Math.PI * 0.25
            put(
              'post',
              x + Math.sin(a) * r * 0.58,
              r * 0.3,
              z + Math.cos(a) * r * 0.58,
              3,
              1.15,
              0.75,
              a,
            )
          }
          add('orb', r * 0.5 + 7, 0.8, 1)
          solid(r * 0.7, r * 0.5)
        } else {
          add('cap', h * 0.2, 7, h * 0.4)
          add('cap', h * 0.42, 18, 6, 18, i, 0.42)
          add('halo', h * 0.47, 14, 14, 12, i, 0.42)
          add('light', h * 0.55, 1, h * 0.22)
          solid(6, h * 0.44)
        }
        break
      }
      case 10: {
        if (i % 4 === 0) {
          add('column', 37, 5, 74)
          add('tip', 84, 5, 20)
          for (const side of [-1, 1]) put('column', x + side * 6.4, 21, z, 2.1, 42, 2.1)
          add('bulb', 59, 5.1, 4)
          add('post', 41, 1.5, 82, 1.5, 0.2, 0.23)
          solid(7, 80)
        } else {
          add('cap', h * 0.17, r * 0.52, h * 0.34)
          add('bulb', h * 0.28, r * 0.45, 1.5)
          add('column', h * 0.4, r * 0.33, h * 0.17)
          add('post', h * 0.57, 0.6, h * 0.22)
          add('orb', h * 0.69, 1, 1)
          solid(r * 0.48, h * 0.49)
        }
        break
      }
      case 11: {
        add('column', h * 0.5, 3, h)
        add('body', h * 0.87, 16, 25, 16)
        for (let j = 0; j < 4; j++) add('halo', h + j * 6, 16 + j * 4, 16 + j * 4, 11, i)
        add('orb', h + 9, 4, 4)
        solid(4, h)
        break
      }
      case 12: {
        const t = 8 + h * 0.19
        add('canopy', 3, r * 0.38, 6)
        for (let j = 0; j < 6; j++) {
          const a = i + j * 1.05
          const tx = x + Math.cos(a) * 6,
            tz = z - Math.sin(a) * 6
          put('crystal', tx, t * 0.5, tz, 2.7, t * 0.65, 2.7, a, -0.42)
          put('orb', tx + Math.cos(a) * t * 0.21, t, tz - Math.sin(a) * t * 0.21, 2, 2, 2)
        }
        solid(r * 0.3, 8)
        break
      }
      case 13: {
        if (i % 2) {
          const t = 18 + h * 0.32
          add('column', t * 0.5, 1.5, t)
          add('canopy', t, 12, 12, 4, i)
          for (let j = 1; j < 4; j++) add('halo', t, 3 * j, 3 * j, 75 / j, i)
          solid(1.7, t)
        } else {
          for (let j = 0; j < 6; j++) add(j % 2 ? 'column' : 'bulb', 4 + j * 8, 11, 8)
          add('blush', 48, 12, 8)
          add('canopy', 55, 4, 4)
          solid(11, 55)
        }
        break
      }
      case 14: {
        const w = r * 1.2,
          t = h * 1.65
        add('body', t * 0.5, w, t)
        for (const side of [-1, 1]) {
          put('trim', x + (side * w) / 2, t * 0.5, z + w / 2, 0.55, t, 0.55)
          put('light', x - (side * w) / 2, t * 0.5, z - w / 2, 0.55, t, 0.55)
        }
        for (let j = 0; j < 6; j++) add(i % 2 ? 'light' : 'trim', t - j * 3, w + 0.3, 0.47)
        solid(w * 0.54, t)
        break
      }
    }
  }
}
