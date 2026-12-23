import * as T from 'three'
import { climate } from './climate'
import { glow } from './car'

type Car = { root: T.Group }
// Projected pools and lens scatter share a transparent instance buffer for the whole fleet.
export function beams(scene: T.Scene) {
  const lights = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
    512,
  )
  lights.frustumCulled = false
  scene.add(lights)
  const matrix = new T.Matrix4(),
    local = new T.Object3D(),
    color = new T.Color(),
    origin = new T.Object3D()
  function emit(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
    ground = false,
  ) {
    local.rotation.x = ground ? -Math.PI / 2 : 0
    local.position.set(x, y, z)
    local.scale.set(w, h, 1)
    local.updateMatrix()
    lights.setMatrixAt(lights.count, matrix.multiplyMatrices(origin.matrix, local.matrix))
    lights.setColorAt(lights.count++, color.setRGB(r, g, b))
  }
  return (cars: Car[], p: T.Vector3, time: number) => {
    const afternoon = climate.conditions.value.x
    const wet = climate.wetness.value,
      amount = climate.precipitation.value
    lights.count = 0
    for (const { root } of cars) {
      if (!root.visible || root.position.distanceToSquared(p) > 160 ** 2) continue
      origin.position.copy(root.position)
      origin.quaternion.copy(root.quaternion)
      origin.scale.z = (root.userData.length ?? 2.4) / 2.4
      origin.updateMatrix()
      const braking = root.userData.braking ? 2.2 : 1
      const intensity = 1.05 - 0.72 * afternoon + 0.24 * amount
      for (const s of [-1, 1]) {
        emit(s * 0.69, 0.54, -2.36, 3.48, 1.54, 0.82 * intensity, 0.88 * intensity, intensity)
        emit(s * 0.72, 0.702, 2.425, 2.76, 1.24, intensity * braking, 0.022, 0.013)
        emit(s * 0.74, 0.031, 2.53, 1.37, 3.9, 0.53 * wet * braking, 0.003, 0.002, true)
        if (amount > 0.1 && root.position.distanceToSquared(p) < 65 ** 2) {
          const pulse = 0.74 + 0.21 * Math.sin(time * 17 + root.position.x * 3 + s)
          emit(s * 1.04, 0.32, 2.74, 1.47, pulse * 1.47, 0.069 * amount, 0.086 * amount, 0.104 * amount)
        }
      }
      emit(0, 0.037, -5.72, 6.42, 12, 0.18 * intensity, 0.21 * intensity, 0.25 * intensity, true)
    }
    lights.instanceMatrix.needsUpdate = true
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true
  }
}
