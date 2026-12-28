import {death} from './death-rules'
import * as T from 'three'
import { batch } from './vehicle'
import { glow } from './car'
import { extraction, paradise, targets } from './paradise-rules'

// One shared tanker and a small reusable bank of flame and smoke sprites.
export function tankers(scene: T.Scene) {
  const group = new T.Group()
  const model = new T.Group()
  const orange = new T.MeshStandardMaterial({ color: 0xda441b, roughness: 0.45 })
  const metal = new T.MeshStandardMaterial({ color: 0xa6b0b5, metalness: 0.52, roughness: 0.45 })
  const dark = new T.MeshStandardMaterial({ color: 0x151927 })
  const amber = new T.MeshBasicMaterial({ color: 0xffb22c })
  const red = new T.MeshBasicMaterial({ color: 0xff3326 })
  const cube = new T.BoxGeometry()
  function box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(cube, m)
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    model.add(mesh)
    return mesh
  }
  function barrel(m: T.Material, x: number, y: number, z: number, r: number, len: number, wheel = false) {
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 16), m)
    if (wheel) mesh.rotation.z = Math.PI / 2
    else mesh.rotation.x = Math.PI / 2
    mesh.position.set(x, y, z)
    model.add(mesh)
  }
  box(dark, 0, 0.8, 0, 2.52, 0.5, 10)
  box(orange, 0, 1.75, -3.77, 2.64, 2.4, 2.6)
  box(dark, 0, 2.27, -3.82, 2.67, 0.94, 2.6)
  box(amber, 0, 3, -3.74, 1.1, 0.16, 0.36)
  barrel(metal, 0, 2.24, 1.19, 1.22, 7.26)
  for (const z of [-2, -0.4, 2.5, 4.42]) barrel(orange, 0, 2.24, z, 1.236, 0.28)
  barrel(orange, 0, 2.24, 4.84, 0.99, 0.09)
  box(dark, 0, 2.24, 4.91, 1.15, 1.15, 0.1).rotation.z = Math.PI / 4
  box(amber, 0, 2.4, 5, 0.18, 0.62, 0.08)
  box(amber, 0, 1.91, 5, 0.19, 0.19, 0.08)
  for (const side of [-1, 1]) {
    for (const z of [-3.7, 0.4, 3, 4.26]) {
      barrel(dark, side * 1.13, 0.62, z, 0.61, 0.37, true)
      barrel(metal, side * 1.33, 0.62, z, 0.31, 0.05, true)
    }
    box(red, side * 0.88, 0.87, 5.05, 0.59, 0.2, 0.14)
    box(amber, side * 1.24, 2.24, 1.2, 0.07, 0.16, 6.5)
    box(amber, side * 0.7, 4.94, 0, 1.8, 0.32, 0.32).rotation.z = side * 0.55
  }
  batch(model)
  const trucks = targets.map((t) => {
    const m = model.clone()
    m.position.copy(t.position)
    m.rotation.y = t.angle
    group.add(m)
    return m
  })
  const clouds = Array.from({ length: 6 }, () =>
    Array.from({ length: 10 }, (_, i) => {
      const s = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          depthWrite: false,
          blending: i < 6 ? T.AdditiveBlending : T.NormalBlending,
        }),
      )
      group.add(s)
      return s
    }),
  )
  const gate = new T.Group()
  gate.position.copy(extraction)
  group.add(gate)
  const marker = new T.MeshBasicMaterial({
    color: 0x56ffce,
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const beacon = new T.Mesh(new T.CylinderGeometry(1.1, 3, 96, 12, 1, true), marker)
  beacon.position.y = 48
  gate.add(beacon)
  const ring = new T.Mesh(new T.TorusGeometry(10, 0.26, 6, 48), marker)
  ring.rotation.x = Math.PI / 2
  ring.position.y = 1
  gate.add(ring)
  const waves = targets.map((t) => {
    const wave = new T.Mesh(ring.geometry, marker.clone())
    wave.position.set(t.position.x, 0.4, t.position.z)
    wave.rotation.x = Math.PI / 2
    group.add(wave)
    return wave
  })
  scene.add(group)
  return () => {
    group.visible =
      death.active || paradise.active &&
      !paradise.skyjack &&
      !paradise.titan &&
      !paradise.tsunami &&
      !paradise.volcano &&
      !paradise.blackout &&
      !paradise.train &&
      !paradise.outbreak
    if (!group.visible) return
    gate.visible = paradise.cascade
    let n = 0
    for (const [i, t] of targets.entries()) {
      const truck = trucks[i]
      const wave = waves[i]
      wave.visible = t.age >= 0 && t.age < 0.65
      if (wave.visible) {
        wave.scale.setScalar(0.08 + 4 * t.age)
        wave.material.color.set(0xffc877)
        wave.material.opacity = 0.36 * (1 - t.age / 0.65)
      }
      truck.visible = t.age < 0 && (!death.active || t.zone>=0)
      if (t.age < 0 || t.age > 3.8 || n === clouds.length) continue
      clouds[n++].forEach((s, k) => {
        const fire = k < 6,
          a = t.age,
          angle = k * 2.4 + i
        const f = fire ? Math.min(1, a / 1.18) : a / 3.8
        s.visible = f < 1
        if (!s.visible) return
        const reach = (fire ? 6 : 4) * f
        s.position.set(
          t.position.x + reach * Math.sin(angle) + a * 1.4,
          1.6 + a * (fire ? 3 + k : 1.1 + k * 0.4),
          t.position.z + reach * Math.cos(angle),
        )
        s.material.color.set(fire ? (f < 0.16 && k < 2 ? 0xffce64 : 0xff470c) : 0x292531)
        s.material.opacity = (1 - f) * (fire ? 0.68 : 0.92)
        s.scale.setScalar((fire ? 12 : 9) + f * 18)
      })
    }
    for (; n < clouds.length; n++) for (const s of clouds[n]) s.visible = false
  }
}
