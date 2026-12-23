import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas, texture, glow } from './car'
import { batch } from './vehicle'
import { cars, cops, truck as t, ramps, walls, width, length } from './mayhem-rules'
import { renderer, scene } from './scene'

export function buildArena() {
  const arena = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.12, 550)
  arena.environment = scene.environment
  arena.environmentIntensity = 0.65
  const sun = new T.DirectionalLight(0xffddb6, 2.1)
  sun.position.set(-50, 80, -40)
  arena.add(sun, new T.HemisphereLight(0xcce6ff, 0x703f2a, 1.85))
  const metal = (color: number, m = 0.3) =>
    new T.MeshStandardMaterial({ color, metalness: m, roughness: 0.46 })
  const lit = (color: number) => new T.MeshBasicMaterial({ color })
  const steel = metal(0x637383),
    dark = metal(0x161b24),
    rubber = metal(0x17181b, 0),
    orange = metal(0xfa470a),
    glass = metal(0x112437, 0.77),
    ice = lit(0xe4faff),
    red = lit(0xff1a13),
    blue = lit(0x087bff),
    gold = lit(0xffb323)
  const cube = new T.BoxGeometry()
  function box(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const o = new T.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, mat)
    if (!r) o.scale.set(w, h, d)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function cylinder(g: T.Group, m: T.Material, r: number, w: number, x: number, y: number, z: number) {
    const o = new T.Mesh(new T.CylinderGeometry(r, r, w, 24), m)
    o.rotation.z = Math.PI / 2
    o.position.set(x, y, z)
    g.add(o)
  }
  function shadow(w: number, d: number) {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, color: 0x02020a }),
    )
    o.rotation.x = -Math.PI / 2
    arena.add(o)
    return o
  }
  function panel(msg: string, bg: string, fg: string) {
    const c = canvas(1024, 128)
    c.fillStyle = bg
    c.fillRect(0, 0, 1024, 128)
    c.fillStyle = fg
    c.font = 'italic 1000 94px sans-serif'
    c.textAlign = 'center'
    c.fillText(msg, 512, 98, 976)
    return new T.MeshBasicMaterial({ map: texture(c) })
  }
  const dirt = canvas(1024, 1024)
  dirt.fillStyle = '#987253'
  dirt.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 70000; i++) {
    dirt.fillStyle = i % 2 ? '#ffdfaf32' : '#220e1254'
    dirt.fillRect(
      Math.random() * 1024,
      Math.random() * 1024,
      1 + Math.random() * 5,
      1 + Math.random() * 3,
    )
  }
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 1024,
      y = Math.random() * 1024,
      r = 160 + Math.random() * 360
    dirt.strokeStyle = '#351e172e'
    dirt.lineWidth = 8
    for (const k of [0, 38]) {
      dirt.beginPath()
      dirt.arc(x, y, r + k, 0, 4)
      dirt.stroke()
    }
  }
  const soil = texture(dirt)
  soil.wrapS = soil.wrapT = T.RepeatWrapping
  soil.repeat.set(4, 7)
  soil.anisotropy = 4
  const ground = new T.MeshStandardMaterial({ map: soil, roughness: 1 })
  const floor = new T.Mesh(new T.PlaneGeometry(190, 310), ground)
  floor.rotation.x = -Math.PI / 2
  arena.add(floor)
  const seats = canvas(1024, 256)
  seats.fillStyle = '#142138'
  seats.fillRect(0, 0, 1024, 256)
  for (let j = 0; j < 21; j++) {
    seats.fillStyle = '#566070'
    seats.fillRect(0, 12 * j + 10, 1024, 2)
    for (let i = 0; i < 122; i++) {
      const x = i * 8.4 + Math.random() * 2
      seats.fillStyle = ['#64869d', '#d2623a', '#d3d3b8', '#252a35', '#161f2c'][
        Math.floor(Math.random() * 5)
      ]
      seats.fillRect(x, j * 12 + 2, 6, 7)
      seats.fillStyle = '#deb192'
      seats.fillRect(x + 1, j * 12, 3, 3)
    }
  }
  const crowd = new T.MeshBasicMaterial({ map: texture(seats) })
  const banners = [
    panel('/// NEON CITY', '#101929', '#f9f4ea'),
    panel('MAYHEM  07', '#dd3909', '#fff2cb'),
  ]
  for (let side = 0; side < 4; side++) {
    const stand = new T.Group(),
      signs = new T.Group(),
      long = side % 2 === 1
    stand.rotation.y = (side * Math.PI) / 2
    const edge = long ? width : length
    const count = long ? 14 : 8
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 20
      box(stand, dark, x, 1, -edge - 3, 20, 2, 2)
      box(stand, steel, x, 2, -edge - 3, 20, 0.18, 2.1)
      for (let k = 0; k < 5; k++) {
        box(stand, k % 2 ? orange : dark, x + 4 * k - 8, 1, -edge - 1.94, 3.94, 1.8, 0.18)
      }
      for (let k = 0; k < 5; k++) box(stand, dark, x, 5 + k * 2.8, -edge - 9 - k * 3.8, 20, 0.24, 0.25)
      box(stand, steel, x + 9.8, 9, -edge - 14.7, 0.82, 0.4, 26).rotation.x = 0.63
      box(stand, dark, x, 17, -edge - 24, 20, 2, 3)
      box(stand, gold, x, 16.3, -edge - 22.4, 19, 0.18, 0.2)
      box(stand, dark, x, 20, -edge - 26, 20, 1.2, 17)
      box(stand, steel, x, 10, -edge - 24, 0.4, 20, 0.4)
      box(stand, ice, x, 19.4, -edge - 18, 15, 0.24, 0.55)
      const tier = new T.Mesh(new T.PlaneGeometry(20, 26), crowd)
      tier.position.set(x, 9, -edge - 15)
      tier.rotation.x = -0.94
      signs.add(tier)
      const board = new T.Mesh(new T.PlaneGeometry(19.8, 2.4), banners[i % 2])
      board.position.set(x, 3.25, -edge - 4)
      signs.add(board)
      if (i % 3 === 1) {
        box(stand, steel, x, 15, -edge - 14, 0.52, 30, 0.52)
        box(stand, dark, x, 30, -edge - 14, 10, 4, 0.6)
        for (let j = -3; j <= 3; j++)
          for (const y of [29, 30.2, 31.4])
            box(stand, ice, x + j * 1.34, y, -edge - 13.5, 1.12, 0.87, 0.15)
      }
    }
    batch(stand)
    stand.add(signs)
    arena.add(stand)
  }
  // Textured signs and crowd planes stay separate from the batched steelwork.
  const dome = new T.Group()
  for (let i = 0; i < 9; i++) {
    const z = i * 32 - 128
    for (const s of [-1, 1]) {
      box(dome, steel, s * 49, 34, z, 106, 0.6, 1).rotation.z = -s * 0.27
      box(dome, ice, s * 48, 33, z, 88, 0.15, 0.37).rotation.z = -s * 0.27
      box(dome, dark, s * 49, 35, z, 106, 0.8, 32).rotation.z = -s * 0.27
      box(dome, blue, s * 52, 32, z, 1, 0.25, 32)
    }
  }
  batch(dome)
  arena.add(dome)
  const rampViews = ramps.map(() => {
    const g = new T.Group()
    box(g, dark, 0, 1.8, 7, 12, 0.4, 14.56).rotation.x = 0.278
    for (const s of [-1, 1]) {
      box(g, gold, s * 5.8, 2.08, 7, 0.26, 0.1, 14.55).rotation.x = 0.278
      for (const z of [2, 6, 10]) {
        box(g, gold, s * 1.8, 4.11 - (z * 4) / 14, z, 4.1, 0.13, 0.66).rotation.set(0.278, -s * 0.46, 0)
      }
    }
    for (let j = 0; j < 14; j++) box(g, steel, 0, (14 - j) * 0.133, j + 0.5, 11.8, (14 - j) * 0.266, 1)
    batch(g)
    arena.add(g)
    return g
  })
  const dummy = new T.Object3D()
  function pool(geo: T.BufferGeometry, m: T.Material, n: number) {
    const o = new T.InstancedMesh(geo, m, n)
    o.frustumCulled = false
    arena.add(o)
    return o
  }
  const shells = pool(new RoundedBoxGeometry(4.65, 0.84, 2, 2, 0.19), metal(0xffffff), cars.length)
  const roofs = pool(new RoundedBoxGeometry(2.66, 0.84, 1.84, 2, 0.27), glass, cars.length)
  const wheels = pool(
    new T.CylinderGeometry(0.41, 0.41, 2.12, 12).rotateX(Math.PI / 2),
    rubber,
    cars.length * 2,
  )
  const shadows = pool(
    new T.PlaneGeometry(8, 4).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x050712, transparent: true, map: glow, depthWrite: false }),
    cars.length + cops.length,
  )
  const hubs = pool(
    new T.CylinderGeometry(0.22, 0.22, 2.16, 10).rotateX(Math.PI / 2),
    steel,
    cars.length * 2,
  )
  const blocks = pool(cube, metal(0xffffff), walls.length * 18)
  const signs = walls.map(() => {
    const g = new T.Group()
    for (const s of [-1, 1]) box(g, steel, 5 * s, 3, 0, 0.26, 6, 0.26)
    box(g, dark, 0, 5.2, 0, 13, 2.12, 0.52)
    box(g, gold, 0, 6.25, 0, 13, 0.14, 0.55)
    batch(g)
    for (const s of [-1, 1]) {
      const plate = new T.Mesh(new T.PlaneGeometry(12.7, 1.84), banners[1])
      plate.position.set(0, 5.2, s * 0.28)
      plate.rotation.y = s > 0 ? 0 : Math.PI
      g.add(plate)
    }
    arena.add(g)
    return g
  })
  const paint = new T.Color()
  cars.forEach((_, i) =>
    shells.setColorAt(i, paint.setHex([0xc53719, 0x578fab, 0xded1a7, 0x2f5866, 0xf79d18][i % 5])),
  )
  const rig = new T.Group(),
    frame = new T.Group(),
    cab = new T.Group(),
    tireList: T.Group[] = []
  arena.add(rig)
  rig.add(frame)
  frame.add(cab)
  box(cab, dark, 0, 1.43, 0, 2.1, 0.43, 5)
  box(cab, orange, 0, 1.99, 0, 2.62, 0.98, 5.62, 0.15)
  box(cab, glass, 0, 2.87, -0.34, 2.33, 1.12, 2.44, 0.25)
  box(cab, orange, 0, 3.43, -0.32, 2.48, 0.19, 2.49, 0.09)
  box(cab, dark, 0, 2.46, 1.92, 2.27, 0.12, 1.48)
  box(cab, dark, 0, 1.96, 2.82, 2.38, 0.55, 0.09)
  for (const s of [-1, 1]) {
    box(cab, steel, s * 0.62, 2.96, 0.98, 0.09, 1.48, 0.1).rotation.z = s * 0.92
    box(cab, dark, s * 1.28, 2.18, 1.82, 0.16, 0.12, 2.01)
    box(cab, steel, s * 0.76, 1.08, 2.5, 0.2, 0.16, 1.4)
    box(cab, orange, s * 0.76, 1.12, 2.42, 1.94, 0.15, 0.16).rotation.z = s * 0.23
    box(cab, steel, s * 1.4, 2.82, -1, 0.52, 0.22, 0.34)
    for (let n = 0; n < 5; n++) box(cab, steel, s * 0.88, 1.85 + 0.067 * n, 2.962, 0.48, 0.024, 0.03)
  }
  box(cab, dark, 0, 1.04, 2.47, 0.84, 0.65, 0.6, 0.2)
  for (let n = 0; n < 7; n++) box(cab, steel, 0, 1.66 + n * 0.092, -2.84, 1, 0.033, 0.08)
  box(cab, steel, 0, 1.48, 2.92, 2.64, 0.18, 0.28)
  box(cab, ice, 0, 3.59, -1.34, 2.14, 0.17, 0.16)
  for (const s of [-1, 1]) {
    box(cab, red, s * 0.95, 2, 2.89, 0.42, 0.32, 0.11)
    box(cab, ice, s * 0.89, 2, -2.84, 0.58, 0.28, 0.12)
    box(cab, orange, s * 1.11, 2.86, 0.72, 0.18, 1.16, 0.19)
    box(cab, dark, s * 0.72, 2.79, 1.38, 0.16, 1.66, 0.15).rotation.x = -0.62
    box(cab, steel, s * 0.91, 2.49, 2.19, 0.15, 1.54, 0.18)
    for (let i = 0; i < 3; i++) box(cab, gold, s * 1.32, 2, i * 0.36, 0.06, 0.75, 0.17).rotation.x = 0.44
  }
  for (const z of [-1.84, 1.84]) {
    cylinder(cab, dark, 0.21, 3.48, 0, 1.09, z)
    for (const s of [-1, 1]) {
      box(cab, gold, s * 1.18, 1.42, z, 0.14, 1.24, 0.14).rotation.z = s * 0.36
      const g = new T.Group()
      frame.add(g)
      g.position.set(s * 1.67, 1.12, z)
      cylinder(g, rubber, 1.06, 0.95, 0, 0, 0)
      cylinder(g, steel, 0.56, 1, 0, 0, 0)
      cylinder(g, orange, 0.42, 1.04, 0, 0, 0)
      cylinder(g, dark, 0.22, 1.08, 0, 0, 0)
      for (let j = 0; j < 22; j++) {
        const a = (j * Math.PI) / 11
        const lug = box(g, rubber, 0, Math.cos(a) * 1.068, Math.sin(a) * 1.068, 0.97, 0.126, 0.176)
        lug.rotation.set(a, 0.22 * (j % 2 ? 1 : -1), 0)
      }
      for (let k = 0; k < 8; k++) {
        const angle = (k * Math.PI) / 4
        cylinder(g, steel, 0.044, 1.1, 0, 0.314 * Math.sin(angle), 0.314 * Math.cos(angle))
      }
      batch(g)
      tireList.push(g)
    }
  }
  batch(cab)
  const plate = new T.Mesh(new T.PlaneGeometry(1.28, 0.27), panel('R A V A G E', '#10141d', '#ffce4a'))
  plate.position.set(0, 1.99, 2.89)
  cab.add(plate)
  const shade = shadow(8.8, 10.4)
  const units = cops.map(() => {
    const g = new T.Group()
    box(g, dark, 0, 0.96, 0, 2.85, 1.38, 5.6, 0.18)
    box(g, glass, 0, 1.91, 0.33, 2.57, 0.97, 3.75, 0.22)
    box(g, steel, 0, 2.39, 0.33, 2.68, 0.17, 3.9)
    for (const s of [-1, 1]) {
      box(g, steel, s * 1.42, 1.2, 0, 0.14, 0.84, 3.8)
      box(g, ice, s * 0.87, 1, -2.83, 0.51, 0.21, 0.1)
      cylinder(g, rubber, 0.66, 3.1, 0, 0.67, s * 1.83)
    }
    batch(g)
    for (let j = 0; j < 4; j++) box(g, steel, 0, 0.65 + j * 0.24, -2.92, 2.85, 0.12, 0.22)
    for (const s of [-1, 1]) {
      box(g, steel, 1.28 * s, 1, -2.93, 0.16, 1.44, 0.25)
      box(g, ice, s * 1.46, 1.4, 0, 0.06, 0.22, 4.25)
    }
    const flash = box(g, blue, 0, 2.58, 0, 1.8, 0.22, 0.54)
    arena.add(g)
    return { g, flash }
  })
  const fragments = pool(cube, gold, 96)
  const sparks = Array.from({ length: 96 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }))
  const sky = new T.Mesh(
    new T.SphereGeometry(410, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { night: { value: 0 } },
      vertexShader:
        'varying float h;void main(){h=position.y/410.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float h;uniform float night;void main(){vec3 base=mix(vec3(1.,.44,.19),vec3(.06,.10,.22),night);gl_FragColor=vec4(mix(base,vec3(.009,.018,.06),smoothstep(.01,.42,h)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  arena.add(sky)
  arena.fog = new T.FogExp2(0x986d62, 0.003)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let lastShock = 0
  return (dt: number, view: number) => {
    dome.visible = !!t.map
    sky.material.uniforms.night.value = t.map
    arena.fog!.color.setHex(t.map ? 0x293666 : 0x986d62)
    ground.color.setHex(t.map ? 0x96adce : 0xffffff)
    sun.intensity = t.map ? 1.25 : 2.1
    ramps.forEach((r, i) => {
      const g = rampViews[i]
      g.position.set(r.x, 0, r.z)
      g.rotation.y = r.dir > 0 ? 0 : Math.PI
    })
    cars.forEach((c, i) => {
      const h = c.age < 0 ? 1 : 1 - 0.8 * Math.min(1, c.age * 6)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, h, 1)
      dummy.position.set(c.x, 0.018, c.z)
      dummy.updateMatrix()
      shadows.setMatrixAt(i, dummy.matrix)
      dummy.position.set(c.x, 0.59 * h, c.z)
      dummy.updateMatrix()
      shells.setMatrixAt(i, dummy.matrix)
      dummy.position.y = 1.1 * h
      dummy.updateMatrix()
      roofs.setMatrixAt(i, dummy.matrix)
      for (let j = 0; j < 2; j++) {
        dummy.position.set(c.x + (j ? 1 : -1) * 1.5, 0.41 * h, c.z)
        dummy.updateMatrix()
        wheels.setMatrixAt(2 * i + j, dummy.matrix)
        hubs.setMatrixAt(2 * i + j, dummy.matrix)
      }
    })
    walls.forEach((w, i) => {
      const sign = signs[i],
        age = Math.max(0, Math.min(1.2, w.age))
      sign.position.set(w.x, 0, w.z + age * 6 * Math.sign(w.z))
      sign.rotation.x = Math.sign(w.z) * age * 1.29
      for (let j = 0; j < 18; j++) {
        const col = j % 6,
          row = Math.floor(j / 6),
          a = Math.max(0, Math.min(1.65, w.age))
        dummy.scale.set(1.93, 1.41, 1.4)
        dummy.position.set(
          w.x + (col - 2.5) * (2 + 1.4 * a),
          Math.max(0.76, 0.73 + row * 1.45 + (5 + (j % 4)) * a - 10 * a * a),
          w.z - Math.sign(w.z) * row * 0.9 + Math.sign(w.z) * a * (3 + (j % 6)),
        )
        dummy.rotation.set(a * j, a * 2, a * row)
        dummy.updateMatrix()
        blocks.setMatrixAt(i * 18 + j, dummy.matrix)
        blocks.setColorAt(i * 18 + j, paint.setHex([0x324252, 0xe35816, 0xd7d7c9][row]))
      }
    })
    blocks.instanceColor!.needsUpdate = true
    rig.position.set(t.x, t.y + 1.45, t.z)
    rig.rotation.set(t.pitch, t.yaw, t.roll, 'YXZ')
    frame.position.y = -1.45
    cab.position.y = t.bounce
    shade.position.set(t.x, 0.035, t.z)
    shade.rotation.z = t.yaw
    shade.material.opacity = 1 / (1 + t.y * 0.35)
    tireList.forEach((g, i) => g.rotation.set(-t.angle, i < 2 ? t.steer * 0.4 : 0, 0, 'YXZ'))
    cops.forEach((c, i) => {
      const { g, flash } = units[i]
      const r = c.ram && c.down > 3.7 ? 5 - c.down : 0
      g.visible = c.on || r > 0
      g.position.set(c.x + 6 * r * c.side, Math.max(0, 10 * r - 8 * r * r), c.z)
      g.rotation.set(0, c.yaw, r * 5)
      dummy.position.set(c.x, 0.028, c.z)
      dummy.rotation.set(0, c.yaw + Math.PI / 2, 0)
      dummy.scale.setScalar(g.visible ? 1.3 : 0)
      dummy.updateMatrix()
      shadows.setMatrixAt(cars.length + i, dummy.matrix)
      flash.material = Math.sin(t.angle * 1.2 + performance.now() * 0.012) > 0 ? red : blue
    })
    if (t.shock > lastShock && t.shock > 0.45) {
      for (const p of sparks)
        Object.assign(p, {
          x: t.x,
          y: 0.68,
          z: t.z,
          vx: Math.random() * 17 - 8,
          vy: Math.random() * 10,
          vz: Math.random() * 17 - 8,
        })
    }
    lastShock = t.shock
    fragments.count = 0
    for (const p of sparks)
      if (p.y > 0) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
        p.vy -= 20 * dt
        dummy.position.set(p.x, p.y, p.z)
        dummy.scale.set(0.05, 0.07, 0.23)
        dummy.rotation.set(p.vy, p.vx, p.vz)
        dummy.updateMatrix()
        fragments.setMatrixAt(fragments.count++, dummy.matrix)
      }
    for (const m of [blocks, shells, roofs, wheels, hubs, shadows, fragments])
      m.instanceMatrix.needsUpdate = true
    const back = view % 2 ? 18 : 11,
      angle = t.yaw,
      shake = reduced.matches ? 0 : t.shock * 0.19 * Math.sin(t.angle * 3)
    const orbit = reduced.matches ? 0 : Math.min(1, t.y / 5) * 0.82
    cam.position.set(
      t.x + back * Math.sin(angle + orbit),
      5.8 + t.y * 0.8 + shake + (view % 2 ? 5 : 0),
      t.z + back * Math.cos(angle + orbit),
    )
    cam.position.x = T.MathUtils.clamp(cam.position.x, -width - 1, width + 1)
    cam.position.z = T.MathUtils.clamp(cam.position.z, -length - 1, length + 1)
    if (cam.position.distanceTo(rig.position) < 8) cam.position.y += 5
    cam.lookAt(t.x - Math.sin(angle) * 6, 1.35 + t.y * 0.89, t.z - Math.cos(angle) * 6)
    cam.aspect = innerWidth / innerHeight
    cam.fov = 59 + Math.abs(t.v) * 0.16
    cam.updateProjectionMatrix()
    renderer.setRenderTarget(null)
    renderer.render(arena, cam)
  }
}
