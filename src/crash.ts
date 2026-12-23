import * as T from 'three'
import { fracture } from './fracture'
import { glow } from './car'
import { scene, player } from './scene'

const { shell, paint, root } = player
export const glass = fracture(scene)
export const wingWear = [0, 0]
export const impactSite = {
  kind: 'Impact',
  shattered: false,
  speed: 0,
  side: 0,
  building: false,
  point: new T.Vector3(),
}
// Store the undeformed local mesh so that a repair is lossless.
const panels = shell.children
  .filter((o) => o instanceof T.Mesh)
  .map((o) => {
    const mesh = o as T.Mesh
    const geo = mesh.geometry
    const position = geo.getAttribute('position') as T.BufferAttribute
    const original = position.clone()
    const tint = new T.BufferAttribute(new Float32Array(position.count * 3).fill(1), 3)
    geo.setAttribute('color', tint)
    if (mesh.material instanceof T.Material) {
      if (mesh.material !== paint) mesh.material = mesh.material.clone()
      mesh.material.vertexColors = true
    }
    return { geo, position, original, tint }
  })
const bits = new T.InstancedMesh(
  new T.OctahedronGeometry(1),
  new T.MeshStandardMaterial({ metalness: 0.78, roughness: 0.21 }),
  25,
)
const sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 80)
const smokeTex = new T.SpriteMaterial({
  map: glow,
  depthWrite: false,
  transparent: true,
  color: '#161829',
})
const smoke = Array.from({ length: 21 }, () => {
  const sprite = new T.Sprite(smokeTex.clone())
  sprite.visible = false
  scene.add(sprite)
  return { sprite, age: 10, velocity: new T.Vector3() }
})
const flash = new T.PointLight('#ff772b', 0, 8)
scene.add(bits, sparks, flash)
bits.frustumCulled = sparks.frustumCulled = false
bits.count = sparks.count = 0
const tmp = new T.Object3D()
const particles = Array.from({ length: 105 }, (_, i) => ({
  p: new T.Vector3(),
  v: new T.Vector3(),
  spin: new T.Vector3(),
  life: 0,
  metal: i < 25,
}))
let puff = 0,
  slot = 0
// Reuse one detached copy per fitting. Geometry and paint stay shared.
const fittings = player.fittings.map((mount) => {
  const debris = mount.clone()
  debris.visible = false
  scene.add(debris)
  return { mount, debris, v: new T.Vector3(), age: 0, ground: 0 }
})
function breakFittings(hit: T.Vector3, force: number, velocity: T.Vector3) {
  if (force < 17 || impactSite.side) return
  for (const part of fittings) {
    const { mount, debris, v } = part
    const mirror = Math.abs(mount.position.x) > 0.9
    const d = hit.distanceTo(mount.position)
    if (!mount.visible || d > (mirror ? 1.2 : 1.57) || force < (mirror ? 17 : 26) + d * 5) continue
    mount.getWorldPosition(debris.position)
    mount.getWorldQuaternion(debris.quaternion)
    part.age = 0
    part.ground = root.position.y
    const sign = Math.sign(mount.position.x || -hit.x || 1)
    v.set(sign * (mirror ? 6 : 3), Math.min(9, force * 0.14), -Math.sign(hit.z) * 3)
      .applyQuaternion(root.quaternion)
      .addScaledVector(velocity, 0.42)
    mount.visible = false
    debris.visible = true
  }
}
function stepFittings(dt: number) {
  for (const part of fittings) {
    const { debris, v } = part
    if (!debris.visible) continue
    part.age += dt
    if (part.age > 5) {
      debris.visible = false
      continue
    }
    v.y -= 9.81 * dt
    debris.position.addScaledVector(v, dt)
    const floor = part.ground + 0.11
    if (debris.position.y < floor) {
      debris.position.y = floor
      v.y = Math.abs(v.y) * 0.31
      const friction = Math.exp(-5 * dt)
      v.x *= friction
      v.z *= friction
      if (v.y < 0.65) debris.rotation.set(0, debris.rotation.y, 0)
    }
    if (debris.position.y > floor + 0.02) {
      debris.rotateX(dt * 6)
      debris.rotateY(dt * 3)
    }
  }
}
export function restore() {
  for (const { mount, debris } of fittings) {
    mount.visible = true
    debris.visible = false
  }
  wingWear.fill(0)
  for (const w of player.wheels) {
    w.rotation.z = 0
    w.position.y = 0.373
  }
  impactSite.side = impactSite.speed = 0
  impactSite.shattered = false
  impactSite.building = false
  for (const { geo, position, original, tint } of panels) {
    position.copyArray(original.array)
    tint.array.fill(1)
    position.needsUpdate = tint.needsUpdate = true
    geo.computeVertexNormals()
  }
  for (const b of particles) b.life = 0
  for (const p of smoke) {
    p.age = 10
    p.sprite.visible = false
  }
  flash.intensity = 0
}
const dir = new T.Vector3(),
  vertex = new T.Vector3()
export function collide(x: number, y: number, z: number, force: number, velocity = new T.Vector3()) {
  // The negative change of momentum points into the crushed surface.
  dir.set(x, y, z).normalize().applyQuaternion(root.quaternion.clone().invert())
  const hit = impactSite.point
    .clone()
    .sub(root.position)
    .applyQuaternion(root.quaternion.clone().invert())
  if (impactSite.side) {
    const i = impactSite.side > 0 ? 1 : 0
    wingWear[i] = Math.min(0.62, wingWear[i] + force * 0.009)
  }
  const crush = hit.clone().clamp(new T.Vector3(-1.12, 0.05, -2.32), new T.Vector3(1.12, 1.27, 2.32))
  breakFittings(crush, force, velocity)
  const scale = T.MathUtils.clamp(force / 46, 0.19, 1.26)
  if (force > 26 && !impactSite.side)
    for (const w of player.wheels) {
      const load = Math.max(0, 1 - w.position.distanceToSquared(crush) / 3.6)
      const bend = load * Math.min(0.58, (force - 26) * 0.009)
      w.rotation.z = T.MathUtils.clamp(w.rotation.z + Math.sign(w.position.x) * bend, -0.65, 0.65)
      w.position.y = 0.373 + Math.abs(w.rotation.z) * 0.11
    }
  for (const { geo, position, original, tint } of panels) {
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i)
      const weight = Math.max(0, 1 - vertex.distanceToSquared(crush) / 3.7)
      if (!weight) continue
      // Fold across the impact normal. Anchor creases to rest coordinates so
      // subsequent strikes deepen the same ridges instead of adding noise.
      const ox = original.getX(i),
        oy = original.getY(i),
        oz = original.getZ(i)
      const along = ox * dir.x + oz * dir.z
      const across = ox * dir.z - oz * dir.x
      const buckle =
        Math.sin(along * 21 + Math.cos(across * 5) * 1.3 + oy * 4) * Math.cos(across * 3 + oy * 7)
      const k = weight * scale * (impactSite.side ? 0.3 : 1)
      // Fold the hood or trunk upward under longitudinal compression.
      const fold = Math.abs(dir.z) * Math.max(0, 1 - Math.abs(Math.abs(vertex.z) - 1.72) * 1.57)
      vertex.y += fold * k * k * 0.36 * Math.max(0, Math.min(1, (vertex.y - 0.41) * 4))
      vertex.addScaledVector(dir, -k * (0.52 + 0.14 * buckle))
      vertex.y += k * (0.068 + 0.14 * buckle)
      // Limit accumulated displacement under repeated contact with a wall.
      vertex.set(vertex.x - ox, vertex.y - oy, vertex.z - oz).clampLength(0, 0.79)
      position.setXYZ(i, ox + vertex.x, Math.max(0.08, oy + vertex.y), oz + vertex.z)
      const dark = Math.max(0.07, tint.getX(i) - k * (0.63 + 0.48 * buckle))
      tint.setXYZ(i, dark, dark, dark)
    }
    position.needsUpdate = tint.needsUpdate = true
    geo.computeVertexNormals()
  }
  hit.applyQuaternion(root.quaternion).add(root.position)
  flash.position.copy(hit)
  flash.intensity = 16 * scale
  const outward = new T.Vector3(-x, -y, -z).normalize()
  for (const b of particles) {
    b.p.copy(hit)
    b.v
      .set(Math.random() - 0.5, Math.random() * 0.83, Math.random() - 0.5)
      .multiplyScalar((b.metal ? 14 : 35) * (0.6 + scale * 0.5))
    if (impactSite.building) {
      const intoWall = b.v.dot(outward)
      if (intoWall < 0) b.v.addScaledVector(outward, -1.38 * intoWall)
      b.v.addScaledVector(outward, scale * 2)
      if (impactSite.kind === 'Glass breach') b.v.multiplyScalar(0.42)
    }
    b.spin.set(Math.random() * 17, Math.random() * 21, Math.random() * 12)
    b.life = (0.45 + Math.random() * 0.7) * (b.metal ? 1.7 : 0.8)
  }
}
export function effects(dt: number, damage: number, velocity: number) {
  stepFittings(dt)
  glass.step(dt)
  flash.intensity *= Math.exp(-dt * 12)
  bits.count = sparks.count = 0
  for (const b of particles) {
    if (b.life <= 0) continue
    b.life -= dt
    b.v.y -= 20 * dt
    b.p.addScaledVector(b.v, dt)
    if (b.p.y < 0.05) {
      b.p.y = 0.05
      b.v.y *= -0.47
      b.v.multiplyScalar(0.71)
    }
    const out = b.metal ? bits : sparks
    tmp.position.copy(b.p)
    if (b.metal) {
      tmp.rotation.set(b.spin.x * b.life, b.spin.y * b.life, b.spin.z * b.life)
      tmp.scale.set(0.058, 0.027, 0.145)
      out.setColorAt(out.count, b.spin.x > 7 ? paint.color : new T.Color('#273141'))
    } else {
      tmp.lookAt(vertex.copy(b.p).add(b.v))
      tmp.scale.set(0.021, 0.019, 0.026 * b.v.length())
      out.setColorAt(out.count, new T.Color(1, Math.max(0.06, b.life), 0.043))
    }
    tmp.updateMatrix()
    out.setMatrixAt(out.count++, tmp.matrix)
  }
  for (const m of [bits, sparks]) {
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
  if (damage >= 32 && (puff -= dt) <= 0) {
    puff = damage > 75 ? 0.047 : 0.094
    const p = smoke[slot++ % smoke.length]
    p.age = 0
    p.sprite.position
      .set((Math.random() - 0.5) * 1.28, 0.77, 1.68)
      .applyQuaternion(root.quaternion)
      .add(root.position)
    p.velocity
      .set(Math.random() - 0.5, 1.5 + Math.random(), Math.min(9, velocity * 0.26))
      .applyQuaternion(root.quaternion)
  }
  smoke.forEach(({ sprite, velocity: v }, i) => {
    const age = (smoke[i].age += dt)
    sprite.visible = age < 1.48
    if (!sprite.visible) return
    sprite.position.addScaledVector(v, dt)
    sprite.scale.setScalar(0.87 + age * 2.45)
    sprite.material.opacity = (1 - age / 1.48) * Math.min(0.95, damage * 0.009)
  })
}
