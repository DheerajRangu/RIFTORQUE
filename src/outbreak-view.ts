import { wreckFire } from './wreck-fire'
import { outbreakCast } from './outbreak-cast'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { scene, player } from './scene'
import { batch } from './vehicle'
import { canvas, texture, glow, car } from './car'
import { run as s, abandoned, wreckMotion, zone, inSight } from './outbreak-rules'

export function outbreakView() {
  const root = new T.Group(),
    kit = new T.Group(),
    gun = new T.Group()
  scene.add(root)
  player.root.add(kit)
  const cube = new T.BoxGeometry(),
    iron = new T.MeshStandardMaterial({ color: 0x363e45, metalness: 0.54, roughness: 0.44 })
  const black = new T.MeshStandardMaterial({ color: 0x101721 }),
    amber = new T.MeshBasicMaterial({ color: 0xffb339 }),
    mint = new T.MeshBasicMaterial({ color: 0x4bffe4 })
  function box(
    g: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const detail = (g === kit || g === gun) && Math.max(w, h, d) > 0.3
    const o = new T.Mesh(
      detail ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.05, w / 4, h / 4, d / 4)) : cube,
      m,
    )
    o.position.set(x, y, z)
    if (!detail) o.scale.set(w, h, d)
    g.add(o)
    return o
  }
  const alloy = new T.MeshStandardMaterial({ color: 0x899599, metalness: 0.77, roughness: 0.29 })
  const accents = new T.MeshStandardMaterial({ color: 0xb48238, metalness: 0.59, roughness: 0.36 })
  const strobe = new T.MeshBasicMaterial({ color: 0xff570c })
  function tube(g: T.Group, m: T.Material, x: number, y: number, z: number, r: number, d: number) {
    const barrel = new T.Mesh(new T.CylinderGeometry(r, r, d, 16).rotateX(Math.PI / 2), m)
    barrel.position.set(x, y, z)
    g.add(barrel)
  }
  // External rescue cage, bumper, slatted rear armour and rotating roof mount.
  for (const side of [-1, 1]) {
    box(kit, iron, side * 1.09, 0.54, 0, 0.15, 0.56, 3.92)
    box(kit, black, side * 0.86, 1.08, 0.6, 0.12, 0.17, 2.66).rotation.x = 0.22
    for (let i = -2; i <= 2; i++)
      box(kit, amber, side * 1.176, 0.51, i * 0.61, 0.016, 0.32, 0.23).rotation.x = 0.42
  }
  for (let i = 0; i < 6; i++) box(kit, iron, 0, 1.32 - i * 0.074, 0.44 + i * 0.23, 1.67, 0.09, 0.17)
  box(kit, black, 0, 0.27, 2.44, 2.35, 0.21, 0.19)
  box(kit, iron, 0, 1.36, 0, 1.55, 0.18, 1.38)
  box(kit, mint, 0, 1.47, 0.56, 1.28, 0.055, 0.12)
  for (const k of [-1, 1]) {
    box(kit, accents, k * 0.802, 1.117, 1.09, 0.081, 0.114, 1.71).rotation.x = 0.317
    box(kit, iron, k * 0.768, 0.32, 2.46, 0.47, 0.29, 0.23)
    for (let i = 0; i < 5; i++) {
      tube(kit, alloy, k * (0.59 + i * 0.088), 0.36, 2.588, 0.019, 0.032)
      box(kit, strobe, k * (0.59 + i * 0.082), 0.27, 2.584, 0.041, 0.054, 0.024)
      box(kit, black, k * 0.85, 1.24 - i * 0.075, 0.53 + i * 0.229, 0.08, 0.036, 0.08)
    }
    for (let j = 0; j < 2; j++) {
      const socket = k * (0.47 + j * 0.19)
      tube(kit, black, socket, 0.15, 2.37, 0.096, 0.43)
      tube(kit, alloy, socket, 0.15, 2.551, 0.082, 0.09)
      tube(kit, black, socket, 0.15, 2.596, 0.063, 0.013)
    }
    box(gun, accents, k * 0.474, 0.21, 0.13, 0.183, 0.32, 0.55)
    for (let j = 0; j < 5; j++)
      box(gun, black, k * 0.468, 0.224, 0.417, 0.101, 0.028, 0.022).position.y = 0.105 + 0.047 * j
  }
  const base = new T.Mesh(new T.CylinderGeometry(0.564, 0.626, 0.138, 28), iron)
  base.position.y = 1.48
  kit.add(base)
  // Rear rescue rack with recessed running lights and bolted tie-downs.
  for (const k of [-1, 1]) {
    box(kit, black, k * 0.81, 1.024, 1.82, 0.41, 0.124, 0.15)
    for (let j = 0; j < 6; j++) {
      box(kit, strobe, k * (0.66 + j * 0.058), 1.034, 1.899, 0.044, 0.045, 0.019)
      tube(kit, alloy, k * 0.782, 1.35 - j * 0.073, 0.65 + j * 0.224, 0.023, 0.049)
    }
  }
  // Cross-braced engine cover, recessed catches and two braided hose runs.
  for (const k of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0.49 * k, 1.39, 0.53),
      new T.Vector3(0.61 * k, 1.32, 0.89),
      new T.Vector3(0.55 * k, 1.18, 1.34),
      new T.Vector3(0.68 * k, 1.1, 1.7),
    ])
    kit.add(new T.Mesh(new T.TubeGeometry(path, 24, 0.031, 8, false), black))
    for (let i = 1; i < 7; i++) {
      const point = path.getPoint(i / 7)
      tube(kit, alloy, point.x, point.y, point.z, 0.036, 0.046)
    }
    box(kit, accents, 0.385 * k, 1.133, 1.45, 0.086, 0.079, 0.689).rotation.set(0.32, -0.55 * k, 0)
    box(kit, alloy, k * 0.677, 1.064, 1.721, 0.145, 0.093, 0.094)
  }
  batch(kit)
  // Keep undamaged positions for repairs. Rebuild only on a hull change,
  // never integrating displacement into an already bent panel.
  const panels = kit.children.map((part) => {
    const geo = (part as T.Mesh).geometry
    const pos = geo.getAttribute('position')
    return { pos, rest: new Float32Array(pos.array), geo }
  })
  let lastDamage = -1
  function dent(damage: number) {
    if (lastDamage === damage) return
    lastDamage = damage
    const crush = T.MathUtils.smoothstep(damage, 4, 94)
    for (const { pos, rest, geo } of panels) {
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3],
          y = rest[i * 3 + 1],
          z = rest[i * 3 + 2]
        const dent =
          crush * Math.max(0, Math.min(1, (z - 0.48) * 0.95)) * (0.36 + 0.64 * Math.cos(x * 4.5 + z) ** 2)
        const fold = Math.sin(13 * z + 6 * x)
        pos.setXYZ(i, x * (1 - 0.108 * dent), y + dent * (0.105 * fold - 0.072), z - 0.24 * dent)
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  kit.add(gun)
  gun.position.y = 1.52
  box(gun, iron, 0, 0.18, 0, 0.83, 0.42, 0.95)
  const barrels = [-1, 1, 0].map((side) => {
    const g = new T.Group()
    gun.add(g)
    g.position.set(side * 0.31, 0.21, -0.84)
    tube(g, black, 0, 0, 0, 0.088, 1.68)
    tube(g, alloy, 0, 0, -0.6, 0.109, 0.32)
    for (let j = 0; j < 7; j++)
      tube(g, j === 0 ? (side ? amber : mint) : iron, 0, 0, -0.8 + 0.103 * j, 0.118, 0.057)
    if (!side) g.scale.set(1.7, 1.7, 1)
    batch(g)
    return g
  })
  for (let j = 0; j < 5; j++) {
    box(gun, alloy, 0, 0.08 + j * 0.062, 0.481, 0.62, 0.024, 0.025)
  }
  for (const k of [-1, 1]) {
    tube(gun, black, k * 0.293, 0.248, 0.48, 0.074, 0.11)
    tube(gun, strobe, k * 0.293, 0.248, 0.54, 0.045, 0.017)
  }
  batch(gun)
  const rig = [new T.Group(), new T.Group()]
  for (const k of [-1, 1]) {
    // Warden carries ammunition drums. Valkyrie carries exposed capacitor banks.
    tube(rig[0], iron, k * 0.57, 0.195, 0, 0.223, 0.76)
    for (const z of [-0.33, 0, 0.33]) tube(rig[0], accents, k * 0.57, 0.195, z, 0.233, 0.049)
    tube(rig[0], alloy, k * 0.57, 0.195, 0.39, 0.152, 0.036)
    tube(rig[0], black, k * 0.57, 0.195, 0.415, 0.088, 0.03)
    tube(rig[0], amber, k * 0.57, 0.195, 0.436, 0.049, 0.015)
    for (let i = 0; i < 3; i++) {
      const x = k * (0.51 + i * 0.102),
        y = 0.33 - i * 0.056
      tube(rig[1], alloy, x, y, 0, 0.068, 0.89)
      tube(rig[1], black, x, y, 0.45, 0.062, 0.052)
      tube(rig[1], mint, x, y, 0.48, 0.037, 0.016)
    }
    box(rig[1], accents, k * 0.74, 0.34, 0, 0.05, 0.437, 0.65).rotation.z = -k * 0.36
  }
  for (const g of rig) {
    batch(g)
    gun.add(g)
  }
  // Fixed seed patina projected onto the merged steel, including its side faces.
  const wear = canvas(512, 512)
  wear.fillStyle = '#e1ded9'
  wear.fillRect(0, 0, 512, 512)
  let seed = 94
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 28000; i++) {
    wear.fillStyle = i % 2 ? '#56433450' : '#ffffff99'
    wear.fillRect(random() * 512, random() * 512, i % 71 === 0 ? random() * 48 : 1.5, 1)
  }
  iron.map = texture(wear)
  iron.map.wrapS = iron.map.wrapT = T.RepeatWrapping
  kit.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material !== iron) return
    const { position: a, normal: n } = o.geometry.attributes
    const uv = new Float32Array(a.count * 2)
    for (let i = 0; i < a.count; i++) {
      uv[i * 2] = Math.abs(n.getX(i)) > 0.7 ? a.getZ(i) : a.getX(i)
      uv[i * 2 + 1] = Math.abs(n.getY(i)) > 0.7 ? a.getZ(i) : a.getY(i)
    }
    o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  })
  const badge = canvas(512, 96),
    badgeMap = texture(badge)
  const plate = new T.Mesh(new T.PlaneGeometry(0.94, 0.176), new T.MeshBasicMaterial({ map: badgeMap }))
  plate.position.set(0, 0.274, 2.542)
  kit.add(plate)
  let active = -1
  const tracer = new T.Mesh(cube, amber)
  root.add(tracer)
  const blast = new T.Sprite(
    new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false }),
  )
  root.add(blast)
  const sparks = new T.InstancedMesh(cube, new T.MeshBasicMaterial({ color: 0xffd889 }), 42)
  sparks.frustumCulled = false
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const spark = new T.Object3D()
  root.add(sparks)
  let lastShot = -1
  const scorch = new T.Mesh(
    new T.PlaneGeometry(11, 11),
    new T.MeshBasicMaterial({
      map: glow,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  scorch.rotation.x = -Math.PI / 2
  root.add(scorch)
  const warning = new T.Mesh(
    new T.RingGeometry(7.4, 8, 48),
    new T.MeshBasicMaterial({ color: 0xff3a20, side: T.DoubleSide }),
  )
  warning.rotation.x = -Math.PI / 2
  root.add(warning)
  const drawCast = outbreakCast(root)
  function marker(text: string, home: boolean) {
    const g = new T.Group(),
      m = home ? mint : amber
    for (const side of [-1, 1]) {
      box(g, iron, side * 7.7, 2.6, 0, 0.42, 5.2, 0.62)
      box(g, m, side * 7.7, 2.6, 0.33, 0.21, 5, 0.12)
      for (let i = 0; i < 4; i++) box(g, m, side * 6.6, 0.04, i * 2, 1.6, 0.05, 0.4)
    }
    // Steel truss, floodlights, concrete footings and recessed triage bays.
    const concrete = new T.MeshStandardMaterial({ color: 0x766f67, roughness: 0.91 })
    for (const k of [-1, 1]) {
      box(g, concrete, k * 7.7, 0.37, 0, 1.18, 0.74, 1.39)
      box(g, black, k * 7.7, 2.6, -0.63, 0.23, 5.2, 0.26)
      for (let i = 0; i < 6; i++) {
        box(g, iron, k * 7.7, 1 + i * 0.73, -0.28, 0.15, 0.108, 1.03).rotation.x = i % 2 ? 0.74 : -0.74
        box(g, m, k * 7.7, 0.12 + 0.094 * i, 0.71, 0.81, 0.036, 0.035)
      }
      for (let i = 0; i < 3; i++) {
        box(g, black, k * (4.98 + i * 0.94), 4.76, 0, 0.82, 0.46, 0.37)
        box(g, m, k * (4.98 + i * 0.94), 4.76, 0.205, 0.65, 0.25, 0.045)
      }
    }
    box(g, iron, 0, 5.77, 0, 15.74, 0.17, 0.57)
    for (let i = 0; i < 22; i++)
      box(g, alloy, -7.35 + i * 0.7, 5.52, 0, 0.096, 0.84, 0.12).rotation.z = i % 2 ? 0.99 : -0.99
    box(g, m, 0, 5.3, 0, 16, 0.13, 0.5)
    if (home) {
      box(g, iron, 0, 5.7, -4, 16.3, 0.53, 9)
      for (const side of [-1, 1]) {
        box(g, black, side * 8.95, 2.6, -4, 0.34, 5.2, 8)
        box(g, iron, side * 7.74, 0.51, -4, 0.36, 1.02, 8)
        box(g, iron, side * 7.74, 4.43, -4, 0.36, 1.86, 8)
        for (let i = 0; i < 4; i++) {
          const z = -1 - 2 * i
          box(g, concrete, side * 8.26, 1.1, z, 0.72, 1.16, 1.62)
          box(g, alloy, side * 8.26, 1.73, z, 0.89, 0.09, 1.77)
          box(g, black, side * 8.35, 2.06, z, 0.11, 0.51, 0.91)
          box(g, m, side * 8.28, 2.06, z, 0.04, 0.42, 0.8)
          box(g, m, side * 8.16, 3.45, z, 0.97, 0.062, 1.75)
          box(g, iron, side * 7.74, 2.48, z + 0.94, 0.17, 3.7, 0.12)
          if (side > 0) box(g, iron, 0, 5.11, z, 14.9, 0.28, 0.24)
        }
        for (let i = 1; i < 5; i++) box(g, m, side * 7.29, 3, -i * 1.7, 0.12, 3, 0.12)
      }
    }
    batch(g)
    const a = canvas(640, 96)
    a.fillStyle = '#0b1621'
    a.fillRect(0, 0, 640, 96)
    a.fillStyle = home ? '#5efde3' : '#ffd46b'
    a.font = 'bold 62px sans-serif'
    a.textAlign = 'center'
    a.fillText(text, 320, 71, 610)
    const board = new T.Mesh(
      new T.PlaneGeometry(9, 1.35),
      new T.MeshBasicMaterial({ map: texture(a), side: T.DoubleSide }),
    )
    board.position.set(0, 4.55, 0.36)
    g.add(board)
    root.add(g)
    return g
  }
  const rescue = marker('RESCUE   /   02', false),
    safe = marker('+   SAFE HOUSE', true)
  const wrecks = new T.Group()
  // Bake two damaged, parked vehicle models once, then instance them along the route.
  const fleet = [0, 1].map((i) => {
    const model = car(i ? '#58403b' : '#374e56', false, i)
    const g = new T.Group()
    model.root.updateMatrixWorld()
    model.root.traverse((o) => {
      if (!(o instanceof T.Mesh) || o.material.transparent) return
      const part = new T.Mesh(o.geometry, o.material)
      part.applyMatrix4(o.matrixWorld)
      g.add(part)
    })
    batch(g)
    return g.children.map((o) => {
      const part = o as T.Mesh
      const m = new T.InstancedMesh(part.geometry, part.material, 5)
      m.frustumCulled = false
      if (part.material instanceof T.MeshStandardMaterial) m.layers.enable(7)
      wrecks.add(m)
      return m
    })
  })
  root.add(wrecks)
  const fireStep = wreckFire(wrecks)
  const mount = new T.Object3D()
  const flares = new T.InstancedMesh(
    new T.PlaneGeometry(4, 4),
    new T.MeshBasicMaterial({
      color: 0xff6030,
      map: glow,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    10,
  )
  flares.frustumCulled = false
  wrecks.add(flares)
  const beacons = [-1, 1].map((side) => {
    const pool = new T.Mesh(
      new T.PlaneGeometry(5, 5),
      new T.MeshBasicMaterial({
        map: glow,
        color: 0xffae33,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    pool.rotation.x = -Math.PI / 2
    pool.position.set(side * 4.7, 0.056, 2)
    rescue.add(pool)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        color: 0xffdb74,
        map: glow,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    halo.position.set(side * 4.7, 2.28, 2)
    rescue.add(halo)
    return halo
  })
  const dir = new T.Vector3(),
    start = new T.Vector3(),
    end = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1)
  return {
    hide() {
      lastShot = -1
      root.visible = kit.visible = false
    },
    draw(damage: number) {
      dent(damage)
      root.visible = kit.visible = true
      if (active !== s.kit) {
        active = s.kit
        accents.color.setHex(active ? 0x518d9d : 0xb48238)
        strobe.color.setHex(active ? 0x69edff : 0xff5e16)
        badge.fillStyle = '#0a1120'
        badge.fillRect(0, 0, 512, 96)
        badge.textAlign = 'center'
        badge.font = '900 72px monospace'
        badge.fillStyle = active ? '#81eaff' : '#ffbb55'
        badge.fillText(active ? 'VALKYRIE' : 'WARDEN', 256, 73)
        badgeMap.needsUpdate = true
      }
      const p = player.root.position
      const aiming = inSight(p.x, p.z)
      rescue.position.set(0, 0, zone().pickup)
      safe.position.set(0, 0, zone().home)
      wrecks.position.z = zone().pickup
      fireStep()
      abandoned.forEach((wreck, i) => {
        const k = i % 2 ? 1 : -1
        const slide = wreckMotion(wreck)
        const hop = wreck.hit
          ? Math.sin(Math.min(1, (s.time - wreck.hitAt) / 0.47) * Math.PI) * wreck.impact
          : 0
        mount.scale.set(1, 0.92 - slide * 0.29, 1)
        mount.position.set(
          wreck.x + k * slide * 2,
          0.02 + 0.46 * hop + 0.14 * slide,
          wreck.z - 1.65 * slide,
        )
        mount.rotation.set(0, k * (0.12 + (i % 3) * 0.1) + slide * 0.97, k * (0.16 * slide + 0.48 * hop))

        mount.updateMatrix()
        for (const m of fleet[i % 2]) {
          m.setMatrixAt(Math.floor(i / 2), mount.matrix)
          m.instanceMatrix.needsUpdate = true
        }
        mount.position.y = 0.63
        mount.position.z += 2.32
        mount.rotation.set(0, 0, 0)
        mount.scale.setScalar(0.8 + 0.27 * Math.sin(s.time * 3 + i))
        mount.updateMatrix()
        flares.setMatrixAt(i, mount.matrix)
      })
      flares.instanceMatrix.needsUpdate = true
      rescue.visible = !s.riders
      for (const b of beacons) b.scale.setScalar(0.94 + 0.31 * Math.sin(s.time * 4))
      warning.visible = s.warning > 0
      warning.position.set(s.blastX, 0.08, s.blastZ)
      drawCast(p, player.root.rotation.y)
      rig[0].visible = !s.kit
      rig[1].visible = !!s.kit
      if (s.flash > 0) lastShot = s.time + s.flash - 0.17
      const t = s.time - lastShot
      sparks.visible = scorch.visible = t >= 0 && t < 0.36 && (s.flash > 0 || s.delay > 0)
      if (sparks.visible) {
        sparks.material.color.setHex(s.kit ? 0xadffff : 0xffcd81)
        scorch.material.color.copy(sparks.material.color)
        scorch.material.opacity = 0.85 * (1 - t / 0.36)
        scorch.position.set(s.hitX, 0.049, s.hitZ)
        for (let i = 0; i < sparks.count; i++) {
          const a = i * 2.39996,
            r = (9 + (i % 8)) * t
          spark.position.set(
            s.hitX + Math.sin(a) * r,
            Math.max(0.06, s.hitY + t * ((i % 12) - 3) - 16 * t * t),
            s.hitZ + Math.cos(a) * r,
          )
          spark.rotation.set(-0.48 + (i % 5) * 0.22 + t, a, 0, 'YXZ')
          spark.scale.set(0.032, 0.032, (0.36 - t) * (1 + (i % 4) * 0.39))
          spark.updateMatrix()
          sparks.setMatrixAt(i, spark.matrix)
        }
        sparks.instanceMatrix.needsUpdate = true
      }
      barrels.forEach((g, i) => (g.visible = s.kit ? i === 2 : i < 2))
      tracer.visible = blast.visible = s.flash > 0
      if (s.flash > 0) {
        start.copy(p)
        start.y += 1.74
        end.set(s.hitX, s.hitY, s.hitZ)
        dir.subVectors(end, start)
        tracer.position.lerpVectors(start, end, 0.5)
        tracer.scale.set(0.065, 0.065, dir.length())
        tracer.quaternion.setFromUnitVectors(axis, dir.normalize())
        tracer.material = s.kit ? mint : amber
        blast.position.copy(end)
        blast.scale.setScalar(5 + s.flash * 24)
        blast.material.color.copy(tracer.material.color)
      }
      gun.position.z = s.flash * 0.74
      gun.rotation.x = s.flash > 0 ? Math.asin(dir.y) : 0
      gun.rotation.order = 'YXZ'
      gun.rotation.y =
        s.flash > 0
          ? Math.atan2(-dir.x, -dir.z) - player.root.rotation.y
          : aiming
            ? Math.atan2(p.x - s.bossX, p.z - s.bossZ) - player.root.rotation.y
            : 0
    },
  }
}
