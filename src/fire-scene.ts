import * as T from 'three'
import { fireBatch } from './wreck-fire'

type Fire = { key: string | T.Group; at: T.Vector3; age: number; strength: number; burst: boolean }
export function fireScene(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'City fire'
  root.visible = false
  scene.add(root)
  const { time, plume, pool, pose } = fireBatch(root, 6)
  const jet = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 5, 4),
    new T.MeshBasicMaterial({
      color: 0xcef5ff,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    }),
    96,
  )
  const metal = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: 0x544941, metalness: 0.52, roughness: 0.6 }),
    96,
  )
  jet.frustumCulled = metal.frustumCulled = false
  root.add(jet, metal)
  const nozzle = new T.Vector3()
  const direction = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const list: Fire[] = []
  const spent = new Set<string | T.Group>()
  let clock = 0
  function clear() {
    list.length = 0
    spent.clear()
    root.visible = false
    clock = 0
    jet.count = metal.count = plume.count = pool.count = 0
  }
  function ignite(key: Fire['key'], point: T.Vector3) {
    if (
      spent.has(key) ||
      list.length >= 6 ||
      (typeof key === "string" && Math.max(Math.abs(point.x), Math.abs(point.z)) > 110) ||
      point.y > 4
    )
      return
    spent.add(key)
    list.push({ key, at: point.clone(), age: 0, strength: 1, burst: false })
  }
  function tick(
    dt: number,
    active: (p: T.Vector3) => boolean,
    blast: (p: T.Vector3, vehicle: boolean) => void,
  ) {
    if (!list.length) {
      root.visible = false
      return
    }
    root.visible = true
    clock += dt
    time.value = clock
    jet.count = metal.count = plume.count = pool.count = 0
    let target: Fire | undefined
    let range = 30 ** 2
    const ready = active(nozzle)
    for (const f of list) {
      if (typeof f.key !== 'string') {
        f.at.copy(f.key.position)
        f.at.y += 1.04
      }
      const d = f.at.distanceToSquared(nozzle)
      if (ready && d < range && f.strength > 0) {
        target = f
        range = d
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const f = list[i],
        p = f.at
      f.age += dt
      const car = typeof f.key !== 'string'
      if (f === target) {
        f.strength = Math.max(0, f.strength - dt * 0.86)
        for (let k = 0; k < 96; k++) {
          const u = (k / (k < 64 ? 64 : 32) + clock * 1.9) % 1
          pose.position.lerpVectors(nozzle, p, u)
          const mist = k >= 64
          const spread = mist ? 0.29 * u : 0.014 * u
          pose.position.y += u * (1 - u) * 3.6 + Math.sin(77 * k) * spread
          pose.position.x += Math.cos(k * 19) * spread
          pose.position.z += Math.sin(k * 9) * spread
          direction.subVectors(p, nozzle)
          direction.y += 3.6 * (1 - 2 * u)
          const length = direction.length()
          pose.quaternion.setFromUnitVectors(up, direction.normalize())
          const width = mist ? 0.034 : 0.045 + 0.049 * u
          pose.scale.set(width, length * (mist ? 0.009 : 0.034), width)
          pose.updateMatrix()
          jet.setMatrixAt(jet.count++, pose.matrix)
        }
      }
      if (f.age > 17) f.strength = Math.max(0, f.strength - dt * 0.4)
      if (!f.strength) {
        list.splice(i, 1)
        continue
      }
      const elapsed = f.age - (car ? 3 : 1.55)
      if (elapsed >= 0 && !f.burst) {
        f.burst = true
        blast(p, car)
      }
      const flare = elapsed >= 0 ? Math.exp(-elapsed * 3.4) : 0
      const size = f.strength * Math.min(1, f.age * 1.6) * (1 + flare * 1.8)
      pose.rotation.set(0, 0, 0)
      pose.position.copy(p)
      pose.scale.set(4 * size, 7 * size, 1)
      pose.updateMatrix()
      plume.setMatrixAt(plume.count++, pose.matrix)
      pose.position.y = 0.064
      pose.scale.set(7 * size, 1, 9 * size)
      pose.updateMatrix()
      pool.setMatrixAt(pool.count++, pose.matrix)
      if (elapsed >= 0 && elapsed < 2.6)
        for (let k = 0; k < 16; k++) {
          const t = elapsed,
            a = k * 2.4,
            v = (car ? 3 : 1) + (k % 5)
          pose.position.copy(p)
          pose.position.x += Math.sin(a) * v * t
          pose.position.z += Math.cos(a) * v * t
          pose.position.y = Math.max(0.08, p.y + (3 + (k % 6)) * t - 4.905 * t * t)
          const spin = pose.position.y > 0.08 ? t * 7 : 0
          pose.rotation.set(spin, a, spin * 0.7)
          pose.scale
            .set(0.14 + 0.06 * (k % 5), 0.062, 0.35 + 0.14 * (k % 4))
            .multiplyScalar(Math.min(1, 2.6 - t))
          pose.updateMatrix()
          metal.setMatrixAt(metal.count++, pose.matrix)
        }
    }
    for (const m of [plume, pool, jet, metal]) m.instanceMatrix.needsUpdate = true
  }
  return {
    clear,
    ignite,
    tick,
    forget(key: T.Group) {
      spent.delete(key)
      const i = list.findIndex((f) => f.key === key)
      if (i >= 0) list.splice(i, 1)
    },
  }
}
