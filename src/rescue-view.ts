import * as T from 'three'
import { scene } from './scene'
import { waveFront, phase, pickup } from './rescue-rules'
import { elevation } from './grades'

export function rescueView() {
  const root = new T.Group()
  scene.add(root)
  const water = new T.PlaneGeometry(1, 1, 96, 18)
  const colors = []
  for (let i = 0; i < water.attributes.position.count; i++) {
    const h = Math.floor(i / 97) / 18
    colors.push(...new T.Color(h > 0.82 ? 0xe3ffff : h > 0.65 ? 0x5fbec5 : 0x116586).toArray())
  }
  water.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const wave = new T.Mesh(water, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
  wave.frustumCulled = false
  const funnel = new T.Mesh(
    new T.CylinderGeometry(33, 2, 88, 32, 32, true),
    new T.MeshStandardMaterial({ color: 0x626071, side: T.DoubleSide, flatShading: true }),
  )
  const base = funnel.geometry.attributes.position.clone()
  const chunks = new T.InstancedMesh(
    new T.DodecahedronGeometry(),
    new T.MeshStandardMaterial({ flatShading: true }),
    144,
  )
  chunks.frustumCulled = false
  const marker = (color: number, r: number) =>
    new T.Mesh(new T.TorusGeometry(r, 0.14, 6, 48), new T.MeshBasicMaterial({ color }))
  const aid = marker(0x60ffad, 10),
    warning = marker(0xff5622, 4.5)
  aid.rotation.x = warning.rotation.x = Math.PI / 2
  const lava = new T.Mesh(
    new T.IcosahedronGeometry(1.55, 1),
    new T.MeshStandardMaterial({ color: 0xffc750, emissive: 0xff4100, flatShading: true }),
  )
  root.add(wave, funnel, chunks, aid, warning, lava)
  const o = new T.Object3D(),
    color = new T.Color()
  function update(
    id: number,
    map: number,
    time: number,
    index: number,
    goal: T.Vector3,
    center: T.Vector3,
  ) {
    root.visible = true
    aid.visible = pickup(index)
    aid.position.set(goal.x, elevation(map, goal.x) + 0.18, goal.z)
    wave.visible = id === 0
    funnel.visible = id === 1
    warning.visible = id >= 2
    lava.visible = id === 3
    const t = phase(time, index)
    if (!id) {
      const pos = water.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = ((i % 97) - 48) * 2,
          h = Math.floor(i / 97) / 18
        const noise = Math.sin(x * 0.5 + time * 4 + h * 5) + Math.sin(x * 1.7 - time * 3 + h * 9) * 0.52
        pos.setXYZ(
          i,
          x,
          h * (30 + noise * 3) - 1,
          waveFront(time, x) + Math.sin(h * Math.PI) * 8 + noise * h,
        )
      }
      pos.needsUpdate = true
    }
    if (id === 1) {
      funnel.position.copy(center).y += 43
      const a = funnel.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const h = (base.getY(i) + 44) / 88,
          b = time * 6 + h * 21,
          r = 0.5 + 0.52 * h + 0.07 * Math.sin(b + base.getX(i) * 0.2)
        a.setXYZ(
          i,
          base.getX(i) * r + Math.sin(b * 0.25) * 7 * h,
          base.getY(i),
          base.getZ(i) * r + Math.cos(b * 0.25) * 6 * h,
        )
      }
      a.needsUpdate = true
    }
    warning.position.copy(center).y += 0.22
    warning.scale.setScalar((id === 2 ? 0.72 : 1) * (0.93 + 0.07 * Math.cos(t * 10)))
    warning.material.color.setHex(t < (id === 2 ? 1.6 : 2) ? 0xffbb33 : 0xff3500)
    lava.position.copy(center).y += Math.max(0, 2 - t) * 24
    lava.position.x += Math.max(0, 2 - t) * 7
    lava.visible = id === 3 && t < 3.4
    chunks.count = id === 2 ? 30 : 144
    for (let i = 0; i < chunks.count; i++) {
      const f = i / chunks.count,
        b = i * 2.4 + time * 3
      let size = 0.25 + f * 0.65
      o.position.copy(center)
      if (!id) {
        const x = f * 154 - 77
        o.position.set(
          x,
          29 + Math.sin(x * 0.5 + time * 4 + 5) * 3 + Math.sin(b) * 2,
          waveFront(time, x) + Math.cos(b) * 2,
        )
        size = 1.7 + Math.sin(b)
        color.setHex(0xeaffff)
      } else if (id === 1) {
        const h = (f + time * 0.18) % 1,
          r = 4 + h * h * 28
        o.position.x += Math.cos(b) * r
        o.position.z += Math.sin(b) * r
        o.position.y += h * 52
        color.setHex(i % 3 ? 0x736562 : 0xbba692)
      } else if (id === 2) {
        o.position.x += Math.sin(i * 4) * 2.3
        o.position.z += Math.cos(i * 7) * 2.3
        o.position.y += size * 1.4 * Math.max(0, Math.min(1, (t - 1.6) * 5, (3.6 - t) * 4)) - 0.2
        size *= t < 1.6 || t > 3.6 ? 0.13 : 1.25
        color.setHex(i % 2 ? 0x867d85 : 0x544c57)
      } else {
        const h = Math.max(0, t - 2),
          r = h * (1 + f * 3)
        o.position.x += r * Math.sin(i)
        o.position.z += r * Math.cos(i)
        o.position.y += Math.max(0, h * (4 + f * 14) - 10 * h * h)
        size *= t < 2 ? 0 : Math.max(0, 1 - h / 2)
        color.setHex(i % 3 ? 0xff6300 : 0x40322c)
      }
      o.scale.setScalar(size)
      o.rotation.set(b, i, b * 0.7)
      o.updateMatrix()
      chunks.setMatrixAt(i, o.matrix)
      chunks.setColorAt(i, color)
    }
    chunks.instanceMatrix.needsUpdate = true
    chunks.instanceColor!.needsUpdate = true
  }
  return { root, update }
}
