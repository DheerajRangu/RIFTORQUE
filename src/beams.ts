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
    46 * 15, // Includes simultaneous hazards in rain.
  )
  lights.frustumCulled = false
  lights.layers.enable(5)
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
      const length = root.userData.length ?? 2.4
      const extent = length / 2.4
      origin.scale.z = extent
      origin.updateMatrix()
      const braking = root.userData.braking ? 2.2 : 1
      const streak = climate.reflections.value * wet * (.38 + .62 * climate.waterLevel.value)
      const separation = root.userData.length ? .96 : .74
      const intensity = 1.05 - 0.72 * afternoon + 0.24 * amount
      for (const s of [-1, 1]) {
        if (root.userData.hazards && time % .84 < .41)
          emit(s * separation, .77, 2.46, 2.7, 1.32, 2.9, .86, .03)
        emit(s * separation, 0.54, -2.36, 3.48, 1.54, 0.82 * intensity, 0.88 * intensity, intensity)
        emit(s * separation, 0.702, 2.425, 2.76, 1.24, intensity * braking, 0.022, 0.013)
        if (streak > .015) {
          // Keep the projected distance in metres even for buses and trucks.
          const red = streak * braking * intensity * (1 + .62 * amount)
          emit(s*separation,.031,2.4+.62/extent,1.36,4.2/extent,.59*red,.017*red,.005*red,true)
          emit(s*separation,.033,2.4+1.84/extent,.54,6.9/extent,.34*red,.008*red,.003*red,true)
          emit(s*separation,.028,-2.4-2.1/extent,.84,7.2/extent,.19*streak,.23*streak,.28*streak,true)
        }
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
