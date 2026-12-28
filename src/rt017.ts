import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import full from './kasumi-assets/rt017.glb?url&inline'
import lite from './kasumi-assets/rt017-lite.glb?url&inline'
import type { kestrel } from './vehicle'

// Converted Car Concept geometry. See kasumi-assets/CAR.md for attribution.
// All deformable vertices are in vehicle coordinates, wheels in axle space.
export async function installCar(car: ReturnType<typeof kestrel>, detailed: boolean) {
  const model = (await new GLTFLoader().loadAsync(detailed ? full : lite)).scene
  const metal = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const { paint, wingPaint, windowMat, headlamps, signals, led } = car
  const trim = metal(0x24262b, 0.63, 0.28),
    dark = metal(0x17171b, 0.06, 0.65)
  const finishes: Record<number, T.Material> = {
    0: metal(0x383d41, 0.68, 0.41),
    1: windowMat,
    5: metal(0x989ca4, 0.8, 0.28),
    6: metal(0x932e20, 0.06, 0.54),
    10: trim,
    11: paint,
    12: signals[0],
    112: signals[1],
    13: led,
    14: headlamps[0],
    114: headlamps[1],
    15: metal(0xa5b8c2, 0.95, 0.1),
    16: metal(0xe83b21, 0.42, 0.34),
    17: metal(0x959498, 0.8, 0.49),
    18: metal(0x18191c, 0.02, 0.59),
    19: metal(0x101114, 0.01, 0.79),
    20: metal(0xb7b8b9, 0.85, 0.19),
    21: metal(0x9099a6, 0.76, 0.25),
    28: trim,
  }
  windowMat.transparent = true
  windowMat.opacity = 0.66
  windowMat.depthWrite = false
  const plate = car.shell.children.at(-1) as T.Mesh
  const mounts = car.fittings.slice(2)
  const meshes = model.children as T.Mesh[]
  if (meshes.length !== 47 || !meshes.every((m) => m.isMesh && m.geometry.index))
    throw Error('RT-017 invalid mesh inventory')
  const old = [
    ...car.shell.children,
    ...car.wheels.flatMap((w) => w.children),
    ...mounts.flatMap((m) => m.children),
  ]
  car.shell.clear()
  for (const w of car.wheels) w.clear()
  for (const m of mounts) m.clear()
  for (const obj of old) if (obj !== plate && obj instanceof T.Mesh) obj.geometry.dispose()
  car.fittings[0].position.set(0, 0.36, 2.135)
  car.fittings[0].scale.set(0.94, 0.72, 0.85)
  car.fittings[1].position.z = -2.345
  for (const m of [...meshes]) {
    const [kind, code] = m.name.split('_')
    const id = Number(code)
    m.material = finishes[id] || dark
    m.layers.enable(2)
    if (kind === 'shell') car.shell.add(m)
    else if (kind.startsWith('mirror')) {
      const mount = mounts[Number(kind.at(-1))]
      if (id === 11) m.material = wingPaint
      m.geometry.translate(-mount.position.x, -mount.position.y, -mount.position.z)
      mount.add(m)
    } else {
      const i = [0, 2, 1, 3][Number(kind.at(-1))]
      if (kind.startsWith('pad')) {
        const c = car.calipers[i]
        c.geometry.dispose()
        c.geometry = m.geometry
        c.material = m.material
      } else {
        m.userData.rubber = id === 18 || id === 19
        car.wheels[i].add(m)
      }
    }
  }
  plate.geometry.translate(0, -0.109, -0.327)
  car.shell.add(plate)
  car.aero.position.y = 1.15
  car.aero.position.z = 1.735
  car.lamps.forEach((l, i) => l.position.set(i ? 0.47 : -0.47, 0.963, 1.915))
  car.thrusters.forEach((j) => (j.position.z = 2.24))
  car.shell.name = detailed ? 'RT017 full' : 'RT017 lite'
  car.body.userData.concept = true
}
