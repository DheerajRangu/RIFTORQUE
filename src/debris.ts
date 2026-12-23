import { mobile } from './mobile'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { fracturedBlock } from './collapse'
import { masonry } from './finishes'

// Only nearby heavy fragments participate in the car's fixed-step physics world.
// Thin trim pieces and glass use the much cheaper visual particle systems.
export function looseDebris(scene: T.Scene) {
  const limit = mobile ? 28 : 72
  const stones = new T.InstancedMesh(fracturedBlock(), masonry('#ffffff'), limit)
  const bars = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: '#686265', metalness: 0.6, roughness: 0.54 }),
    limit,
  )
  for (const m of [stones, bars]) {
    m.frustumCulled = false
    m.count = 0
    scene.add(m)
  }
  const obj = new T.Object3D(),
    tint = new T.Color()
  const pieces: {
    body: R.RigidBody
    scale: T.Vector3
    age: number
    bar: boolean
    tint: number
    slab: boolean
    lastY: number
    hit: boolean
  }[] = []
  let owner: R.World | undefined
  function launch(world: R.World, p: T.Vector3, nx: number, nz: number, count: number) {
    owner = world
    for (let i = 0; i < count; i++) {
      const slab = i === 0 && p.y > 5 && count === 2
      if (pieces.length >= limit) {
        // Reserve room for falling structure even after a large blast.
        const old = pieces.findIndex((b) => !b.slab && (slab || b.age > 1.75 || b.body.isSleeping()))
        if (old < 0) break
        world.removeRigidBody(pieces[old].body)
        pieces.splice(old, 1)
      }
      const bar = i === 1
      const size = 0.18 + Math.random() ** 2 * 0.91
      const scale = slab
        ? new T.Vector3(2.6 + Math.random() * 1.8, 0.55, 1.8 + Math.random() * 1.5)
        : bar
          ? new T.Vector3(0.12, 0.11, 1.2 + Math.random() * 1.4)
          : new T.Vector3(size * 1.3, size * 0.64, size)
      const x = p.x + Math.random() * 4 - 2,
        y = p.y + Math.random() * 3 + 0.64,
        z = p.z + Math.random() * 4 - 2
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, y, z)
          .setCcdEnabled(slab)
          .setLinvel(nx * 4 + Math.random() * 8 - 4, Math.random() * 5, nz * 4 + Math.random() * 8 - 4)
          .setAngvel({ x: Math.random() * 10 - 5, y: Math.random() * 8 - 4, z: Math.random() * 12 - 6 })
          .setAngularDamping(0.36)
          .setLinearDamping(0.19),
      )
      if (slab) {
        body.setLinvel({ x: nx * 5, y: -3 - Math.random() * 4, z: nz * 5 }, true)
        body.setAngvel({ x: nz * 2.3, y: Math.random() - 0.5, z: -nx * 2.3 }, true)
      }
      world.createCollider(
        R.ColliderDesc.cuboid(scale.x / 2, scale.y / 2, scale.z / 2)
          .setMass(slab ? 1.8 : bar ? 0.08 : 0.06 + size ** 3 * 0.33)
          .setFriction(0.85)
          .setRestitution(slab ? 0.08 : 0.23),
        body,
      )
      pieces.push({
        body,
        scale,
        bar,
        slab,
        hit: false,
        lastY: 0,
        age: 0,
        tint: [0xa8a09a, 0x767879, 0x595b5f, 0x9e8e7b][i % 4],
      })
    }
  }
  function update(dt: number, p: T.Vector3, land: (p: T.Vector3, speed: number) => void) {
    stones.count = bars.count = 0
    for (let i = pieces.length - 1; i >= 0; i--) {
      const b = pieces[i]
      b.age += dt
      const pos = b.body.translation()
      if (b.age > 10 || Math.abs(p.x - pos.x) > 110 || Math.abs(p.z - pos.z) > 110) {
        owner!.removeRigidBody(b.body)
        pieces.splice(i, 1)
        continue
      }
      obj.position.set(pos.x, pos.y + 0.08, pos.z)
      if (b.slab && !b.hit) {
        const vy = b.body.linvel().y
        if (b.lastY < -7 && vy - b.lastY > 5 && pos.y < 4.2) {
          b.hit = true
          land(obj.position.clone(), -b.lastY)
        }
        b.lastY = vy
      }
      const q = b.body.rotation()
      obj.quaternion.set(q.x, q.y, q.z, q.w)
      obj.scale.copy(b.scale)
      obj.updateMatrix()
      const m = b.bar ? bars : stones
      if (!b.bar) stones.setColorAt(stones.count, tint.setHex(b.tint))
      m.setMatrixAt(m.count++, obj.matrix)
    }
    for (const m of [stones, bars])
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
  }
  return {
    launch,
    update,
    clear() {
      for (const b of pieces) owner!.removeRigidBody(b.body)
      pieces.length = stones.count = bars.count = 0
    },
  }
}
