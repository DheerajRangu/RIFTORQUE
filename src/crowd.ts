import { walker, react, carPath, sweep } from './sidewalk'
import { commute, streetActivity } from './local-life'
import { crossingTime } from './signals'
import { inArcade, localTime, rushHour } from './metro-map'
import { lane } from './blocks'
import { mobile } from './mobile'
import { failures } from './collapse'
import * as T from 'three'
import { glow } from './car'
import { climate } from './climate'

// Use one extra near-field batch for facial features and tailoring.
export function crowd(scene: T.Scene) {
  const capacity = mobile ? 80 : 144
  const mat = new T.MeshStandardMaterial({ roughness: 0.86 })
  const soft = new T.InstancedMesh(
    new T.SphereGeometry(0.5, mobile ? 6 : 9, mobile ? 4 : 7),
    mat,
    capacity * 16,
  )
  const joints = new T.InstancedMesh(
    new T.CylinderGeometry(0.48, 0.37, 1, mobile ? 5 : 8),
    mat,
    capacity * 10,
  )
  const shades = new T.InstancedMesh(
    new T.LatheGeometry(
      [
        new T.Vector2(0.62, 0),
        new T.Vector2(0.43, 0.142),
        new T.Vector2(0.13, 0.215),
        new T.Vector2(0.002, 0.23),
      ],
      10,
    ),
    new T.MeshStandardMaterial({ roughness: 0.39, side: T.DoubleSide, flatShading: true }),
    capacity,
  )
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: glow, transparent: true, color: 0x000000, depthWrite: false }),
    capacity,
  )
  const accents = new T.InstancedMesh(new T.BoxGeometry(), mat, capacity * 18)
  const pools = [soft, joints, shades, shadows, accents]
  for (const m of pools) {
    m.frustumCulled = false
    scene.add(m)
  }
  const node = new T.Object3D(),
    basis = new T.Object3D(),
    world = new T.Matrix4(),
    color = new T.Color()
  function item(
    pool: T.InstancedMesh,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
  ) {
    node.position.set(x, y, z)
    node.scale.set(w, h, d)
    node.rotation.set(rx, 0, rz)
    node.updateMatrix()
    const k = pool.count++
    pool.setMatrixAt(k, world.multiplyMatrices(basis.matrix, node.matrix))
    pool.setColorAt(k, color.setHex(tint))
  }
  // Each segment ends at the same joint as the next one, including
  // during the rapid switch from a walking swing to a braced landing.
  function arm(
    tint: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    width: number,
  ) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az
    const yz = Math.hypot(dy, dz)
    item(
      joints,
      tint,
      (ax + bx) / 2,
      (ay + by) / 2,
      (az + bz) / 2,
      width,
      Math.hypot(dx, yz) + 0.032,
      width,
      -Math.atan2(dz, dy),
      Math.atan2(dx, yz),
    )
  }
  const clothes = [
    0xd79446, 0x33435b, 0x943641, 0x447571, 0x4d495c, 0xaf997e, 0x344558, 0x425260, 0x435b81, 0x262531,
    0xda7657,
  ]
  const skin = [0xb36a45, 0xecaf84, 0x885239, 0xf5c198, 0x643b2d, 0xca8764, 0xbb734d]
  const denim = [0x252c3b, 0x22202b, 0x313f5b, 0x50463e, 0x3b353d]
  const hair = [0x251711, 0x19141b, 0x513527, 0x252126, 0xa37244]
  const walkers = Array.from({ length: 144 }, walker)
  const path = carPath()
  let distance = 0
  const clocks = new Float64Array(64),
    awning = new Float32Array(64)
  function reset() {
    for (const w of walkers) Object.assign(w, walker())
    distance = 0
    clocks.fill(0)
    awning.fill(0)
  }
  function update(dt: number, eye: T.Vector3, yaw: number, closed: boolean, interactive: boolean) {
    sweep(path, eye, yaw, dt, interactive)
    let hit = 0
    const wet = climate.precipitation.value
    distance += dt * (1 + wet * 0.31)
    const danger = [...failures.values()].filter(
      (f) => Math.hypot(f.site.x - eye.x, f.site.z - eye.z) < 145,
    )
    for (const m of pools) m.count = 0
    const hour = localTime.hour
    const busy = rushHour(hour)
    const crossing = Math.abs(eye.x) < 110 && Math.abs(eye.z) < 110
    const count = !interactive
      ? 0
      : crossing
        ? mobile
          ? 32
          : busy
            ? 80
            : 48
        : inArcade(eye.x, eye.z)
          ? 14
          : 0
    const phase = crossingTime()
    for (let i = 0; !closed && i < 64 + count; i++) {
      if (mobile && i < 64 && i % 8 >= 4) continue
      const extra = i >= 64
      const activity = extra ? 'walk' : streetActivity(i, hour, wet)
      const runner = activity === 'jog'
      const linger = activity === 'eat' || activity === 'shelter' || activity === 'shop'
      if (!extra) clocks[i] += dt * (runner ? 2.9 : 1.04 + (i % 7) * 0.077) * (1 + wet * 0.29)
      if (!extra && (hour < 5 || hour >= 23) && i % 3 === 0 && !Number.isFinite(walkers[i].elapsed))
        continue
      const crossingHere = extra && crossing
      const shop = extra && !crossing
      if (!extra && inArcade(eye.x, eye.z)) continue
      const horizontal = extra ? crossingHere && i % 4 < 2 : i >= 32,
        sign = i % 2 ? 1 : -1
      const axis = horizontal ? eye.x : eye.z,
        across = horizontal ? eye.z : eye.x
      const w = walkers[i]
      // Alternate pairs cover consecutive 160 m blocks. Recycle the far
      // pair, keeping the closest people in place through intersections.
      const road = crossingHere ? 0 : shop ? -240 : Math.round(across / 160) * 160
      const origin = i % 4 < 2 ? 80 : -80
      const block = crossingHere ? 0 : shop ? 880 : Math.round((axis - origin) / 320) * 320 + origin
      if (w.road !== road || w.block !== block) {
        if (!Number.isFinite(w.elapsed) || Math.hypot(w.x - eye.x, w.z - eye.z) > 90) {
          Object.assign(w, walker())
          w.block = block
          w.road = road
        }
      }
      let sidewalk = w.road + sign * (12.05 + (i % 3) * 0.88)
      const time = distance * (1.04 + (i % 7) * 0.077)
      const cycle = ((extra ? time : clocks[i]) + i * 34.73) % 264
      let street = w.block - 58 + commute(cycle)
      let waiting = false,
        faceAngle = 0
      if (!extra) {
        const atShop = (cycle >= 116 && cycle < 132) || cycle >= 248
        waiting = atShop && linger
        if (atShop && !linger) clocks[i] += (cycle < 132 ? 132 : 264) - cycle
        awning[i] = T.MathUtils.damp(awning[i], waiting ? 1 : 0, 2.7, dt)
        sidewalk += sign * (15.34 - Math.abs(sidewalk - w.road)) * awning[i]
      }
      if (shop) {
        sidewalk = -240 + sign * 3.37
        street = 880 + 61 - Math.abs(122 - ((time + i * 22.7) % 244))
        faceAngle = (time + i * 22.7) % 244 < 122 ? 0 : Math.PI
      }
      if (crossingHere) {
        const diagonal = i % 8 >= 4
        const row = Math.floor((i - 64) / 8)
        const flow = row % 2 ? 1 : -1
        const start = 1 + Math.floor(row / 2) * 0.76
        const u = T.MathUtils.clamp((phase - start) / (diagonal ? 16 : 14), 0, 1)
        waiting = u === 0 || u === 1
        const reach = 13 + Math.floor(row / 2) * 0.76
        street = (u * 2 - 1) * reach * flow
        sidewalk = diagonal
          ? street * sign + flow * 0.66 + (horizontal ? 0.43 : -0.43)
          : sign * (11.76 + 0.52 * flow + 0.31 * Math.sin(i))
        faceAngle = Math.atan2(
          horizontal ? flow : diagonal ? sign * flow : 0,
          horizontal ? (diagonal ? sign * flow : 0) : flow,
        )
      }
      let running = 0,
        lean = 0
      let nearest = 52
      for (const { site } of danger) {
        const d = street - (horizontal ? site.x : site.z)
        const gap = Math.hypot(d, sidewalk - (horizontal ? site.z : site.x))
        if (gap >= nearest) continue
        nearest = gap
        running = Math.sign(d) || 1
      }
      if (!Number.isFinite(w.elapsed)) {
        if (running) w.along = T.MathUtils.clamp(w.along + dt * running * 5.8, -30, 30)
        else if (!w.dodge) w.along = T.MathUtils.damp(w.along, 0, 0.27, dt)
        if (!w.dodge) w.across = T.MathUtils.damp(w.across, 0, 1.07, dt)
        w.across = T.MathUtils.clamp(w.across, -15.8 - sidewalk + w.road, 15.8 - sidewalk + w.road)
      }
      const height = 0.91 + (i % 7) * 0.023
      const strike = react(w, path, dt, horizontal, street, sidewalk, 1.74 * height + 0.2)
      const { x, z, fallen, flinch } = w
      if (
        x > 639 ||
        Math.abs(z) > 1984 ||
        Math.abs(x) > 1984 ||
        (x - eye.x) ** 2 + (z - eye.z) ** 2 + eye.y ** 2 > (mobile ? 85 : 112) ** 2
      )
        continue
      hit = Math.max(hit, strike)
      running = w.dodge || running
      if (running) lean = 0.24
      waiting &&= !running
      const eating = waiting && activity === 'eat'
      if (runner) lean += 0.09
      const theta = time * (runner ? 8.1 : 4.53) + i + Math.abs(w.along) * 1.4
      const step = (waiting ? 0 : Math.sin(theta)) * (1 - flinch) + flinch * 0.44
      const bearing =
        (horizontal ? Math.PI / 2 : 0) + ((running ? running < 0 : cycle > 116) ? Math.PI : 0)
      const yaw = flinch
        ? w.yaw
        : extra
          ? faceAngle
          : waiting
            ? horizontal
              ? sign > 0
                ? 0
                : Math.PI
              : (sign * Math.PI) / 2
            : bearing
      basis.scale.setScalar(height)
      const ground = shop
        ? 0
        : 0.25 * T.MathUtils.smoothstep(Math.min(Math.abs(lane(x)), Math.abs(lane(z))), 10.7, 11.3)
      basis.position.set(x, ground + 0.014, z)
      basis.rotation.set(0, yaw, 0, 'YXZ')
      basis.updateMatrix()
      item(shadows, 0xffffff, 0, 0.009, 0, 1.42, 1.9, 1, -Math.PI / 2)
      const tilt = fallen * 1.51 + lean * (1 - flinch)
      // Rotate around the hips and keep the body above the pavement.
      const shift = 0.88 * height * Math.sin(tilt)
      basis.position.set(
        x - shift * Math.sin(yaw),
        ground + w.hop + 0.152 * fallen,
        z - shift * Math.cos(yaw),
      )
      basis.rotation.set(tilt, yaw, flinch * 0.09, 'YXZ')
      basis.updateMatrix()
      const y = 0.9 + Math.abs(step) * 0.038,
        shirt = clothes[i % 11],
        face = skin[(i * 5) % 7],
        pants = denim[i % 5],
        locks = hair[(i * 3) % 5]
      const umbrella = !waiting && !w.cooldown && wet > 0.16 + (i % 6) * 0.052 && i % 7 !== 1
      item(joints, shirt, 0, y + 0.24, 0.014, 0.45, 0.59, 0.285, 0.06)
      item(soft, shirt, 0, y + 0.47, 0.025, 0.497, 0.214, 0.305)
      item(soft, pants, 0, y - 0.004, 0, 0.362, 0.227, 0.26)
      if (i % 3 === 2) item(soft, 0x35323a, 0, y + 0.31, -0.18, 0.36, 0.472, 0.22, 0.1)
      item(soft, face, 0, y + 0.567, 0.043, 0.124, 0.175, 0.127)
      item(soft, face, 0, y + 0.705, 0.063, 0.186, 0.246, 0.205, 0.09)
      item(soft, locks, 0, y + 0.768, 0.034, 0.215, 0.175, 0.222)
      item(soft, locks, 0, y + 0.703, -0.018, 0.197, i % 3 === 0 ? 0.39 : 0.188, 0.128)
      item(soft, face, 0, y + 0.69, 0.165, 0.039, 0.054, 0.032)
      if ((x - eye.x) ** 2 + (z - eye.z) ** 2 < 34 ** 2) {
        for (const k of [-1, 1]) {
          item(accents, 0x322a2b, k * 0.037, y + 0.715, 0.156, 0.029, 0.011, 0.013)
          item(accents, locks, k * 0.038, y + 0.736, 0.151, 0.047, 0.009, 0.012, 0, k * 0.11)
          item(accents, face, k * 0.091, y + 0.694, 0.052, 0.021, 0.049, 0.032)
          item(
            accents,
            i % 2 ? 0xdcd2c0 : 0x33303a,
            k * 0.057,
            y + 0.492,
            0.138,
            0.059,
            0.128,
            0.031,
            0.04,
            k * 0.45,
          )
          if (i % 3 === 2)
            item(accents, 0x31313a, k * 0.139, y + 0.312, 0.123, 0.041, 0.395, 0.034, 0.016, -k * 0.12)
          if (i % 5 === 1) item(accents, 0x212636, k * 0.041, y + 0.712, 0.169, 0.073, 0.048, 0.014)
        }
        item(accents, 0x854e43, 0, y + 0.663, 0.155, 0.045, 0.009, 0.01)
        item(accents, 0x31282a, 0, y + 0.037, 0, 0.355, 0.051, 0.249)
        item(accents, 0x978569, 0, y + 0.037, 0.127, 0.064, 0.033, 0.009)
        item(accents, 0x443934, 0, y + 0.259, 0.145, 0.012, 0.373, 0.015, 0.06)
        if (i % 5 === 1) item(accents, 0x282028, 0, y + 0.717, 0.171, 0.026, 0.009, 0.011)
      }
      if (umbrella) {
        item(joints, 0x655f5c, 0.159, y + 0.696, 0.254, 0.019, 0.993, 0.019)
        item(
          shades,
          clothes[(i * 7 + 3) % 11],
          0.159,
          y + 1.015,
          0.213,
          1,
          1,
          1,
          0.048,
          0.054 * Math.sin(theta * 0.5),
        )
      }
      for (const side of [-1, 1]) {
        const s = step * side,
          ankle = 0.34 * s * (1 - fallen) - 0.095 * fallen,
          lift =
            (waiting ? 0 : Math.max(0, side * Math.cos(theta))) * (runner ? 0.236 : 0.137) * (1 - flinch)
        const knee = ankle * 0.5 + 0.058 + lift * 0.6
        item(
          joints,
          pants,
          side * 0.103,
          y - 0.202,
          knee / 2,
          0.165,
          0.47,
          0.176,
          -Math.atan2(knee, 0.425),
        )
        item(
          joints,
          pants,
          side * 0.103,
          (y - 0.41 + 0.105 + lift) / 2,
          (ankle + knee) / 2,
          0.132,
          0.435,
          0.147,
          Math.atan2(knee - ankle, 0.4),
        )
        item(
          soft,
          i % 4 === 0 ? 0xbac0bc : 0x1c1c23,
          side * 0.103,
          0.066 + lift,
          ankle + 0.046,
          0.134,
          0.113,
          0.288,
          -lift * 2,
        )
        if (eating && side === 1 && !flinch) {
          const sip = 0.5 + 0.5 * Math.sin(time * 1.35)
          arm(shirt, 0.207, y + 0.465, 0.02, 0.257, y + 0.18, 0.111, 0.136)
          arm(shirt, 0.257, y + 0.18, 0.111, 0.122, y + 0.29 + 0.255 * sip, 0.27, 0.105)
          item(soft, face, 0.12, y + 0.29 + 0.255 * sip, 0.287, 0.102, 0.121, 0.095)
          item(joints, 0xffe9bd, 0.06, y + 0.32 + 0.255 * sip, 0.275, 0.096, 0.142, 0.1)
          continue
        }
        if (flinch > 0) {
          const ex = side * (0.246 + 0.19 * flinch)
          const ey = y + 0.18 + 0.12 * flinch
          const ez = -0.128 * s * (1 - fallen) + 0.12 * flinch - 0.035 * fallen
          const hx = side * (0.246 + 0.36 * flinch)
          const hy = y - 0.077 + 0.3 * flinch
          const hz = ez + 0.087 - 0.11 * s * (1 - fallen) - 0.054 * fallen
          arm(shirt, side * 0.207, y + 0.465, 0.02, ex, ey, ez, 0.136)
          arm(shirt, ex, ey, ez, hx, hy, hz, 0.115)
          item(soft, face, hx, hy, hz, 0.095, 0.126, 0.094)
          continue
        }
        const hold = side === 1 && umbrella,
          elbow = hold ? 0.068 : -0.128 * s
        item(
          joints,
          shirt,
          side * 0.237,
          y + 0.32,
          elbow * 0.5,
          0.128,
          0.32,
          0.14,
          -Math.atan2(elbow, 0.31),
          side * 0.076,
        )
        const wrist = hold ? 0.254 : elbow + 0.087 - 0.11 * s
        item(
          joints,
          shirt,
          side * 0.246,
          y + (hold ? 0.205 : 0.061),
          (elbow + wrist) * 0.5,
          0.101,
          hold ? 0.231 : 0.287,
          0.119,
          hold ? 1.27 : -Math.atan2(wrist - elbow, 0.26),
          hold ? 0.39 : 0,
        )
        item(
          soft,
          face,
          hold ? 0.184 : side * 0.245,
          y + (hold ? 0.245 : -0.077),
          wrist,
          0.095,
          0.126,
          0.094,
        )
      }
    }
    for (const m of pools) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.visible = m.count > 0
    }
    return hit
  }
  return { reset, update, start: path.start }
}
