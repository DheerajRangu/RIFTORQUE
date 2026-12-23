import * as T from 'three'
import { batch } from './vehicle'
import { wantedRun } from './wanted-rules'
import { scene } from './scene'

// Four reusable panels. Their two halves tumble independently after impact.
function build() {
  const group = new T.Group()
  scene.add(group)
  const steel = new T.MeshStandardMaterial({ color: 0x273242, metalness: 0.55, roughness: 0.44 })
  const black = new T.MeshBasicMaterial({ color: 0x141b24 })
  const gold = new T.MeshBasicMaterial({ color: 0xffbd26 })
  const red = new T.MeshBasicMaterial({ color: 0xff3446 })
  const white = new T.MeshBasicMaterial({ color: 0xfff7e2 })
  const cube = new T.BoxGeometry()
  function box(
    o: T.Group,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(cube, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    o.add(m)
    return m
  }
  const pieces = Array.from({ length: 8 }, (_, i) => {
    const root = new T.Group(),
      side = i % 2 ? 1 : -1
    group.add(root)
    box(root, steel, 0, -0.47, 0, 2.44, 0.48, 0.84)
    box(root, steel, 0, 0.02, 0, 2.44, 0.84, 0.44)
    box(root, black, 0, 0.02, 0.24, 2.43, 0.74, 0.05)
    const paint = red.clone()
    for (let k = -1; k <= 1; k++)
      box(root, paint, k * 0.73, 0.02, 0.28, 0.4, 0.72, 0.06).rotation.z = side * 0.43
    box(root, paint, side * 0.98, 0.59, 0, 0.32, 0.28, 0.29)
    box(root, white, 0, -0.44, 0.43, 1.94, 0.07, 0.03)
    batch(root)
    return { root, paint, side }
  })
  const pointer = new T.Group()
  for (const side of [-1, 1]) {
    box(pointer, gold, side * 0.69, 0, 0, 1.88, 0.42, 0.28).rotation.z = side * 0.63
    box(pointer, white, side * 0.69, 1, 0, 1.88, 0.28, 0.25).rotation.z = side * 0.63
    box(pointer, gold, side * 2.35, -1, 0, 0.1, 2.55, 0.14)
  }
  batch(pointer)
  group.add(pointer)
  return { group, pieces, pointer, gold, red }
}
let model: ReturnType<typeof build> | undefined
let age = 0,
  broken = -1,
  index = -1
export function clearWall() {
  if (model) model.group.visible = false
  index = broken = -1
}
export function showWall(i: number) {
  const a = (model ??= build())
  index = i
  broken = -1
  const w = wantedRun.course[i]
  a.group.visible = true
  a.group.position.z = w.z
  a.pointer.visible = true
  a.pointer.position.set(w.gold * 5 - 7.5, 3.4, 0)
  a.pieces.forEach(({ root, paint }, j) => {
    root.position.set(j * 2.5 - 8.75, 0.72, 0)
    root.rotation.set(0, 0, 0)
    paint.color.copy(j >> 1 === w.gold ? a.gold.color : a.red.color)
  })
}
export function smash(lane: number) {
  broken = lane
  age = 0
  model!.pointer.visible = false
}
export function animateWall(dt: number, next: number) {
  if (!model || index < 0 || broken < 0) return
  age += dt
  for (let i = 2 * broken; i < 2 * broken + 2; i++) {
    const p = model.pieces[i]
    p.root.position.x += p.side * dt * 6
    p.root.position.y = Math.max(0.42, 0.72 + age * (7 + p.side - 10 * age))
    p.root.position.z -= dt * 14
    p.root.rotation.set(5 * age, p.side * age * 4, p.side * age * 3)
  }
  if (age > 0.88) {
    if (next < wantedRun.course.length) showWall(next)
    else clearWall()
  }
}
