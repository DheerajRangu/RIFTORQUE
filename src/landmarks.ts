import * as T from 'three'
import { nearGate, crossing } from './boroughs'
import { garage } from './garage'
import { glow } from './car'
import { trial } from './trials'
import { expedition as e } from './league'

// One reusable set of buffers for the whole tour, including moving parts.
// The site transform is also used by the radar and collision queries.
export function landmarks(scene: T.Scene) {
  const root = new T.Group()
  scene.add(root)
  const metal = new T.MeshStandardMaterial({ metalness: 0.46, roughness: 0.42 })
  const luminous = new T.MeshBasicMaterial()
  const mist = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    depthWrite: false,
    opacity: 0.42,
    side: T.DoubleSide,
  })
  const pools: T.InstancedMesh[] = []
  const make = (geo: T.BufferGeometry, mat: T.Material = metal, capacity = 96) => {
    const mesh = new T.InstancedMesh(geo, mat, capacity)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pools.push(mesh)
    root.add(mesh)
    return mesh
  }
  const box = make(new T.BoxGeometry(), metal, 180),
    light = make(new T.BoxGeometry(), luminous, 170)
  // Three concurrent sites. Candy Circuit has two 24-piece arches per
  // site and each Ember Basin vortex carries 42 fragments.
  const cylinder = make(new T.CylinderGeometry(1, 1, 1, 16), metal, 3 * 2 * 24),
    cone = make(new T.ConeGeometry(1, 1, 12))
  const ring = make(new T.TorusGeometry(1, 0.024, 5, 44), luminous)
  const ball = make(new T.IcosahedronGeometry(1), luminous, 192),
    gem = make(new T.OctahedronGeometry(), metal, 3 * 42)
  const smoke = make(new T.PlaneGeometry(), mist, 150)
  const water = new T.InstancedMesh(
    new T.CircleGeometry(20, 64).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 }, car: { value: new T.Vector3() } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 pos;void main(){pos=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader: `varying vec3 pos; uniform float clock; uniform vec3 car;
    void main(){
      float d=length(pos.xz-car.xz);
      float wave=sin(pos.z*4.+clock*2.+sin(pos.x*3.-clock))+sin(pos.x+clock+pos.z*5.);
      float foam=pow(.5+.5*sin(d*4.-clock*8.+wave*.15),5.)*max(0.,1.-d*.16)*max(0.,1.-car.y);
      vec3 col=vec3(.07,.31,.36)+.035*wave+vec3(.52,.76,.78)*foam;
      gl_FragColor=vec4(col,.65+.12*wave);
      #include <colorspace_fragment>
    }`,
    }),
    3,
  )
  root.add(water)
  const tmp = new T.Object3D(),
    color = new T.Color()
  const white = 0xebe8dd,
    iron = 0x354057,
    teal = 0x71ffef,
    orange = 0xff9e32,
    pink = 0xff75ce
  let X = 0,
    Y = 0,
    Z = 0,
    yaw = 0,
    sin = 0,
    cos = 1
  function part(
    mesh: T.InstancedMesh,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    turn = 0,
    pitch = 0,
  ) {
    tmp.position.set(X + cos * x + sin * z, Y + y, Z + cos * z - sin * x)
    tmp.rotation.set(pitch, yaw + turn, roll, 'YXZ')
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    mesh.setMatrixAt(mesh.count, tmp.matrix)
    mesh.setColorAt(mesh.count++, color.setHex(c))
  }
  const circle = (c: number, y: number, r: number) => part(ring, c, 0, y, 0, r, r, r, 0, 0, Math.PI / 2)
  return function update(now: number, car: T.Vector3) {
    // Share one instance pool with World Tour. In the city add the nearest
    // neighbourhood's animated encounter without changing the active trial.
    const local = !e.map && e.stage < 0 ? nearGate(car.x, car.z) : undefined
    const id = local?.id ?? e.map
    const charged = local ? now % 6 < 2.6 : trial.charged
    root.visible = (!!local || trial.enabled) && e.stage < 0
    if (!root.visible) return
    water.visible = id === 4
    if (water.visible) {
      water.material.uniforms.clock.value = now
      water.material.uniforms.car.value.copy(car)
      water.count = local ? 1 : trial.sites.length
      if (local) water.setMatrixAt(0, tmp.matrix.makeTranslation(local.x, 0.083, local.gate.z))
      else
        trial.sites.forEach(({ p }, i) =>
          water.setMatrixAt(i, tmp.matrix.makeTranslation(p.x, 0.083, p.z)),
        )
      water.instanceMatrix.needsUpdate = true
      water.frustumCulled = false
    }
    for (const mesh of pools) mesh.count = 0
    const count = local ? 1 : trial.sites.length
    for (let i = 0; i < count; i++) {
      const p = local ? local.gate : trial.sites[i].p
      const a = local ? 0 : trial.sites[i].yaw
      const active = local
        ? crossing.id === id
          ? Math.max(0, (id === 10 ? 10 : 4) - crossing.age)
          : 0
        : trial.sites[i].active
      X = p.x
      Y = p.y
      Z = p.z
      yaw = a
      sin = Math.sin(a)
      cos = Math.cos(a)
      const hit = local ? garage.cityStamps & (1 << (id - 1)) : trial.hits & (1 << i),
        phase = now + i * 2
      const tint = hit ? teal : local ? parseInt(local.ink.slice(1), 16) : pink
      if (!local && !hit && id !== 1 && id !== 11 && id !== 12 && id !== 2) {
        part(gem, 0xff47a3, 0, 6 + Math.sin(now * 3) * 0.5, 0, 1.15, 1.8, 1.15, 0, now)
        part(smoke, pink, 0, 6, 0, 8, 8, 1)
      }
      switch (id) {
        case 0:
        case 14:
          for (const side of [-1, 1]) {
            const x = side * (id ? 14 : 10)
            part(box, iron, x, 4, 0, 0.44, 8, 0.55)
            part(box, iron, x * 0.92, 7.6, 0, 3, 0.4, 0.5)
            part(box, white, x * 0.84, 7, 0, 1.2, 1.2, 1.5)
            part(light, tint, x * 0.84, 7, 0.78, 0.89, 0.55, 0.09)
            part(light, tint, x, 2, 0, 0.56, 0.22, 0.62)
            if (active > 3.8) part(smoke, white, x * 0.84, 7, 1, 12, 12, 1)
          }
          part(light, tint, 0, 0.066, 0, id ? 28 : 20, 0.032, 0.24)
          if (id) for (let j = 0; j < 3; j++) part(light, tint, 0, 1 + j * 1.8, 0, 28, 0.058, 0.06)
          break
        case 1:
          for (let j = 0; j < 42; j++) {
            const y = j * 1.46,
              r = 2 + y * 0.17,
              angle = phase * 2.1 + j * 0.87
            part(
              smoke,
              0xffbc7e,
              Math.sin(angle) * r + y * 0.11,
              y,
              Math.cos(angle) * r,
              22 + r,
              14 + r,
              1,
              0.14,
              j,
            )
            part(gem, 0xcd7c43, Math.sin(angle) * r, y, Math.cos(angle) * r, 0.33, 0.17, 0.47, angle)
          }
          break
        case 2:
          if (local) {
            for (let j = 0; j < 70; j++) {
              const angle = j * 2.4
              part(
                ball,
                white,
                Math.sin(angle) * 24,
                35 - ((phase * 3 + j * 2.7) % 35),
                Math.cos(angle) * 25,
                0.12,
                0.19,
                0.12,
              )
            }
            break
          }
          for (let j = 0; j < 32; j++) {
            const a = (j * Math.PI) / 16,
              x = Math.sin(a) * 165,
              z = Math.cos(a) * 165
            part(box, iron, x, 1.2, z, 0.29, 2.4, 0.29)
            part(ball, teal, x, 2.5, z, 0.5, 0.52, 0.5)
          }
          break
        case 3:
          for (let k = -3; k <= 3; k++) {
            const x = k * 3.6,
              y = 9 + Math.sin(phase + k) * 0.33 + 0.2 * k * k
            part(box, iron, x, (12 + y) / 2, 0, 0.06, 12 - y, 0.06)
            part(ball, hit ? orange : 0xef4836, x, y, 0, 0.91, 1.3, 0.91)
            for (const d of [-1, 1]) part(cylinder, iron, x, y + d * 1.04, 0, 0.63, 0.22, 0.63)
            part(smoke, hit ? 0xffd679 : 0xff584d, x, y, 0, hit ? 12 : 6, hit ? 12 : 6, 1)
          }
          circle(tint, 0.11, 5.7)
          break
        case 4:
          for (const side of [-1, 1]) {
            part(cylinder, 0xb5a485, side * 18, 5, 0, 1.7, 10, 1.7)
            part(box, 0x8d8367, side * 18, 10, 0, 5, 2, 5)
            for (let j = 0; j < 17; j++) {
              const f = (phase * 1.1 + j / 17) % 1
              part(
                smoke,
                0xacfffd,
                side * (17 - 6 * f),
                10 * (1 - f * f),
                Math.sin(j * 23),
                7,
                10,
                1,
                side * 0.42,
              )
              part(
                ball,
                0xd7ffff,
                side * (17 - 6 * f),
                10 * (1 - f * f),
                Math.cos(j) * 1.6,
                0.1,
                0.55,
                0.1,
                side * 0.57,
              )
            }
          }
          break
        case 5:
          for (let j = 0; j < 38; j++) {
            const a = phase * 1.3 + j * 2.4,
              x = Math.sin(a) * 4.3,
              y = 3 + 2.3 * Math.cos(a * 2 + j),
              z = Math.cos(a) * 3
            part(ball, hit ? teal : 0xffea63, x, y, z, 0.12, 0.13, 0.12)
            part(smoke, hit ? teal : 0xffd441, x, y, z, 3, 3, 1)
          }
          circle(tint, 0.11, 4.6)
          break
        case 6:
          for (let j = 0; j < 38; j++) {
            const f = (j / 38 + phase * 0.23) % 1,
              rad = 11 + f * 9
            part(
              smoke,
              f < 0.3 ? 0xff5d16 : 0x553c46,
              Math.cos(j) * rad,
              f * 83,
              Math.sin(j) * rad,
              19 + f * 32,
              22 + f * 29,
              1,
              0,
              j,
            )
            part(
              ball,
              orange,
              Math.sin(j) * rad,
              32 * (f - f * f) * 4,
              Math.cos(j) * rad,
              0.21,
              0.82,
              0.27,
            )
          }
          for (let j = 0; j < 3; j++) circle(orange, 2 + ((phase * 8 + j * 16) % 48), 13)
          break
        case 7:
          for (const side of [-1, 1]) {
            part(gem, 0x8feaff, side * 18, 15, 0, 5, 23, 5, -side * 0.16, phase * 0.4)
            for (let j = 0; j < 6; j++) {
              const f = (phase * 0.47 + j / 6) % 1
              part(ring, active ? white : teal, side * 18, 4 + f * 27, 0, 6, 6, 6, 0, 0, 1.57)
            }
          }
          if (active) circle(white, 0.16, (4 - active) * 19)
          break
        case 8:
          for (const side of [-1, 1]) {
            part(cylinder, iron, side * 16, 9, 0, 1.3, 18, 1.3)
            for (let j = 0; j < 5; j++)
              part(cylinder, 0xd59261, side * 16, 10 + j * 1.3, 0, 2.6, 0.49, 2.6)
            part(ball, charged ? teal : orange, side * 16, 18, 0, 1.6, 1.6, 1.6)
          }
          if (charged) {
            let y = 18
            for (let j = 0; j < 16; j++) {
              const h = j === 15 ? 18 : 18 + Math.sin(j * 13.7 + Math.floor(now * 12)) * 2.5
              part(
                light,
                0x95eeff,
                j * 2 - 15,
                (h + y) * 0.5,
                0,
                Math.hypot(2, h - y) + 0.1,
                0.28,
                0.28,
                Math.atan2(h - y, 2),
              )
              y = h
            }
            part(smoke, 0x67baff, 0, 17, 0, 70, 28, 1)
          }
          break
        case 9:
          circle(white, 0.11, 14.5)
          circle(orange, 0.12, 10)
          for (let j = 0; j < 12; j++)
            part(
              light,
              j % 2 ? orange : white,
              Math.sin((j * Math.PI) / 6) * 14,
              1,
              Math.cos((j * Math.PI) / 6) * 14,
              0.35,
              2,
              0.35,
            )
          circle(tint, 18, 14)
          break
        case 10: {
          const age = active ? 10 - active : 0,
            alt = age * age * 6,
            x = 24
          part(cylinder, iron, x, 1, 0, 10, 2, 10)
          part(cylinder, white, x, alt + 25, 0, 3.7, 44, 3.7)
          part(cylinder, iron, x, alt + 32, 0, 3.8, 4, 3.8)
          part(cone, white, x, alt + 53, 0, 3.7, 12, 3.7)
          for (const side of [-1, 1]) {
            part(cylinder, 0xaa5133, x + side * 5, alt + 15, 0, 1.65, 26, 1.65)
            part(cone, white, x + side * 5, alt + 31, 0, 1.65, 6, 1.65)
            part(box, iron, x + side * 8, 20, -7, 0.83, 40, 0.83)
          }
          for (let k = 0; k < 9; k++) part(box, iron, x, k * 4.6, -7, 16, 0.6, 1)
          if (active) {
            part(light, orange, x, alt - 4, 0, 3, 14, 3)
            for (let j = 0; j < 33; j++) {
              const f = j / 33
              part(
                smoke,
                j < 6 ? orange : 0xecdac9,
                x + Math.cos(j) * f * 9,
                Math.max(3, alt * (1 - f)),
                Math.sin(j) * f * 9,
                16 + f * 35,
                28,
                1,
                0,
                j,
              )
            }
          }
          break
        }
        case 11:
          for (let j = 0; j < 3; j++)
            part(
              ring,
              j % 2 ? white : tint,
              0,
              0,
              j * 2,
              14 + j,
              14 + j,
              14 + j,
              phase,
              Math.sin(phase + j) * 0.3,
            )
          for (let j = 0; j < 12; j++)
            part(
              box,
              iron,
              Math.sin((j * Math.PI) / 6 + phase) * 16,
              Math.cos((j * Math.PI) / 6 + phase) * 16,
              0,
              4,
              1.8,
              6,
              (-j * Math.PI) / 6 - phase,
            )
          break
        case 12:
          for (let j = 0; j < 52; j++) {
            const x = Math.sin(j * 13 + phase * 0.6) * 15,
              y = Math.sin(j * 5 + phase) * 6,
              z = Math.cos(j * 7) * 16
            part(
              gem,
              j % 4 ? 0xffd665 : 0x53fffc,
              x,
              y,
              z,
              0.5,
              0.86,
              2.5,
              0,
              0.15 * Math.sin(phase * 6 + j),
            )
            part(ball, teal, x, y, z - 2, 0.14, 1, 0.58)
          }
          break
        case 13:
          for (let j = 0; j < 5; j++)
            circle(j % 2 ? white : 0xff3068, 0.11 + 0.2 * Math.sin(phase * 4 + j) * 0.22, 7.7 - j * 1.5)
          for (const sign of [-1, 1]) {
            for (let j = 0; j < 12; j++)
              part(cylinder, j % 2 ? white : 0xfb2858, sign * 13, j + 0.5, 0, 1, 1, 1)
            for (let j = 0; j < 12; j++) {
              const a = ((j + 0.5) * Math.PI) / 12
              part(
                cylinder,
                j % 2 ? white : 0xfb2858,
                sign * (10 + 3 * Math.cos(a)),
                12 + Math.sin(a) * 3,
                0,
                1,
                1.15,
                1,
                sign * a,
              )
            }
          }
          break
      }
    }
    for (const mesh of pools) {
      mesh.visible = mesh.count > 0
      if (mesh.count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
    }
  }
}
