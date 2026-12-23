import * as T from 'three'
import { roll } from './air-roll'

// Two tapered ribbons share a fixed buffer. Keep only the last third of a
// second of the wing path and retire it immediately on a reset or teleport.
export function wingTrails(scene: T.Scene) {
  const count = 24,
    lifetime = 0.34
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(count * 12), 3).setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(count * 16), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', color)
  const indices = []
  for (let i = 1; i < count; i++)
    for (const k of [0, 2]) {
      const n = i * 4 + k
      indices.push(n - 4, n - 3, n, n, n - 3, n + 1)
    }
  geometry.setIndex(indices)
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  mesh.material.forceSinglePass = true
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)
  const ages = new Float32Array(count)
  const last = new T.Vector3()
  let samples = 0
  function clear() {
    samples = 0
    mesh.visible = false
  }
  function step(p: T.Vector3, yaw: number, dt: number) {
    if (!roll.active && !samples) return
    if (last.distanceToSquared(p) > 144) clear()
    last.copy(p)
    for (let i = 0; i < samples; i++) ages[i] += dt
    while (samples && ages[samples - 1] > lifetime) samples--
    if (roll.active && (!samples || ages[0] >= 0.014)) {
      ages.copyWithin(1, 0, count - 1)
      ages[0] = 0
      position.array.copyWithin(12, 0, 12 * (count - 1))
      samples = Math.min(count, samples + 1)
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw)
      for (let j = 0; j < 4; j++) {
        const arm = (j < 2 ? -1 : 1) * (j % 2 ? 4.28 : 4.12)
        const x = arm * Math.cos(roll.angle)
        position.setXYZ(
          j,
          p.x + x * cos + 1.36 * sin,
          p.y + 0.74 + arm * Math.sin(roll.angle),
          p.z - x * sin + 1.36 * cos,
        )
      }
      position.needsUpdate = true
    }
    mesh.visible = samples > 1
    if (!mesh.visible) return
    for (let i = 0; i < samples; i++) {
      const fade = (1 - ages[i] / lifetime) ** 2
      for (let k = 0; k < 4; k++) color.setXYZW(i * 4 + k, 0.17, 0.93, 1, fade * (k % 2 ? 0.92 : 0.05))
    }
    color.needsUpdate = true
    geometry.setDrawRange(0, (samples - 1) * 12)
  }
  return { clear, step }
}
