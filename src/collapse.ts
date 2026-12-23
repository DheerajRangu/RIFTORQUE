import { towersMap } from './surfaces'
import { mobile } from './mobile'
// A staged failure of floor plates, columns and cladding. Keep structural motion
// deterministic so the same wreckage can be reconstructed when the player returns.
import * as T from 'three'
import type { Site } from './demolition'
import { canvas, texture } from './car'

export const skins = new Map<string, { map: T.Texture; repeat: number }>()
export const surface = { rumble: 0, shock: 0 }
const clamp = T.MathUtils.clamp
const tau = Math.PI * 2
const hash = (k: number) => {
  const x = Math.sin(k * 58.713 + 6.24) * 87431.773
  return x - Math.floor(x)
}
export type Failure = {
  site: Site
  origin: T.Vector3
  start: number
  nx: number
  nz: number
  duration: number
  stage: number
  vented: number
  landed: number
}
export const failures = new Map<string, Failure>()
export function fail(s: Site, origin: T.Vector3, clock: number) {
  const x = origin.x - s.x,
    z = origin.z - s.z,
    length = Math.hypot(x, z) || 1
  const start = clock + 0.07 + hash(s.x + 13 * s.z) * 0.17
  failures.set(s.id, {
    site: s,
    origin: origin.clone(),
    start,
    nx: x / length,
    nz: z / length,
    duration: Math.sqrt((s.h + 2) / (s.kind === 'tower' ? 3.65 : 4.905)) + 1.5,
    stage: -1,
    landed: 0,
    vented: -1,
  })
}
// Broken concrete has chipped corners and aggregate. Vertices shared by adjacent
// faces must be offset identically, including at the texture seams.
export function fracturedBlock() {
  const geo = new T.BoxGeometry(1, 1, 1, 3, 1, 3)
  const v = geo.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i),
      k = x * 43 + y * 9 + z * 14
    v.setXYZ(
      i,
      x + (hash(k) - 0.5) * 0.165,
      y + (hash(k + 1) - 0.5) * 0.28,
      z + (hash(k + 2) - 0.5) * 0.16,
    )
  }
  geo.computeVertexNormals()
  return geo
}
const cement = [0x817d73, 0xa2a19c, 0x636570, 0x59585b, 0x93938c]
const steel = [0x2c2f3d, 0x543931, 0x716259]
type Spawn = (p: T.Vector3, nx: number, nz: number, scale: number) => void
// Stippled dust and a contact shadow anchor each pile to the wet pavement.
function ashMap() {
  const c = canvas(512, 512)
  const shade = c.createRadialGradient(256, 256, 5, 256, 256, 253)
  shade.addColorStop(0, '#100e0dff')
  shade.addColorStop(0.45, '#171617db')
  shade.addColorStop(0.74, '#3735398c')
  shade.addColorStop(1, '#433e3500')
  c.fillStyle = shade
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 6100; i++) {
    const r = hash(i + 50) ** 0.7 * 248,
      a = hash(i + 6) * tau
    const x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r
    const w = 0.45 + hash(i + 53) ** 5 * 8
    c.fillStyle = ['#0b0b0fbd', '#4d464090', '#817974b5', '#241f22b8', '#131316e6'][i % 5]
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w, y + w * 0.4)
    c.lineTo(x - w * 0.4, y + hash(i + 9) * 9)
    c.fill()
  }
  return texture(c)
}
function brokenConcrete() {
  const m = new T.MeshStandardMaterial({ roughness: 0.94 })
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 aggregate;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      aggregate=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`,
      )
    s.fragmentShader =
      `varying vec3 aggregate;
      float grit(vec3 q){
        vec3 v=fract(floor(q)*vec3(.1031,.103,.0973));
        v+=dot(v,v.zyx+33.33);
        return fract((v.x+v.y)*v.z);
      }
    ` +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      vec3 q=aggregate;
      float large=grit(q*2.2);
      float chips=grit(q*14.);
      float fine=grit(q*57.);
      diffuseColor.rgb*=.34+.23*large+.31*chips+.36*fine;
      diffuseColor.rgb*=.53+.47*max(0.,dot(normal,viewMatrix[1].xyz));`,
      )
  }
  return m
}
export function structuralEffects(scene: T.Scene) {
  const tmp = new T.Object3D(),
    color = new T.Color(),
    point = new T.Vector3()
  const pools: T.InstancedMesh[] = []
  function pool(g: T.BufferGeometry, m: T.Material, count: number) {
    const mesh = new T.InstancedMesh(g, m, count)
    mesh.frustumCulled = false
    mesh.count = 0
    if (mobile) mesh.setColorAt(0, color)
    scene.add(mesh)
    pools.push(mesh)
    return mesh
  }
  const concrete = brokenConcrete()
  const plates = pool(fracturedBlock(), concrete, 1750)
  const beams = pool(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ metalness: 0.52, roughness: 0.74 }),
    2400,
  )
  const chips = pool(new T.DodecahedronGeometry(0.6, 0), concrete, 3000)
  const shade = pool(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: ashMap(),
      color: '#ffffff',
      transparent: true,
      opacity: 0.97,
      depthWrite: false,
    }),
    640,
  )
  shade.renderOrder = -2
  const cladding = new Map<T.Texture, T.InstancedMesh>()
  function panes(map: T.Texture) {
    const existing = cladding.get(map)
    if (existing) return existing
    // Assign the precompiled cladding pool to the first damaged building.
    const ready = cladding.get(towersMap)
    if (ready) {
      cladding.delete(towersMap)
      const material = ready.material as T.MeshBasicMaterial
      material.map = map
      cladding.set(map, ready)
      return ready
    }
    const geo = new T.PlaneGeometry()
    geo.setAttribute('crop', new T.InstancedBufferAttribute(new Float32Array(2600 * 4), 4))
    const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
    mat.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute vec4 crop; varying vec2 broken;\n' +
        s.vertexShader.replace(
          '#include <uv_vertex>',
          `
        #include <uv_vertex>
        broken=uv;vMapUv=(mapTransform*vec3(crop.xy+uv*crop.zw,1.)).xy;`,
        )
      s.fragmentShader =
        'varying vec2 broken;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        float crack=sin(broken.x*17.)*.086+sin(broken.x*42.)*.04;
        float damage=smoothstep(.24,.83,1.-vColor.r);
        float gap=min(broken.y,1.-broken.y);
        if(gap<damage*(.23+crack)+damage*max(0.,.24-broken.x))discard;
        if(gap<.025||broken.x<.013)diffuseColor.rgb*=.35;
        if(vColor.r<.82){
          float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.87,1.)*min(lum,.11),.66);
        }
        if(!gl_FrontFacing)diffuseColor.rgb=vec3(.18,.19,.2);`,
        )
    }
    const mesh = pool(geo, mat, 2600)
    cladding.set(map, mesh)
    return mesh
  }
  if (mobile) panes(towersMap)
  const lean = new T.Matrix4(),
    pivot = new T.Matrix4(),
    axis = new T.Vector3()
  let tilting = false
  function put(
    m: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx: number,
    ry: number,
    rz: number,
    tint: number,
  ) {
    if (m.count >= m.instanceMatrix.count) return
    tmp.position.set(x, y, z)
    tmp.rotation.set(rx, ry, rz, 'YXZ')
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    if (tilting) tmp.matrix.premultiply(lean)
    m.setMatrixAt(m.count, tmp.matrix)
    m.setColorAt(m.count++, color.setHex(tint))
  }
  // Wreckage is heaped off the main drive-through lines. Leave a central route.
  function heap(s: Site, age: number, distance: number) {
    const tower = s.kind === 'tower',
      seed = s.x * 11.256 + s.z * 6.67
    const mass = tower ? clamp(s.h / 70, 0.65, 1.48) : 0.75
    const extentX = tower ? 12 : s.radius * 0.59,
      extentZ = tower ? 12 : (s.depth ?? 5) * 0.6
    for (let i = 0; i < (tower ? 4 : 6); i++) {
      const k = seed + i * 21.8
      const x = s.x + (tower ? (i % 2 ? 1 : -1) : (i % 3) - 1) * extentX + (hash(k + 24) - 0.5) * 4
      const z = s.z + (tower ? (i < 2 ? 1 : -1) : i < 3 ? 1 : -1) * extentZ + (hash(k + 15) - 0.5) * 4
      const progress = clamp((age - 0.25 - hash(k) * 0.45) / Math.sqrt(s.h / 4.9), 0, 1)
      if (!progress) continue
      const height = (0.6 + mass * (1.6 + hash(k + 1) * 2.8)) * progress
      const close = distance < 115
      put(shade, x, 0.263, z, 31, 31, 1, -Math.PI / 2, 0, k, 0xffffff)
      put(chips, x, 0.22, z, 13.4, height * 1.5, 12.7, 0, k, 0, 0x484444)
      for (let b = 0; b < 8; b++) {
        const a = b * 2.4 + k,
          r = 11.7 * hash(k + 17 * b)
        const w = (0.6 + hash(k + b * 3) * 1.8) * Math.min(1, progress * 3)
        put(
          chips,
          x + Math.sin(a) * r,
          0.24,
          z + Math.cos(a) * r,
          w * 1.5,
          w * 0.32,
          w,
          b,
          a,
          b * 0.12,
          0x454349,
        )
      }
      for (let j = 0; j < (mobile ? (close ? 15 : 6) : close ? 35 : 10); j++) {
        const b = k + 37.82 * j,
          angle = hash(b + 1) * tau
        const spread = hash(b + 2)
        const reach = (tower ? 8.8 : 6.5) * spread
        const X = x + reach * Math.cos(angle),
          Z = z + reach * Math.sin(angle)
        const scale = Math.max(0.1, Math.min(1, progress * 3))
        const y = 0.21 + height * (1 - spread) * (0.41 + 0.68 * hash(b + 3))
        if (j < 8) {
          const w = 2.5 + hash(b + 7) * 5.1
          put(
            plates,
            X,
            y,
            Z,
            w * scale,
            (0.55 + hash(b) * 1.42) * scale,
            (2.3 + hash(b + 4) * 3.6) * scale,
            hash(b + 5) - 0.48,
            angle,
            hash(b + 6) - 0.5,
            cement[j % 5],
          )
        } else {
          const r = (0.26 + hash(b + 4) ** 2 * 2.7) * scale
          put(chips, X, y, Z, r * 1.45, r, r * 1.25, b, angle, b * 2, cement[j % 5])
        }
      }
      if (!close) continue
      // A section of the structural frame remains embedded in the pile.
      if (tower) {
        const slant = (hash(k + 18) - 0.5) * 1.8
        const half = (2.9 + hash(k + 19) * 3.1) * progress
        for (const dir of [-1, 1]) {
          const b = x + dir * 3.3
          put(
            plates,
            b,
            height + half * Math.cos(slant),
            z + half * Math.sin(slant),
            0.84,
            half * 2,
            0.89,
            slant,
            0,
            0.04,
            0x6a6861,
          )
          for (let j = 0; j < 3; j++)
            put(
              beams,
              b + 0.13 * j,
              height + half * 2 * Math.cos(slant),
              z + half * 2 * Math.sin(slant),
              0.08,
              1.7 + hash(k + j),
              0.08,
              slant + 0.27 * j,
              0.1,
              j * 0.23 - 0.4,
              steel[j],
            )
        }
        put(
          plates,
          x,
          height + half * 1.63 * Math.cos(slant),
          z + half * 1.63 * Math.sin(slant),
          8.2,
          0.82,
          1.5,
          slant,
          0.04,
          0.03,
          0x736b66,
        )
      }
      // Snapped reinforced column with exposed, bent steel bars.
      const post = height * (1.3 + hash(k + 13))
      put(plates, x, post / 2, z, 1.45, post, 1.4, 0.05, 0, 0.04, 0x726f6a)
      for (let j = 0; j < 5; j++) {
        const a = j * 1.25,
          r = 1 + hash(k + j) * 1.8
        put(
          beams,
          x + 0.5 * Math.cos(a) - 0.04 * post,
          post + r * 0.37,
          z + 0.5 * Math.sin(a) + 0.05 * post,
          0.073,
          r,
          0.08,
          0.35 * Math.sin(a),
          0,
          0.29 * Math.cos(a),
          steel[j % 3],
        )
      }
      for (let j = 0; j < 4; j++) {
        const b = k + 7 * j
        put(
          beams,
          x + Math.cos(b) * 2.7,
          height * 0.66,
          z + Math.sin(b) * 2.7,
          0.27,
          0.38,
          8.6,
          hash(b + 1) - 0.5,
          b,
          0.25,
          steel[j % 3],
        )
      }
    }
  }
  function building(f: Failure, t: number, spawn: Spawn, power: number) {
    const { site: s, nx, nz, origin } = f
    const skin = skins.get(s.id)
    const wall = skin ? panes(skin.map) : null
    const H = s.mainHeight ?? s.h - 6
    // The intact shell rotates around the weakened foundation. Short towers
    // lean farther. Limit roof travel to keep the next block clear.
    const limit = Math.min(0.49, 32 / H)
    const time = Math.max(0, t - 0.24)
    const angle = limit * (1 - Math.exp(-time * time * 0.19))
    axis.set(nz, 0, -nx)
    if (axis.lengthSq() < 0.001) axis.set(0, 0, 1)
    axis.normalize()
    lean.makeRotationAxis(axis, angle).setPosition(s.x, 0, s.z)
    lean.multiply(pivot.makeTranslation(-s.x, 0, -s.z))
    tilting = true
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    let landed = 0
    const count = Math.max(1, Math.ceil((H - 14) / (mobile ? 8.8 : 4.4)))
    for (let floor = -3; floor < count + 2; floor++) {
      const base = floor < 0,
        cap = floor >= count
      const story = base ? 14 / 3 : cap ? (s.h - H) / 2 : (H - 14) / count
      const y0 = base ? (floor + 3) * story : cap ? H + (floor - count) * story : 14 + floor * story
      const y = y0 + story / 2
      // Send a short pressure front up the windows. Each storey vents
      // once before the slabs hit the ground, independently of frame rate.
      if (!base && !cap && floor > f.vented && t >= 0.35 + y / 67) {
        f.vented = floor
        if (power > 0.15 && (!mobile || floor % 2 === 0)) {
          const side = hash(floor + s.x) - 0.5
          const edge =
            (0.52 * Math.max(s.width ?? 32, s.bodyDepth ?? 32)) /
            Math.max(0.7, Math.abs(nx), Math.abs(nz))
          point
            .set(
              s.x + nx * edge + nz * side * 20,
              y - 3.65 * Math.max(0, t - 0.45) ** 2,
              s.z + nz * edge - nx * side * 20,
            )
            .applyMatrix4(lean)
          spawn(point, nx, nz, 0.37 + 0.26 * power)
        }
      }
      const W = base ? 42 : (s.width ?? 32) * (cap ? 0.68 : 1)
      const D = base ? 42 : (s.bodyDepth ?? 32) * (cap ? 0.68 : 1)
      for (let i = 0; i < 4; i++) {
        const sx = i % 2 ? 1 : -1,
          sz = i < 2 ? 1 : -1
        const k = s.x * 3.71 + s.z + floor * 5.88 + i * 52.17
        const facing = nx * sx + nz * sz
        const delay = base
          ? 0.27 - 0.16 * facing + 0.08 * hash(k)
          : 0.36 + 0.0028 * Math.abs(origin.y - y) + 0.12 * (1 - facing * 0.5)
        const a = Math.max(0, t - delay)
        const projection = (nx * W * sx + nz * D * sz) * 0.25
        // Stress climbs the structure, then each corner shears off at its
        // own height. Until then, adjacent storeys share one rigid transform.
        // Each floor transfers load to the next plate. Concentrate the
        // lateral kick in a short interval before the slab touches rubble.
        const gap = (y - 3.65 * a * a) * cos - projection * sin
        const shear = clamp(1 - Math.abs(gap - story * 0.75) / Math.max(3, story), 0, 1)
        const buckle =
          T.MathUtils.smoothstep(a, 0.08, 1.18) * (1 - T.MathUtils.smoothstep(gap, 3, 22 + hash(k) * 17))
        const crush = buckle * (1 - T.MathUtils.smoothstep(gap, 1, 17))
        const shift = buckle * (0.46 + hash(k + 4) * 2.95 + shear * 2.4)
        const remaining = y - 3.65 * a * a + buckle * ((hash(k + 9) - 0.56) * 3.7 - facing * 1.3)
        const x = s.x + sx * (W * 0.25 + shift) + nx * crush * 2
        const z = s.z + sz * (D * 0.25 + shift) + nz * crush * 2
        const rx = buckle * (0.68 * (hash(k + 7) - 0.5) + nz * 0.12) + crush * sz * 0.31
        const rz = buckle * (0.69 * (hash(k + 5) - 0.5) - nx * 0.12) - crush * sx * 0.36
        const height = remaining * cos - projection * sin
        if (height < 0.65 + hash(k) * 1.75 && a > 0.1) {
          landed++
          if (landed > f.landed && landed % 4 === 1) {
            // Vent dust and kick debris out where the slab meets the ground.
            point.set(x + sx * W * 0.21, 1.3, z + sz * D * 0.21).applyMatrix4(lean)
            point.y = 1.25 + hash(k) * 2.7
            spawn(point, sx * 0.7, sz * 0.7, 0.58 + Math.min(0.85, a * 0.17))
            surface.shock = Math.max(surface.shock, power * Math.min(1, a * 0.24))
          }
          continue
        }
        const top = remaining + story * 0.5
        if (i === 0)
          put(
            beams,
            s.x + nx * buckle * 0.66,
            remaining,
            s.z + nz * buckle * 0.66,
            7,
            story * 1.13,
            7,
            rx * 0.25,
            0,
            rz * 0.25,
            0x423f3c,
          )
        if (buckle < 0.35) {
          put(plates, x, top, z, W * 0.451, 0.48, D * 0.452, rx, 0, rz, 0x726c64)
          if (!base) put(beams, x, top - 0.33, z, W * 0.474, 0.31, D * 0.475, rx, 0, rz, 0x302c2b)
        } else {
          // Tear at the column lines, exposing bent girders between sections.
          for (let j = 0; j < 4; j++) {
            const dx = (j % 2 ? 1 : -1) * W * 0.125,
              dz = (j < 2 ? 1 : -1) * D * 0.125
            const q = k + j * 17.31,
              hinge = buckle * (hash(q) - 0.5)
            const drop = crush * hash(q + 1) * story
            put(
              plates,
              x + dx + hinge,
              top + dx * rz - dz * rx - drop,
              z + dz + hinge * 1.8,
              W * 0.238,
              0.48 + hash(q + 2) * 0.41,
              D * 0.238,
              rx + hinge,
              buckle * (hash(q + 3) - 0.5),
              rz - hinge,
              cement[j],
            )
          }
          put(beams, x, top - 0.6, z, W * 0.46, 0.49, 0.34, rx, buckle * 0.24, rz, steel[i % 3])
          put(beams, x, top - 0.7, z, 0.26, 0.4, D * 0.47, rx, -buckle * 0.19, rz, steel[(i + 1) % 3])
        }
        put(
          beams,
          x + sx * W * 0.211,
          remaining,
          z + sz * D * 0.211,
          0.61,
          story,
          0.6,
          rx,
          0,
          rz,
          steel[i % 3],
        )
        put(beams, x - sx * W * 0.18, remaining, z - sz * D * 0.18, 1.4, story, 1.4, rx, 0, rz, 0x373537)
        if (!wall || base) continue
        for (let side = 0; side < 2; side++) {
          const yaw = side ? (sx * Math.PI) / 2 : sz === 1 ? 0 : Math.PI
          const length = (side ? D : W) / 4
          for (let j = -1; j <= 1; j += 2) {
            const b = k + j * 1.48 + side * 0.61
            const loose = hash(b) < 0.09
            const detach = loose
              ? Math.max(0, a - 0.18 - hash(b + 4) * 1.4)
              : Math.max(0, a - Math.sqrt(Math.max(0, y - 13 - hash(b) * 15) / 3.65))
            const tilt = Math.min(1.4, detach * 1.08)
            const travel = Math.min(5.5, detach * (0.7 + hash(b + 1) * 1.9))
            const xx = x + (side ? sx * (W / 4 + travel) : (j * length) / 2)
            const zz = z + (side ? (j * length) / 2 : sz * (D / 4 + travel))
            const yy = remaining - detach * detach * 3.1
            if (yy * cos - projection * sin < 1 || wall.count >= wall.instanceMatrix.count) continue
            const u = side ? (1 - sx * sz) / 4 : (1 + sx * sz) / 4
            const uv = wall.geometry.attributes.crop as T.InstancedBufferAttribute
            const repeat = cap ? 1 : skin!.repeat
            const v = cap ? (floor - count) * 0.5 : ((y0 / H) * repeat) % 1
            uv.setXYZW(
              wall.count,
              u + (j * (side ? -sx : sz) > 0 ? 0.25 : 0),
              v,
              0.25,
              cap ? 0.5 : (story * repeat) / H,
            )
            put(
              wall,
              xx,
              yy,
              zz,
              length * 0.998,
              story,
              1,
              tilt * (hash(b + 4) - 0.45) * 2 + rx,
              yaw + tilt * (hash(b + 3) - 0.5),
              rz + tilt * (hash(b + 2) - 0.5) * 1.6,
              detach > 0.35
                ? 0x92959b
                : a > 0.1 + y * 0.008 + hash(floor + i) * 0.25
                  ? 0xd1d5d8
                  : 0xffffff,
            )
          }
        }
      }
    }
    tilting = false
    f.landed = landed
  }
  function span(f: Failure, t: number) {
    const s = f.site,
      long = s.radius > 24
    const n = long ? 16 : 10
    for (let i = 0; i < n; i++) {
      const k = i * 18.1 + s.z
      const x = s.x + (long ? ((i + 0.5 - n / 2) * s.radius * 2) / n : 0)
      const z = s.z + (long ? 0 : ((i + 0.5 - n / 2) * (s.depth ?? 45) * 2) / n)
      const a = Math.max(0, t - 0.008 * Math.hypot(x - f.origin.x, z - f.origin.z) - hash(k) * 0.18)
      const y = (long ? 11 : 8) - 4.905 * a * a
      if (y < 0.6) continue
      const lean = (hash(k + 1) - 0.5) * a
      put(
        plates,
        x,
        y,
        z,
        long ? 10 : 23,
        1.2,
        long ? 10 : 9,
        long ? 0 : lean,
        0,
        long ? lean : 0,
        0x878786,
      )
      put(beams, x, y - 0.79, z, long ? 10 : 22, 0.7, 1.2, 0, 0, long ? lean : 0, 0x393c48)
    }
  }
  return (clock: number, ruins: Map<string, Site>, p: T.Vector3, spawn: Spawn) => {
    for (const mesh of pools) mesh.count = 0
    surface.rumble = 0
    for (const s of ruins.values()) {
      if (s.kind === 'prop') continue
      const f = failures.get(s.id)
      const t = f ? clock - f.start : Infinity
      if (t < 0) continue
      const d = Math.hypot(s.x - p.x, s.z - p.z)
      if (f && t > f.duration) failures.delete(s.id)
      if (d > 245) continue
      if (f && t < f.duration) {
        if (s.kind === 'tower') building(f, t, spawn, clamp(1 - d / 138, 0, 1))
        else span(f, t)
        const progress = t / f.duration
        const power = clamp(1 - d / 138, 0, 1)
        surface.rumble = Math.max(surface.rumble, power * Math.sin(progress * Math.PI) ** 0.6)
        const stage = Math.floor(progress * 10)
        if (stage > f.stage) {
          f.stage = stage
          const k = s.x * 3.64 + s.z + stage * 6.2
          const angle = Math.atan2(f.nz, f.nx) + (hash(k + 2) - 0.5) * Math.min(6, stage)
          const nx = Math.cos(angle),
            nz = Math.sin(angle)
          point.set(s.x + nx * s.radius, 2.6, s.z + nz * (s.kind === 'tower' ? 21 : (s.depth ?? 5)))
          if (!stage) point.copy(f.origin)
          spawn(point, nx, nz, stage === 0 ? 1 : 0.55 + hash(k + 4) * 0.8)
          if (stage < 9 && s.kind === 'tower') {
            const height = Math.max(
              4,
              Math.min(s.h - 1, Math.min(s.h, 34 + f.origin.y + hash(k + 16) * 33) - 3.65 * t * t),
            )
            point.set(s.x + ((s.width ?? 32) * nx) / 2, height, s.z + ((s.bodyDepth ?? 32) * nz) / 2)
            spawn(point, nx, nz, 0.99)
          }
          if (s.kind !== 'tower' && (stage === 2 || stage === 5 || stage === 8))
            surface.shock = Math.max(surface.shock, power)
        }
      }
      heap(s, t, d)
    }
    for (const m of pools) {
      m.visible = m.count > 0
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      if (m.geometry.attributes.crop) m.geometry.attributes.crop.needsUpdate = true
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0, m.count * 16)
      if (m.instanceColor) {
        m.instanceColor.clearUpdateRanges()
        m.instanceColor.addUpdateRange(0, m.count * 3)
      }
    }
  }
}
