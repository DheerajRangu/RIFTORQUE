import * as T from 'three'
import { scene } from './scene'
import { car, canvas, texture } from './car'
import { batch } from './vehicle'
import { sites } from './takeover-rules'
export function takeoverView() {
  const rival = car('#f44323', false, 2)
  const bays = sites.map((site) => {
    const bay = new T.Group()
    const steel = new T.MeshStandardMaterial({ color: 0x253445, metalness: 0.6 })
    const trim = new T.MeshBasicMaterial({ color: 0x53ffce })
    const cube = new T.BoxGeometry()
    function beam(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
      const b = new T.Mesh(cube, m)
      b.position.set(x, y, z)
      b.scale.set(w, h, d)
      bay.add(b)
    }
    for (const side of [-1, 1]) {
      beam(steel, side * 9.6, 3, 0, 0.64, 6, 13)
      beam(trim, side * 9.6, 3, 6.54, 0.35, 6, 0.1)
      beam(trim, side * 8.9, 0.055, 0, 0.18, 0.06, 13)
      for (let j = 0; j < 4; j++) beam(trim, side * 9.23, 1.8, -5 + j * 3, 0.1, 3, 0.32)
    }
    beam(steel, 0, 6, 0, 20, 0.6, 13)
    for (let j = -5; j <= 5; j += 2.5) beam(trim, 0, 5.61, j, 18, 0.1, 0.17)
    beam(trim, 0, 6, 6.55, 19, 0.17, 0.1)
    batch(bay)
    bay.position.set(site.x, 0, site.z)
    bay.visible = false
    scene.add(bay)
    return { bay, trim }
  })
  rival.root.visible = false
  scene.add(rival.root)
  const hq = new T.Group()
  const label = canvas(512, 96)
  label.fillStyle = '#121927'
  label.fillRect(0, 0, 512, 96)
  label.fillStyle = '#ffcb75'
  label.font = 'italic 900 64px sans-serif'
  label.fillText('HQ  /  NEON', 58, 72)
  const sign = new T.Mesh(new T.PlaneGeometry(10, 1.9), new T.MeshBasicMaterial({ map: texture(label) }))
  sign.position.set(0, 7, 6.65)
  hq.add(sign)
  const levels = [0, 1, 2].map((i) => {
    const floor = new T.Mesh(
      new T.BoxGeometry(18 - i * 2, 2.6, 12),
      new T.MeshStandardMaterial({ color: 0x253247, metalness: 0.52 }),
    )
    floor.position.y = 7.6 + i * 2.7
    const glass = new T.Mesh(
      new T.BoxGeometry(18.05 - i * 2, 0.55, 12.1),
      new T.MeshBasicMaterial({ color: 0xffba63 }),
    )
    glass.position.y = 0.75
    floor.add(glass)
    hq.add(floor)
    return floor
  })
  scene.add(hq)
  function base(index: number, level: number) {
    hq.visible = !!bays[index]?.bay.visible
    if (!hq.visible) return
    hq.position.copy(bays[index].bay.position)
    levels.forEach((m, i) => (m.visible = i < level))
  }
  return { bays, rival, base }
}
