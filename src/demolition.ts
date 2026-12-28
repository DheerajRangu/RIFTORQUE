import { recordTower } from './tower-reflection'
import { supports, buckling } from './supports'
import { mobile } from './mobile'
import { failures, structuralEffects, surface } from './collapse'
import R from '@dimforge/rapier3d-compat'
import { looseDebris } from './debris'
import * as T from 'three'
import { canvas, texture } from './car'
import { lotId, brokenSpans } from './blocks'

export type Site = {
  id: string
  x: number
  z: number
  h: number
  kind: 'tower' | 'prop' | 'span'
  radius: number
  depth?: number
  bodyDepth?: number
  mainHeight?: number
  width?: number
}
export const streets = new Map<string, Site>()
export const ruins = new Map<string, Site>()
export const falling = new Map<string, number>()
export const stress = new Map<string, number>()
export const destruction = { revision: 0, clock: 0, towers: 0, objects: 0 }
export const lot = (x: number, z: number, h: number): Site => ({
  id: lotId(x, z),
  x,
  z,
  h,
  kind: 'tower',
  radius: 21.115,
})
export function collapse(site: Site) {
  if (ruins.has(site.id)) return false
  buckling.delete(site.id)
  ruins.set(site.id, site)
  falling.set(site.id, destruction.clock)
  if (site.kind === 'span') brokenSpans.add(site.id)
  if (site.kind === 'tower') {
    destruction.towers++
    recordTower(site.x,site.z,0,0,0,0)
  }
  else destruction.objects++
  return true
}
export function rebuild() {
  failures.clear()
  surface.rumble = surface.shock = 0
  brokenSpans.clear()
  ruins.clear()
  falling.clear()
  stress.clear()
  supports.clear()
  buckling.clear()
  destruction.towers = destruction.objects = 0
  destruction.revision++
}
// Store the batch index, rather than the mesh itself, since the city grows batches on demand.
export function destructionMotion() {
  type Part = { mat: T.Material; index: number; hidden?: boolean; base?: T.Matrix4 }
  const parts = new Map<string, Part[]>()
  let current: Part[] | undefined
  const rot = new T.Euler()
  const transform = new T.Matrix4(),
    tmp = new T.Matrix4(),
    zero = new T.Matrix4().makeScale(0, 0, 0)
  function set(id = '') {
    if (!id) {
      current = undefined
      return
    }
    current = parts.get(id)
    if (!current) {
      current = []
      parts.set(id, current)
    }
  }
  return {
    set,
    clear() {
      parts.clear()
      streets.clear()
      set()
    },
    add(mat: T.Material, index: number) {
      current?.push({ mat, index })
    },
    animate(batches: Map<T.Material, { mesh: T.InstancedMesh }>, fresh = false) {
      for (const [id, site] of fresh ? ruins : activeSites()) {
        const group = parts.get(id)
        if (!group) continue
        const start = falling.get(id)
        const age = start === undefined ? Infinity : destruction.clock - start
        const failure = failures.get(id)
        const clock = failure ? destruction.clock - failure.start : age
        if (clock < 0) continue
        const prop = site.kind === 'prop'
        const dir = Math.sin(site.x + site.z) > 0 ? 1 : -1
        for (const part of group) {
          if (part.hidden) continue
          const mesh = batches.get(part.mat)!.mesh
          if (!part.base && age < 2.4) {
            part.base = new T.Matrix4()
            mesh.getMatrixAt(part.index, part.base)
          }
          const e = part.base?.elements
          let visible = false
          if (e && prop && age < 0.84) {
            const t = Math.min(1, age / 0.8)
            transform.makeRotationX(dir * t * t * 1.54).setPosition(site.x, 0.25, site.z)
            transform.multiply(tmp.makeTranslation(-site.x, -0.25, -site.z))
            visible = true
          } else if (
            e &&
            failure &&
            site.kind === 'tower' &&
            e[13] < 15.5 &&
            e[5] < 15 &&
            !part.mat.transparent
          ) {
            // Tear the original individual shop signs and cladding from their own anchors.
            const x = e[12],
              y = e[13],
              z = e[14]
            const dx = x - site.x,
              dz = z - site.z
            const dist = Math.hypot(x - failure.origin.x, z - failure.origin.z)
            const t = Math.max(0, clock - dist * 0.012)
            const r = Math.sin(x * 16 + z * 9 + y * 6)
            const drop = 4.905 * t * t
            const wide = Math.hypot(e[0], e[2]) > 20 || Math.hypot(e[8], e[10]) > 20
            if (!wide && drop < y && clock < 2.15 && Math.abs(e[10]) + Math.abs(e[8]) < 9) {
              transform.makeRotationFromEuler(
                rot.set(t * (dz * 0.03 + r), r * t * 0.28, -t * (dx * 0.035 + r)),
              )
              transform.setPosition(x + t * dx * 0.069, y - drop, z + t * dz * 0.069)
              transform.multiply(tmp.makeTranslation(-x, -y, -z))
              visible = true
            }
          }
          part.hidden = !visible
          mesh.setMatrixAt(part.index, visible ? tmp.multiplyMatrices(transform, part.base!) : zero)
          mesh.instanceMatrix.needsUpdate = true
        }
      }
      for (const [id, start] of falling)
        if (destruction.clock - start >= (ruins.get(id)!.kind === 'prop' ? 0.84 : 2.4))
          falling.delete(id)
    },
  }
}
function* activeSites(): Generator<[string, Site]> {
  for (const id of falling.keys()) yield [id, ruins.get(id)!]
}

export function demolitionFX(scene: T.Scene) {
  const structure = structuralEffects(scene)
  const fragments = looseDebris(scene)
  const dust = plumes(scene)
  const shower = spall(scene)
  const rings = [0, 1].map((i) => {
    const mesh = new T.Mesh(
      new T.RingGeometry(0.977, 1, 96),
      new T.MeshBasicMaterial({
        color: i ? '#fff3c2' : '#ff8032',
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.visible = false
    scene.add(mesh)
    return mesh
  })
  const impacts: { point: T.Vector3; speed: number }[] = []
  let pulseAge = 5,
    pulseRadius = 39
  let physics: R.World | undefined
  function pulse(p: T.Vector3, radius = 39, impact = false) {
    pulseRadius = radius
    if (impact) {
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6
        const nx = Math.sin(angle),
          nz = Math.cos(angle)
        const point = p.clone().add(new T.Vector3(nx * 3, 0.45, nz * 3))
        dust.spawn(point, nx, nz, Math.min(0.78, radius * 0.016))
        shower.emit(point, nx, nz, 1)
      }
    }
    pulseAge = 0
    for (const rim of rings) {
      rim.position.copy(p)
      rim.position.y += 0.56
    }
  }
  function impact(p: T.Vector3, site: Site, world: R.World) {
    physics = world
    const f = failures.get(site.id)!
    fragments.launch(world, p, f.nx, f.nz, 9)
    dust.spawn(p, f.nx, f.nz, 0.52)
  }
  function burst(p: T.Vector3, big = false) {
    dust.spawn(p, 0, 0, big ? 0.75 : 0.23)
    if (physics) fragments.launch(physics, p, 0, 0, big ? 7 : 2)
  }
  function stage(p: T.Vector3, x: number, z: number, size: number) {
    dust.spawn(p, x, z, size)
    shower.emit(p, x, z, size)
    if (physics) fragments.launch(physics, p, x, z, p.y > 5 ? 2 : 4)
  }
  function update(
    dt: number,
    p: T.Vector3,
    cam: T.Camera,
    strike: (point: T.Vector3, speed: number) => void,
  ) {
    destruction.clock += dt
    pulseAge += dt
    rings.forEach((m, i) => {
      const v = Math.min(1, pulseAge * (i ? 1.65 : 2.3))
      m.visible = v < 1
      m.scale.setScalar(1 + v * pulseRadius)
      m.material.opacity = 1 - v ** 3
    })
    structure(destruction.clock, ruins, p, stage)
    fragments.update(dt, p, (point, speed) => {
      const force = Math.min(1, speed / 22)
      dust.spawn(point, 0, 0, force * 0.83)
      surface.shock = Math.max(surface.shock, force * Math.max(0, 1 - point.distanceTo(p) / 65))
      // Defer secondary damage until the rigid body iteration is over.
      impacts.push({ point, speed })
    })
    for (const hit of impacts) strike(hit.point, hit.speed)
    impacts.length = 0
    dust.update(dt, cam)
    shower.update(dt)
  }
  return {
    time: () => destruction.clock,
    burst,
    impact,
    stage,
    pulse,
    update,
    bind(world: R.World) {
      physics = world
    },
    clear() {
      pulseAge = 5
      fragments.clear()
      dust.clear()
      shower.clear()
    },
  }
}

// A shared lit, turbulent density sprite. Instance opacity softens both ends of
// a plume's life and fades out clouds that would cover the chase camera.
function plumes(scene: T.Scene) {
  const n = mobile ? 112 : 324
  const ctx = canvas(192, 192)
  const pixels = ctx.createImageData(192, 192)
  const grid = Float32Array.from({ length: 65536 }, () => Math.random())
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j
    const a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      k = i + j * 256
    return (
      (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + 256] * (1 - a) + grid[k + 257] * a) * b
    )
  }
  function density(x: number, y: number) {
    let f = 0
    for (let a = 0.55, r = 4; r <= 128; r *= 2, a *= 0.55) f += a * noise(x * r, y * r)
    return f
  }
  for (let y = 0; y < 192; y++)
    for (let x = 0; x < 192; x++) {
      const u = x / 192,
        v = y / 192
      const k = (y * 192 + x) * 4
      const f = density(u, v)
      const depth = Math.max(0, 1 - 2.2 * Math.hypot(u - 0.5, v - 0.5) + (f - 0.54) * 0.89)
      const shade = 0.55 + 0.35 * (1 - v) + 0.48 * (f - density(u, v + 0.023))
      pixels.data[k] = 255 * shade
      pixels.data[k + 1] = 242 * shade
      pixels.data[k + 2] = 225 * shade
      pixels.data[k + 3] = 255 * Math.min(1, depth * 1.45) * T.MathUtils.smoothstep(depth, 0, 0.13)
    }
  ctx.putImageData(pixels, 0, 0)
  const geo = new T.PlaneGeometry()
  const alpha = new T.InstancedBufferAttribute(new Float32Array(n), 1)
  geo.setAttribute('density', alpha)
  const mat = new T.MeshBasicMaterial({
    map: texture(ctx),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  mat.forceSinglePass = true
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float density; varying float opacityScale;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nopacityScale=density;')
    s.fragmentShader =
      'varying float opacityScale;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.a*=opacityScale;',
      )
  }
  const mesh = new T.InstancedMesh(geo, mat, n)
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  const clouds = Array.from({ length: n }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    age: 10,
    lifetime: 1,
    size: 0,
    turn: 0,
  }))
  let cursor = 0
  const obj = new T.Object3D(),
    color = new T.Color()
  function spawn(p: T.Vector3, nx: number, nz: number, scale: number) {
    for (let i = 0; i < (mobile ? (scale < 0.4 ? 1 : 3) : scale < 0.4 ? 2 : 7); i++) {
      const c = clouds[cursor++ % n]
      const w = (Math.random() - 0.5) * 13 * scale
      c.p.set(p.x + w * nz, p.y * 0.85 + Math.random() * scale, p.z - w * nx)
      const speed = scale * (4 + Math.random() * 8)
      c.v.set(
        nx * speed + Math.random() * 4 - 2,
        scale * (1 + Math.random() * 5),
        nz * speed + Math.random() * 4 - 2,
      )
      c.age = -Math.random() * 0.14
      c.lifetime = 1.25 + scale * (2.5 + Math.random() * 2.5)
      c.size = scale * (12 + Math.random() * 16)
      c.turn = Math.random() * 6 - 3
    }
  }
  function update(dt: number, cam: T.Camera) {
    mesh.count = 0
    for (const c of clouds) {
      if (c.age >= c.lifetime || (c.age += dt) < 0) continue
      c.p.addScaledVector(c.v, dt)
      c.v.x = T.MathUtils.damp(c.v.x, 1.5, 1.28, dt)
      c.v.z = T.MathUtils.damp(c.v.z, 0.22, 1.28, dt)
      c.v.y = T.MathUtils.damp(c.v.y, 1.05, 0.69, dt)
      const a = c.age / c.lifetime
      const opacity =
        (1 - Math.min(1, a)) ** 1.25 *
        Math.min(1, c.age * 6) *
        T.MathUtils.smoothstep(cam.position.distanceTo(c.p), 2, 11)
      if (opacity < 0.01) continue
      obj.position.copy(c.p)
      obj.quaternion.copy(cam.quaternion)
      obj.rotateZ(c.turn * (0.45 + 0.36 * a))
      obj.scale.setScalar(c.size * (0.17 + Math.sqrt(a)))
      obj.updateMatrix()
      const i = mesh.count++
      alpha.setX(i, opacity * 0.76)
      mesh.setMatrixAt(i, obj.matrix)
      mesh.setColorAt(i, color.setScalar(0.32 + 0.36 * a + 0.05 * c.turn))
    }
    if (mesh.count) {
      alpha.needsUpdate = mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
    }
  }
  return {
    spawn,
    update,
    clear() {
      for (const c of clouds) c.age = 10
      mesh.count = 0
    },
  }
}

// Small chips of safety glass, broken conduit and short-lived electrical sparks.
function spall(scene: T.Scene) {
  const count = mobile ? 380 : 980
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), count)
  scene.add(mesh)
  mesh.frustumCulled = false
  mesh.count = 0
  const pool = Array.from({ length: count }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    age: 10,
    size: 0,
    spin: 0,
    spark: false,
  }))
  const tmp = new T.Object3D(),
    color = new T.Color()
  let cursor = 0
  return {
    emit(p: T.Vector3, x: number, z: number, scale: number) {
      for (let i = 0; i < (mobile ? 16 : 38); i++) {
        const b = pool[cursor++ % count]
        b.spark = i % 5 === 0
        b.age = 0
        b.p.copy(p)
        const offset = (Math.random() - 0.5) * (b.spark ? 0.5 : 11)
        b.p.x += offset * z
        b.p.z -= offset * x
        b.p.y += Math.random() * 3
        b.v
          .set(x * scale + Math.random() - 0.5, Math.random() - 0.32, z * scale + Math.random() - 0.5)
          .multiplyScalar(b.spark ? 13 : 5.7)
        b.size = 0.06 + Math.random() ** 3 * 0.51
        b.spin = Math.random() * 24 - 12
      }
    },
    update(dt: number) {
      mesh.count = 0
      for (const b of pool) {
        if (b.age > (b.spark ? 0.58 : 3.8)) continue
        b.age += dt
        b.v.y -= dt * 9.81
        b.p.addScaledVector(b.v, dt)
        if (b.p.y < 0.22) {
          b.p.y = 0.22
          b.v.y *= -0.18
          b.v.x *= 0.76
          b.v.z *= 0.76
          if (b.v.y < 0.5) b.age = 10
        }
        tmp.position.copy(b.p)
        if (b.spark) {
          tmp.rotation.set(0, Math.atan2(b.v.x, b.v.z), 0)
          tmp.scale.set(0.024, 0.026, 0.54 * Math.max(0, 1 - b.age / 0.6))
          color.setHex(b.age < 0.19 ? 0xffefb4 : 0xff8428)
        } else {
          tmp.rotation.set(b.spin * b.age, b.spin, b.age * 5)
          tmp.scale.set(b.size, 0.032, b.size * 0.57)
          color.setHex(Math.sin(b.age * b.spin) > 0.92 ? 0xd5f9ff : b.spin > 0 ? 0x444755 : 0x222734)
        }
        tmp.updateMatrix()
        mesh.setMatrixAt(mesh.count, tmp.matrix)
        mesh.setColorAt(mesh.count++, color)
      }
      if (mesh.count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
    },
    clear() {
      for (const b of pool) b.age = 10
      mesh.count = 0
    },
  }
}
