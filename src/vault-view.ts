import * as T from 'three'
import { vault as v, activeRun, carrying } from './vault'
import { canvas, texture } from './car'

// Fixed meshes shared by all 14 runs. The drone rotors use a single batch.
export function vaultView(scene: T.Scene) {
  const root = new T.Group()
  scene.add(root)
  const blue = 0x52e2ff,
    mint = 0x5bffc6,
    pink = 0xff619d,
    gold = 0xffbf51
  const black = new T.MeshStandardMaterial({ color: 0x202734, metalness: 0.64, roughness: 0.31 })
  const cube = new T.BoxGeometry()
  const lit = (color: number) => new T.MeshBasicMaterial({ color })
  function block(
    parent: T.Group,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new T.Mesh(cube, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  function label(parent: T.Group, name: string, y: number, tone: number) {
    const c = canvas(512, 96)
    c.fillStyle = '#0d1523'
    c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#' + tone.toString(16).padStart(6, '0')
    c.fillRect(0, 89, 512, 7)
    c.font = 'italic 900 55px sans-serif'
    c.textAlign = 'center'
    c.fillText(name, 256, 66, 474)
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture(c), depthWrite: false }))
    sprite.position.y = y
    sprite.scale.set(15, 2.8, 1)
    parent.add(sprite)
  }
  function arch(name: string, color: number, sky: boolean) {
    const g = new T.Group()
    root.add(g)
    const lamp = lit(color)
    if (sky) {
      const ring = new T.Mesh(new T.TorusGeometry(13, 0.38, 7, 64), lamp)
      g.add(ring)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        block(g, black, 13 * Math.sin(a), 13 * Math.cos(a), 0, 2.3, 1.26, 1.9).rotation.z = -a
        block(g, lamp, 13 * Math.sin(a), 13 * Math.cos(a), 0, 0.42, 1.31, 2).rotation.z = -a
      }
    } else {
      for (const side of [-1, 1]) {
        block(g, black, side * 13, 5, 0, 0.98, 10, 1.1)
        block(g, lamp, side * 12.62, 5, 0, 0.43, 10, 1.22)
      }
      block(g, lamp, 0, 9.93, 0, 26, 0.32, 1.1)
      block(g, lamp, 0, 0.08, 0, 26, 0.045, 0.52)
    }
    label(g, name, sky ? 15 : 10.6, color)
    return g
  }
  const relay = arch('RELAY', blue, false),
    gate = arch('BANK', mint, false),
    risk = arch('DOUBLE', pink, true),
    air = arch('AIR DROP', pink, true)
  const drone = new T.Group()
  root.add(drone)
  const signal = lit(gold)
  const hull = new T.Mesh(new T.OctahedronGeometry(1), black)
  hull.scale.set(2.14, 1.15, 2.9)
  drone.add(hull)
  block(drone, signal, 0, 0, 0, 3.71, 0.2, 2.55)
  const prop = new T.InstancedMesh(cube, black, 4)
  prop.frustumCulled = false
  drone.add(prop)
  const dummy = new T.Object3D()
  for (const side of [-1, 1]) {
    block(drone, black, 0, 0, 0, 8.6, 0.32, 0.43).rotation.y = side * 0.64
    for (const end of [-1, 1]) {
      const rim = new T.Mesh(new T.TorusGeometry(1.32, 0.12, 5, 22), signal)
      rim.position.set(side * 3.4, 0.18, end * 2.45)
      rim.rotation.x = Math.PI / 2
      drone.add(rim)
    }
  }
  const vault = new T.Group()
  root.add(vault)
  const caseMetal = lit(gold)
  block(vault, black, 0, 0, 0, 2.9, 1.69, 1.9)
  for (const side of [-1, 1]) block(vault, caseMetal, side * 0.99, 0, 0, 0.26, 1.81, 2.04)
  block(vault, caseMetal, 0, 0, 0, 3.01, 0.29, 2.02)
  const marker = new T.Group()
  root.add(marker)
  label(marker, 'PULSE', 5, gold)
  for (const side of [-1, 1])
    block(marker, caseMetal, side * 0.97, 1.75, 0, 2.5, 0.38, 0.55).rotation.z = side * 0.53
  const beam = new T.Mesh(new T.CylinderGeometry(0.055, 0.15, 1, 6), lit(pink))
  root.add(beam)
  const up = new T.Vector3(0, 1, 0),
    delta = new T.Vector3(),
    roof = new T.Vector3()
  const views = [relay, gate, risk, air]
  return (car: T.Group, body: T.Group, now: number, cockpit: boolean) => {
    root.visible = activeRun()
    if (!root.visible) return
    const pickup = v.phase === 'intercept',
      fork = v.phase === 'fork'
    relay.visible = v.phase === 'relay'
    gate.visible = risk.visible = fork
    air.visible = v.phase === 'sky'
    for (const obj of views)
      if (obj.visible) {
        obj.position.copy(v.target)
        obj.rotation.y = v.heading
        if (obj === risk) obj.position.y = 42
      }
    const train = v.map === 1
    marker.visible = pickup && v.packed
    marker.position.copy(v.target)
    marker.position.y += train ? 2 : 1
    marker.rotation.y = car.rotation.y
    caseMetal.color.setHex(v.contact ? mint : gold)
    drone.visible = pickup ? !train : carrying() && (v.ally > 0 || v.sleep <= 0)
    drone.position.copy(pickup ? v.target : v.drone)
    drone.rotation.y = now * 0.9
    signal.color.setHex(pickup ? gold : v.ally ? mint : v.lock > 0.5 ? 0xff3527 : pink)
    if (drone.visible) {
      for (let i = 0; i < 4; i++) {
        dummy.position.set(i % 2 ? 3.4 : -3.4, 0.22, i < 2 ? -2.45 : 2.45)
        dummy.rotation.y = (i % 2 ? 1 : -1) * now * 22
        dummy.scale.set(2.54, 0.13, 0.23)
        dummy.updateMatrix()
        prop.setMatrixAt(i, dummy.matrix)
      }
      prop.instanceMatrix.needsUpdate = true
    }
    vault.visible = pickup ? v.packed : !cockpit
    if (pickup) {
      vault.scale.setScalar(1)
      vault.position.copy(v.target)
      vault.position.y += train ? 2.52 : -1.27
      vault.quaternion.identity()
    } else {
      // The case sits on the sprung chassis, including pitch, roll and wing drops.
      body.localToWorld(roof.set(0, 1.49, 0.18))
      vault.scale.set(0.31, 0.18, 0.3)
      vault.position.copy(roof)
      vault.quaternion.multiplyQuaternions(car.quaternion, body.quaternion)
    }
    const shooting = v.ally > 0 && v.shotTime > 1.14
    if (shooting) roof.copy(v.shot)
    beam.visible =
      shooting ||
      (carrying() && drone.visible && v.lock > 0.05 && roof.distanceToSquared(v.drone) < 29 ** 2)
    if (beam.visible) {
      delta.subVectors(v.drone, roof)
      beam.position.lerpVectors(roof, v.drone, 0.5)
      beam.scale.y = delta.length()
      beam.quaternion.setFromUnitVectors(up, delta.normalize())
      beam.material.color.copy(signal.color)
    }
  }
}
