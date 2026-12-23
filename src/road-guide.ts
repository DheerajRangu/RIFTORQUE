import * as T from 'three'
import { gps, distance, type Point } from './city-gps'
import { onRidge, ridge } from './metro-map'

// A single draw call for the nearest stretch of the selected road.
export function roadGuide(parent: T.Scene) {
  const arrows = new T.InstancedMesh(
    new T.BoxGeometry(0.28, 0.045, 1.72),
    new T.MeshBasicMaterial({ color: 0x5dffdd, transparent: true, opacity: 0.8, depthWrite: false }),
    24,
  )
  arrows.frustumCulled = false
  parent.add(arrows)
  const matrix = new T.Matrix4()
  let previous: Point[] | undefined
  return (car: Point) => {
    arrows.visible = !!gps.goal && !gps.air
    if (!arrows.visible || previous === gps.route) return
    previous = gps.route
    let a = car,
      offset = 9
    arrows.count = 0
    for (const b of gps.route) {
      const length = distance(a, b)
      if (length < 0.01) continue
      const dx = (b.x - a.x) / length,
        dz = (b.z - a.z) / length
      for (; offset <= length; offset += 11) {
        const x = a.x + offset * dx,
          z = a.z + offset * dz
        const hill = onRidge(x, z)
        const angle = hill ? Math.atan((ridge(z + dz).y - ridge(z - dz).y) * 0.5) : 0
        for (const side of [-1, 1]) {
          matrix.makeRotationFromEuler(new T.Euler(-angle, Math.atan2(dx, dz) - side * 0.61, 0, 'YXZ'))
          matrix.setPosition(x + 0.44 * dz * side, hill ? ridge(z).y + 0.19 : 0.13, z - 0.44 * dx * side)
          arrows.setMatrixAt(arrows.count++, matrix)
        }
        if (arrows.count === 24) break
      }
      if (arrows.count === 24) break
      offset -= length
      a = b
    }
    arrows.instanceMatrix.needsUpdate = true
  }
}
