import * as T from 'three'
import { basic, canvas, texture } from './car'
import { batch } from './vehicle'

export const labX = -960,
  labZ = -260
export const panes = [-46, -131, -208]
export function buildLab(scene: T.Scene) {
  const lab = new T.Group(),
    frame = new T.Group()
  lab.position.x = labX
  lab.visible = false
  scene.add(lab)
  lab.add(frame)
  const black = new T.MeshStandardMaterial({ color: '#121b29', metalness: 0.5 })
  const gold = basic('#ff9729'),
    ice = basic('#75f9ff')
  const glass = new T.MeshPhysicalMaterial({
    color: '#294967',
    roughness: 0.16,
    metalness: 0.55,
    clearcoat: 1,
  })
  const cube = new T.BoxGeometry()
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent = frame,
  ) {
    const o = new T.Mesh(cube, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    parent.add(o)
    return o
  }
  // A reinforced test facade spans a closed avenue. The collision plane is at labZ.
  box(glass, 0, 19, labZ - 10, 32, 38, 20)
  for (let j = -5; j <= 5; j++) box(black, j * 3, 19, labZ + 0.02, 0.17, 38, 0.16)
  for (let j = 0; j < 13; j++) box(j % 4 ? black : ice, 0, j * 3, labZ + 0.1, 32, 0.095, 0.11)
  for (const side of [-1, 1]) {
    box(gold, side * 10, 19, labZ + 0.16, 0.3, 38, 0.16)
    for (let n = 0; n < 32; n++) {
      box(black, side * 9.3, 0.48, 52 - n * 10, 0.7, 0.96, 10)
      box(n % 2 ? gold : ice, side * 8.92, 0.86, 52 - n * 10, 0.052, 0.15, 9.7)
    }
  }
  const sign = canvas(1536, 218)
  sign.fillStyle = '#0c1926'
  sign.fillRect(0, 0, 1536, 218)
  sign.textAlign = 'center'
  sign.fillStyle = '#ffc158'
  sign.font = 'italic 900 149px sans-serif'
  sign.fillText('IMPACT LAB', 768, 164)
  const title = new T.Mesh(new T.PlaneGeometry(21, 3), new T.MeshBasicMaterial({ map: texture(sign) }))
  title.position.set(0, 9, labZ + 0.21)
  lab.add(title)
  for (const r of [1.24, 2.24, 3.3]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.086, 8, 60), r === 2.24 ? ice : gold)
    ring.position.set(0, 2, labZ + 0.27)
    frame.add(ring)
  }
  const panesMaterial = new T.MeshPhysicalMaterial({
    color: '#7aefff',
    roughness: 0.1,
    metalness: 0.28,
    opacity: 0.29,
    transparent: true,
    depthWrite: false,
  })
  const screens = panes.map((z, i) => {
    for (const side of [-1, 1]) {
      box(ice, side * 7, 2.44, z, 0.16, 4.88, 0.18)
      box(black, side * 7.14, 2.44, z, 0.21, 4.88, 0.2)
      for (let n = 0; n < 2; n++)
        box(gold, side * (6 - n * 1.5), 0.058, z + 6, 1.9, 0.056, 0.28).rotation.y = side * 0.51
    }
    box(ice, 0, 4.85, z, 14, 0.16, 0.2)
    for (let j = 0; j <= i; j++) box(gold, (j - i / 2) * 0.8, 5.4, z, 0.42, 0.77, 0.27)
    const pane = new T.Group()
    pane.position.z = z
    lab.add(pane)
    box(panesMaterial, 0, 2.4, 0, 14, 4.8, 0.065, pane)
    for (let k = -3; k <= 3; k++) box(ice, k * 1.85, 2.4, 0, 0.022, 4.8, 0.08, pane)
    box(ice, 0, 1.8, 0, 14, 0.026, 0.082, pane)
    return pane
  })
  batch(frame)
  frame.traverse((o) => {
    o.layers.enable(2)
    o.layers.enable(3)
  })
  return { lab, screens }
}
