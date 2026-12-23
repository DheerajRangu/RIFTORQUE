import * as T from 'three'
import { islandHeight, nearest, span } from './geography'
import { climate } from './climate'
import { glow } from './car'

export const seaLevel = -16
export const oceanTime = { value: 0 }
export const splash = { value: new T.Vector4(0, 0, 100, 0) }
export const wreck = {
  active: false,
  air: false,
  elapsed: 0,
  wet: -1,
  velocity: new T.Vector3(),
  tow: 247,
  impact: 0,
  angle: 0,
}
export const brokenRail = new Map<number, number>()
export const railId = (i: number, side: number) => side * (Math.floor(i / 2) + 1)
export function deepWater(x: number, z: number) {
  // Leave clearance for the air brake and the camera at the moorings,
  // freight piers and outer breakwaters.
  if (x < 806 && (Math.abs(z - 44) < 48 || Math.abs(z - 135) < 48 || Math.abs(z + 860) < 48))
    return false
  if (x > 828 && x < 932 && z > 294 && z < 605) return false
  if (Math.abs(z) > 660 && x < 805) return false
  return (
    x > 733 && Math.abs(z) < 1955 && x < 1955 && islandHeight(x, z) < -18.5 && nearest(x, z).dist > 29
  )
}
export function wave(x: number, z: number) {
  const t = oceanTime.value
  return (
    seaLevel +
    (0.45 * Math.sin(x * 0.092 + z * 0.047 - t * 1.16) +
      0.19 * Math.sin(x * 0.144 - z * 0.105 - t * 1.52)) *
      (0.72 + climate.conditions.value.z)
  )
}
export function startFall(pos: T.Vector3, yaw: number, vx: number, vz: number, air: boolean) {
  const w = wreck
  w.active = true
  w.air = air
  w.elapsed = 0
  w.wet = -1
  w.impact = 0
  w.tow = T.MathUtils.clamp(nearest(pos.x, pos.z).s, 55, span - 55)
  w.velocity.set(vx, air ? -6 : 1.24, vz)
  // Air brakes deploy on a deliberate dive to keep the descent over open water.
  if (air) {
    const factor = Math.min(1, 13 / (Math.hypot(vx, vz) || 1))
    w.velocity.x *= factor
    w.velocity.z *= factor
  }
  w.angle = yaw + 1.48
  if (!air) {
    const road = nearest(pos.x, pos.z)
    // Shoot from the water side of the rail, clear of the bridge deck.
    w.angle = road.angle + Math.sign(road.offset) * 1.11
  }
}
export function stopFall() {
  wreck.active = false
  wreck.wet = -1
  wreck.impact = 0
  splash.value.set(0, 0, 100, 0)
}
export function fall(dt: number, car: T.Group) {
  const w = wreck,
    v = w.velocity,
    p = car.position
  w.elapsed += dt
  const water = wave(p.x, p.z)
  if (w.wet < 0) {
    v.y = Math.max(-48, v.y - 9.81 * dt)
    if (w.air) {
      v.x *= Math.exp(-dt * 1.13)
      v.z *= Math.exp(-dt * 1.13)
    }
    p.addScaledVector(v, dt)
    car.rotation.x = T.MathUtils.damp(car.rotation.x, -0.47, 1.3, dt)
    car.rotation.z = T.MathUtils.damp(car.rotation.z, 0.36, 1.1, dt)
    if (p.y > water + 0.38) return
    w.wet = 0
    w.impact = Math.abs(v.y)
    splash.value.set(p.x, p.z, 0, Math.min(1.45, v.length() / 24))
    v.multiplyScalar(0.28)
    v.y = Math.max(-6.4, v.y)
  }
  w.wet += dt
  splash.value.z = w.wet
  const flood = T.MathUtils.smoothstep(w.wet, 0.78, 4.7)
  // Damped buoyancy on entry gives way to nose-first flooding.
  v.y += dt * ((water - 0.26 - flood * 4.55 - p.y) * 17 - v.y * 4.9)
  v.x *= Math.exp(-1.94 * dt)
  v.z *= Math.exp(-1.94 * dt)
  p.addScaledVector(v, dt)
  car.rotation.x = T.MathUtils.damp(
    car.rotation.x,
    -0.09 - 0.81 * flood + 0.12 * Math.sin(w.wet * 6),
    4,
    dt,
  )
  car.rotation.z = T.MathUtils.damp(car.rotation.z, 0.15 * Math.cos(w.wet * 3.4) + 0.4 * flood, 3, dt)
}
export function splashFX(scene: T.Scene) {
  const drops = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      color: '#b5cedc',
      opacity: 0.48,
      side: T.DoubleSide,
    }),
    460,
  )
  drops.frustumCulled = false
  drops.count = 0
  scene.add(drops)
  const obj = new T.Object3D()
  const particles = Array.from({ length: 460 }, (_, i) => {
    const a = i * 2.39996,
      speed = 1.3 + Math.random() * 6.5
    return {
      x: Math.sin(a) * speed,
      z: Math.cos(a) * speed,
      h: 3.1 + Math.random() * 8.5,
      delay: Math.random() * 0.21,
    }
  })
  return (cam: T.Camera) => {
    const { x, z: t, y: z, w: strength } = splash.value
    drops.count = 0
    if (t > 3.8) return
    for (const [i, q] of particles.entries()) {
      const a = t - q.delay
      if (a < 0) continue
      const y = seaLevel + 0.23 + q.h * a * Math.sqrt(strength) - 4.905 * a * a
      if (y < seaLevel - 0.25) continue
      obj.position.set(x + q.x * (0.27 + a), y, z + q.z * (0.27 + a))
      obj.quaternion.copy(cam.quaternion)
      const size = (i % 4 ? 0.21 : 1.34) * Math.min(1, 1.48 / (a + 0.6))
      obj.scale.set(size, size * (i % 4 ? 1.56 : 1.32), 1)
      obj.updateMatrix()
      drops.setMatrixAt(drops.count++, obj.matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}
