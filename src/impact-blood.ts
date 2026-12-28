import * as T from 'three'

// Fixed-size rings. A new contact recycles the oldest effects, with no
// per-drop geometry or texture allocation, even during a pile-up.
export function impactBlood(scene: T.Scene, mobile: boolean, ground: (x: number, z: number) => number) {
  const capacity = mobile ? 112 : 256,
    limit = mobile ? 156 : 360
  const flying = Array.from({ length: capacity }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    r: 0,
    inside: false,
    coarse: false,
  }))
  const marks = Array.from({ length: limit }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    width: 0,
    yaw: 0,
    age: 0,
    life: 0,
    spread: 0,
    seed: 0,
  }))
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.29 }),
    capacity,
  )
  // Asymmetric lobes and a ragged outer edge. Rotate the same shape for
  // individual spatters, broad landing pools and streaks along a slide.
  const shape = new T.PlaneGeometry()
  const state = new T.InstancedBufferAttribute(new Float32Array(limit * 2), 2)
  shape.setAttribute('stain', state)
  const film = new T.MeshStandardMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    roughness: 0.31,
  })
  film.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec2 stain; varying vec4 stainST;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
  #include <begin_vertex>
  stainST=vec4(position.xy*2.,stain);`,
      )
    s.fragmentShader =
      'varying vec4 stainST;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
  #include <color_fragment>
  vec2 spot=stainST.xy;
  float rimAngle=atan(spot.y,spot.x+.00001);
  float rimRad=.79+.098*sin(5.*rimAngle+stainST.w)+.053*sin(9.*rimAngle-stainST.w)+.038*sin(16.*rimAngle);
  float edge=length(spot)/rimRad;
  diffuseColor.a*=stainST.z*(1.-smoothstep(.89,1.,edge));
  if(diffuseColor.a<.015)discard;
  diffuseColor.rgb*=.73+.33*smoothstep(.28,.84,edge);`,
      )
  }
  const prints = new T.InstancedMesh(shape, film, limit)
  spray.name = 'Impact droplets'
  prints.name = 'Impact stains'
  const matrix = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    v = new T.Vector3(),
    color = new T.Color()
  const fresh = new T.Color(0xb51713),
    deep = new T.Color(0x660809),
    dry = new T.Color(0x381417)
  for (const m of [spray, prints]) {
    m.count = 0
    m.visible = false
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.setColorAt(0, deep)
    scene.add(m)
  }
  let cursor = 0,
    ink = 0,
    active = false
  function mark(
    x: number,
    z: number,
    inside: boolean,
    r: number,
    ratio: number,
    yaw: number,
    pool: boolean,
  ) {
    const m = marks[ink]
    ink = (ink + 1) % limit
    m.x = x
    m.z = z
    m.y = (inside ? 0 : ground(x, z)) + 0.009
    m.active = true
    m.age = 0
    m.seed = Math.random() * 6.28
    m.yaw = yaw
    m.width = r
    m.size = r * ratio
    m.spread = pool ? 1.8 : 0.1
    m.life = pool ? 27 : 8 + Math.random() * 9
    active = true
  }
  function burst(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    force: number,
    inside: boolean,
    landing = false,
  ) {
    if (force <= 0) return
    active = true
    const yaw = Math.atan2(vx, vz)
    const count = Math.ceil((mobile ? 25 : 46) * (0.24 + force) * (landing ? 0.64 : 1))
    for (let i = 0; i < count; i++) {
      const p = flying[cursor]
      cursor = (cursor + 1) % capacity
      const angle = yaw + (Math.random() - 0.5) * (landing ? 5.3 : 2.7) + (i % 6 === 0 ? Math.PI : 0)
      const speed = (0.28 + Math.random()) * (landing ? 2.5 : 1.75 + force * 3.7)
      p.active = true
      p.inside = inside
      p.coarse = force > 0.65 && i % 7 === 0
      p.x = x
      p.y = y
      p.z = z
      p.vx = Math.sin(angle) * speed
      p.vz = Math.cos(angle) * speed
      p.vy = landing ? 0.38 + Math.random() * 1.45 : (Math.random() * 4.2 - 0.82) * (0.64 + 0.6 * force)
      p.r = (p.coarse ? 0.034 : 0.008 + Math.random() * 0.016) * (0.65 + 0.58 * force)
    }
    if (landing) {
      mark(x, z, inside, 0.23 + force * 0.5, 1.19, yaw, true)
      const skid = Math.min(0.72, Math.hypot(vx, vz) / 7.4)
      if (skid > 0.16)
        mark(
          x + 0.5 * skid * Math.sin(yaw),
          z + 0.5 * skid * Math.cos(yaw),
          inside,
          0.14,
          skid * 9,
          yaw,
          false,
        )
    }
  }
  function clear() {
    for (const p of flying) p.active = false
    for (const m of marks) m.active = false
    for (const m of [spray, prints]) {
      m.visible = false
      m.count = 0
    }
    cursor = ink = 0
    active = false
  }
  function tick(dt: number, rain: number) {
    if (!active) return
    spray.count = prints.count = 0
    const drag = Math.exp(-1.24 * dt),
      travel = (1 - drag) / 1.24
    for (const p of flying) {
      if (!p.active) continue
      p.x += p.vx * travel
      p.z += p.vz * travel
      p.vx *= drag
      p.vz *= drag
      p.y += (p.vy - 4.905 * dt) * dt
      p.vy -= 9.81 * dt
      const level = p.inside ? 0 : ground(p.x, p.z)
      if (p.y <= level + 0.007) {
        p.active = false
        mark(
          p.x,
          p.z,
          p.inside,
          p.r * (p.coarse ? 4.1 : 2.65),
          1 + Math.min(2, Math.hypot(p.vx, p.vz) * 0.38),
          Math.atan2(p.vx, p.vz),
          false,
        )
        continue
      }
      v.set(p.vx, p.vy, p.vz)
      matrix.position.set(p.x, p.y, p.z)
      matrix.scale.set(p.r, p.r * (1.2 + Math.min(3, v.length() * 0.57)), p.r)
      matrix.quaternion.setFromUnitVectors(up, v.normalize())
      matrix.updateMatrix()
      spray.setMatrixAt(spray.count, matrix.matrix)
      spray.setColorAt(spray.count++, p.coarse ? deep : fresh)
    }
    for (const m of marks) {
      if (!m.active) continue
      m.age += dt * (1 + rain * 2.6)
      const t = m.age / m.life
      if (t >= 1) {
        m.active = false
        continue
      }
      const size = 0.33 + 0.67 * T.MathUtils.smoothstep(m.age, 0, m.spread)
      matrix.position.set(m.x, m.y, m.z)
      matrix.scale.set(m.width * size, m.size * size, 1)
      matrix.rotation.set(-Math.PI / 2, m.yaw, 0, 'YXZ')
      matrix.updateMatrix()
      prints.setMatrixAt(prints.count, matrix.matrix)
      state.setXY(prints.count, 0.94 * (1 - T.MathUtils.smoothstep(t, 0.58, 1)), m.seed)
      prints.setColorAt(
        prints.count++,
        color
          .copy(fresh)
          .lerp(deep, Math.min(1, t * 4))
          .lerp(dry, t),
      )
    }
    for (const m of [spray, prints]) {
      m.visible = m.count > 0
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      m.instanceColor!.needsUpdate = true
    }
    if (prints.count) state.needsUpdate = true
    active = !!(prints.count + spray.count)
  }
  return { burst, tick, clear }
}
