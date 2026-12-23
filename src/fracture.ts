import * as T from 'three'
import { canvas, texture } from './car'

// A bounded pool of scars stays in world space when the nearby street is rebuilt.
function cracks() {
  const c = canvas(512, 512)
  c.translate(256, 256)
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 170)
  g.addColorStop(0, '#02060bf5')
  g.addColorStop(0.41, '#101824bb')
  g.addColorStop(1, '#06132100')
  c.fillStyle = g
  c.fillRect(-256, -256, 512, 512)
  let seed = 127
  const random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const rays = Array.from({ length: 29 }, (_, i) => {
    const angle = ((i + random() * 0.74) * Math.PI * 2) / 29
    return Array.from({ length: 9 }, (_, j) => {
      const a = angle + (random() - 0.5) * 0.13,
        r = 3 + j * (17 + random() * 11)
      return [Math.cos(a) * r, Math.sin(a) * r]
    })
  })
  for (const [i, ray] of rays.entries())
    for (let k = 1; k < 9; k++) {
      const [x, y] = ray[k],
        [u, v] = ray[k - 1]
      c.beginPath()
      c.moveTo(u, v)
      c.lineTo(x, y)
      if (random() < 0.85 - k * 0.07) {
        const end = rays[(i + 1) % rays.length][k]
        c.lineTo(end[0], end[1])
      }
      c.lineWidth = 4 - k * 0.32
      c.strokeStyle = '#040916bd'
      c.stroke()
      c.lineWidth = 2.5 - k * 0.21
      c.strokeStyle = random() < 0.4 ? '#96cdecaa' : '#edfeffdf'
      c.stroke()
      if (k < 4 && random() < 0.62) {
        c.closePath()
        c.fillStyle = random() < 0.5 ? '#010913e8' : '#9cc0ce72'
        c.fill()
      }
    }
  return texture(c)
}
function masonryScar() {
  const c = canvas(256, 256)
  c.translate(128, 128)
  let seed = 47
  const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    for (let j = 0; j < 64; j++) {
      const a = (j * Math.PI) / 32,
        r = (95 - 18 * i) * (0.67 + 0.36 * rand())
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.72)
    }
    c.closePath()
    c.fillStyle = ['#40383199', '#a49a86', '#544d46', '#242527'][i]
    c.fill()
  }
  for (let i = 0; i < 180; i++) {
    const a = rand() * Math.PI * 2,
      r = 26 + 84 * rand()
    c.fillStyle = rand() > 0.5 ? '#d5cab893' : '#181a1fb8'
    c.fillRect(Math.cos(a) * r, Math.sin(a) * r * 0.7, 2 + rand() * 6, 1 + rand() * 4)
  }
  return texture(c)
}
// Splinters stay in the channels around a missing pane. The central area
// remains open so the car and recessed display are visible from either side.
function splinters() {
  const c = canvas(512, 384)
  let seed = 19
  const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(256, 192)
    c.rotate((i * Math.PI) / 2)
    const w = i % 2 ? 384 : 512,
      h = i % 2 ? 512 : 384
    c.translate(-w / 2, -h / 2)
    for (let j = 0; j < w; ) {
      const span = 7 + rand() * 32
      c.beginPath()
      c.moveTo(j, 0)
      c.lineTo(j + span, 0)
      c.lineTo(j + span * (rand() * 1.9 - 0.38), 3 + rand() ** 3 * (i === 0 ? 103 : 48))
      c.closePath()
      c.fillStyle = rand() > 0.5 ? '#8dabc36e' : '#223c56a3'
      c.fill()
      c.lineWidth = 1.4
      c.strokeStyle = '#c6f9ffcc'
      c.stroke()
      j += span
    }
    c.restore()
  }
  return texture(c)
}
export function fracture(scene: T.Scene) {
  const plane = new T.PlaneGeometry()
  const mat = new T.MeshBasicMaterial({
    map: cracks(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  })
  const chipMat = mat.clone()
  chipMat.map = masonryScar()
  const rimMat = mat.clone()
  rimMat.map = splinters()
  rimMat.side = T.DoubleSide
  const scars = Array.from({ length: 20 }, () => {
    const mesh = new T.Mesh(plane, mat)
    mesh.visible = false
    mesh.renderOrder = 2
    scene.add(mesh)
    return mesh
  })
  const piece = new T.BufferGeometry()
  piece.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.63, -0.38, 0, 0.65, -0.45, 0, -0.12, 0.74, 0], 3),
  )
  piece.computeVertexNormals()
  const shards = new T.InstancedMesh(
    piece,
    new T.MeshStandardMaterial({
      roughness: 0.11,
      metalness: 0.7,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
    250,
  )
  shards.frustumCulled = false
  shards.count = 0
  scene.add(shards)
  const pieces = Array.from({ length: shards.instanceMatrix.count }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    spin: 0,
    size: 0,
  }))
  const tmp = new T.Object3D(),
    color = new T.Color()
  let mark = 0,
    slot = 0
  function burst(p: T.Vector3, out: T.Vector3, force: number, spread = 0) {
    const rate = Math.min(1, force / 45)
    for (let i = 0; i < 34 + rate * 64; i++) {
      const b = pieces[slot++ % pieces.length]
      b.p.copy(p)
      if (spread) {
        const lateral = (Math.random() - 0.5) * spread
        b.p.x += out.z * lateral
        b.p.z -= out.x * lateral
        b.p.y += Math.random() * 2.4 - 0.56
      }
      b.v
        .set(Math.random() - 0.5, Math.random() * 0.74, Math.random() - 0.5)
        .multiplyScalar(7 + rate * 8)
      b.v.addScaledVector(out, 5 + rate * Math.random() * 10)
      b.spin = (Math.random() - 0.5) * 38
      b.size = 0.04 + Math.random() ** 2 * (spread ? 0.42 : 0.22)
      b.life = 0.62 + Math.random() * 1.45
    }
  }
  return {
    burst,
    opening(p: T.Vector3, normal: T.Vector3, width: number) {
      const decal = scars[mark++ % scars.length]
      decal.material = rimMat
      decal.scale.set(width, 3.28, 1)
      decal.position.copy(p).addScaledVector(normal, 0.02)
      decal.position.y = 1.87
      decal.lookAt(decal.position.clone().add(normal))
      decal.visible = true
    },
    removeAtPoint(p: T.Vector3, radius: number) {
      for (const mesh of scars)
        if (
          mesh.visible &&
          mesh.material === mat &&
          mesh.position.distanceToSquared(p) < radius * radius
        )
          mesh.visible = false
    },
    chip(p: T.Vector3, normal: T.Vector3, force: number) {
      const decal = scars[mark++ % scars.length]
      decal.material = chipMat
      const w = T.MathUtils.clamp(0.57 + force * 0.052, 1, 3.5)
      decal.scale.set(w, w * 0.74, 1)
      decal.position.copy(p).addScaledVector(normal, 0.09)
      decal.position.y = Math.max(w * 0.29, p.y)
      decal.lookAt(decal.position.clone().add(normal))
      decal.visible = true
    },
    hit(p: T.Vector3, normal: T.Vector3, force: number) {
      const decal = scars[mark++ % scars.length]
      decal.material = mat
      const d = T.MathUtils.clamp(1.2 + force * 0.067, 1.4, 5.4)
      decal.scale.setScalar(d)
      decal.position.copy(p).addScaledVector(normal, p.y < 3.45 ? 0.038 : 0.19)
      decal.position.y = Math.max(d * 0.36, p.y)
      decal.lookAt(decal.position.clone().add(normal))
      decal.rotateZ(Math.random() * 6.28)
      decal.visible = true
      burst(p, normal, force)
    },
    removeAt(x: number, z: number) {
      for (const mesh of scars)
        if (Math.abs(mesh.position.x - x) < 22 && Math.abs(mesh.position.z - z) < 22)
          mesh.visible = false
    },
    clear() {
      for (const s of scars) s.visible = false
      for (const b of pieces) b.life = 0
      shards.count = 0
    },
    step(dt: number) {
      let k = 0
      for (const b of pieces) {
        if (b.life <= 0) continue
        b.life -= dt
        b.v.y -= 9.81 * dt
        b.p.addScaledVector(b.v, dt)
        if (b.p.y < 0.29) {
          b.p.y = 0.29
          b.v.y *= -0.36
          b.v.x *= 0.69
          b.v.z *= 0.69
        }
        tmp.position.copy(b.p)
        tmp.rotation.set(b.spin * b.life, b.life * 7, b.spin)
        tmp.scale.setScalar(b.size * Math.min(1, Math.max(0, b.life) * 2.7))
        tmp.updateMatrix()
        shards.setMatrixAt(k, tmp.matrix)
        shards.setColorAt(k++, color.set(b.spin > 5 ? '#effdff' : b.spin < -6 ? '#5d9eac' : '#9ecde9'))
      }
      shards.count = k
      if (k) {
        shards.instanceMatrix.needsUpdate = true
        if (shards.instanceColor) shards.instanceColor.needsUpdate = true
      }
    },
  }
}
