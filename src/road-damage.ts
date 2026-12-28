import * as T from 'three'

// Symmetric front damage increases rolling resistance without steering the car.
export function alignment(wheels: readonly T.Group[]) {
  let drag = 0,
    pull = 0
  for (const w of wheels) {
    const wear = Math.min(1, Math.abs(w.rotation.z) / 0.27 + .62 * (w.userData.flat || 0))
    drag += wear
    pull += Math.sign(w.position.x) * wear * (w.position.z < 0 ? 1 : 0.24)
  }
  return {
    pull: -0.096 * pull,
    grip: 1 - Math.min(0.29, drag * 0.117),
    drag: Math.min(0.32, drag * 0.12),
  }
}

export function coolant(scene: T.Scene, root: T.Group) {
  const pool = new T.InstancedMesh(
    new T.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      color: 0x16473d,
      roughness: 0.075,
      metalness: 0.28,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
    48,
  )
  pool.name = 'Radiator leak'
  pool.count = 0
  pool.frustumCulled = false
  scene.add(pool)
  const drops = Array.from({ length: 48 }, () => ({ p: new T.Vector3(), age: 12, size: 0 }))
  const pose = new T.Object3D()
  let left = 0,
    delay = 0,
    next = 0,
    side = 0
  return {
    hit(x: number, force: number) {
      left = Math.max(left, Math.min(10, (force - 17) * 0.4))
      side = Math.sign(x || 1)
    },
    reset() {
      left = delay = next = pool.count = 0
      for (const d of drops) d.age = 12
    },
    step(dt: number, speed: number, ground: boolean) {
      if (!left && !pool.count) return
      if (left > 0 && ground && (delay -= dt) <= 0) {
        const drop = drops[next++ % drops.length]
        drop.age = 0
        drop.size = 0.22 + 0.052 * (next % 4) + 0.39 / (1 + Math.abs(speed))
        drop.p.set(
          side * (0.51 + 0.11 * Math.sin(next * 2)),
          0.035,
          -1.98 + 0.13 * Math.cos(next * 7),
        )
        drop.p.applyQuaternion(root.quaternion).add(root.position)
        delay = Math.abs(speed) > 1 ? 0.085 : 0.42
      }
      left = Math.max(0, left - dt)
      pool.count = 0
      for (const d of drops) {
        d.age += dt
        if (d.age >= 12) continue
        const size =
          d.size *
          (0.2 + 0.8 * T.MathUtils.smoothstep(d.age, 0, 1.5)) *
          (1 - T.MathUtils.smoothstep(d.age, 8, 12))
        pose.position.copy(d.p)
        pose.scale.set(size, 1, size * 0.72)
        pose.rotation.y = d.p.x * 2 + d.p.z
        pose.updateMatrix()
        pool.setMatrixAt(pool.count++, pose.matrix)
      }
      pool.instanceMatrix.needsUpdate = true
    },
  }
}

// Shrink the tyre carcass and widen the sidewall without scaling the rim.
export function tyrePressure(w: T.Group, dt: number) {
  const flat = w.userData.flat || 0
  const previous = w.userData.radius ?? 1
  const radius = flat ? T.MathUtils.damp(previous, 1 - .155 * flat, 3.6, dt) : 1
  w.userData.radius = radius
  w.position.y += .373 * (radius - previous)
  for (const part of w.children) {
    if (part.userData.rubber) part.scale.set(1 + (1-radius)*.29, radius, radius)
  }
}
