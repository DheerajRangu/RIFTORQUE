import * as T from 'three'
import { crewKit } from './crew-kit'
import { combatView } from './combat-view'
import { airSupport } from './chaos'
import { car, canvas, texture } from './car'
import { batch } from './vehicle'
import { scene } from './scene'
import { blocks, startZ } from './boss-rules'
export function bossView() {
  const root = new T.Group(),
    truck = new T.Group()
  scene.add(root)
  const cube = new T.BoxGeometry(),
    rubber = new T.MeshStandardMaterial({ color: 0x121721 }),
    steel = new T.MeshStandardMaterial({ color: 0x495366, metalness: 0.46, roughness: 0.48 })
  const gold = new T.MeshBasicMaterial({ color: 0xffb327 }),
    red = new T.MeshBasicMaterial({ color: 0xff3238 })
  function box(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = new T.Mesh(cube, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    parent.add(o)
    return o
  }
  box(truck, rubber, 0, 0.74, 0, 2.76, 0.72, 9.6)
  box(truck, steel, 0, 1.7, -3.38, 2.75, 2.35, 2.8)
  box(truck, rubber, 0, 2.21, -3.54, 2.79, 0.83, 2.59)
  box(truck, gold, 0, 2.94, -3.38, 1.84, 0.16, 0.57)
  box(truck, steel, 0, 1.15, 1.4, 2.76, 0.22, 6.76)
  for (const s of [-1, 1]) {
    box(truck, red, s * 0.93, 0.86, 4.84, 0.63, 0.18, 0.1)
    box(truck, gold, s * 1.38, 1.17, 1.4, 0.09, 0.15, 6.8)
    for (const z of [-3.5, 2.35, 3.8]) {
      const tire = new T.Mesh(new T.CylinderGeometry(0.63, 0.63, 0.37, 12), rubber)
      tire.rotation.z = Math.PI / 2
      tire.position.set(s * 1.24, 0.63, z)
      truck.add(tire)
    }
  }
  const blue = new T.MeshBasicMaterial({ color: 0x208aff })
  box(truck, steel, 0, 2.15, 1.52, 2.8, 2, 6.45)
  for (const s of [-1, 1]) {
    for (let z = -1; z < 5; z++) box(truck, rubber, 1.41 * s, 2.2, z, 0.08, 1.75, 0.15)
    box(truck, s > 0 ? red : blue, 0.68 * s, 3.21, 4.32, 1.2, 0.18, 0.42)
    box(truck, gold, s * 1.22, 1.49, 4.81, 0.21, 0.26, 0.12)
  }
  const label = canvas(512, 128)
  label.fillStyle = '#131b29'
  label.fillRect(0, 0, 512, 128)
  label.font = 'italic 900 84px sans-serif'
  label.fillStyle = '#fff'
  label.fillText('POLICE', 64, 96)
  const plate = new T.Mesh(
    new T.PlaneGeometry(2.7, 0.75),
    new T.MeshBasicMaterial({ map: texture(label) }),
  )
  plate.position.set(0, 2.28, 4.8)
  batch(truck)
  truck.add(plate)
  const trucks = [truck, truck.clone()]
  const pair = [car('#fb2844', false, 2), car('#22d9ef', false, 2)]
  const rivals = pair.map((c) => c.root)
  const style = crewKit()
  function team(color?: string) {
    pair[0].paint.color.set(color || '#fb2844')
    pair[1].paint.color.set(color || '#22d9ef').multiplyScalar(color ? 0.52 : 1)
  }
  const barrier = new T.Group()
  box(barrier, rubber, 0, 0.6, 0, 9, 1.2, 0.75)
  for (let j = -4; j <= 4; j++) {
    box(barrier, gold, j, 0.58, 0.41, 0.42, 1.14, 0.08).rotation.z = -0.44
    box(barrier, red, j, 1.25, 0, 0.36, 0.13, 0.25)
  }
  batch(barrier)
  const walls = blocks.map(({ at, side }) => {
    const wall = barrier.clone()
    wall.position.set(side * 4.5, 0, startZ - at)
    return wall
  })
  const combat = combatView(root, trucks)
  const a = airSupport()
  a.drone.visible = a.escort.visible = false
  root.add(...walls, ...trucks, ...rivals, a.group)
  const axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  function attack(time: number, p: T.Vector3, x: number, z: number, remaining: number) {
    a.heli.position.set(10 + 1.5 * Math.sin(time * 1.4), 6.8, p.z - 21)
    a.heli.rotation.set(0.06, Math.PI + 0.3 * Math.sin(time), 0.18 * Math.cos(time * 1.4))
    a.rotor.rotation.y = time * 29
    a.beam.visible = a.marker.visible = a.lock.visible = remaining > 0
    a.marker.position.set(x, 0.14, z)
    combat.incoming(a.heli.position, a.marker.position, remaining)
    a.marker.scale.setScalar(0.62)
    a.lock.position.copy(a.marker.position)
    a.lock.scale.setScalar(0.62 * Math.min(1, remaining / 1.1))
    a.beam.position.lerpVectors(a.marker.position, a.heli.position, 0.5)
    dir.subVectors(a.heli.position, a.marker.position)
    a.beam.scale.y = dir.length()
    a.beam.quaternion.setFromUnitVectors(axis, dir.normalize())
  }
  return { team, style, combat, root, walls, trucks, rivals, air: a.group, attack }
}
