import * as T from 'three'
import { crews } from './empire-rules'
import { player } from './scene'
export function crewKit() {
  const root = new T.Group()
  player.root.add(root)
  const trim = new T.MeshBasicMaterial(),
    shell = new T.MeshStandardMaterial({ color: 0x202837, metalness: 0.65, roughness: 0.38 })
  const cube = new T.BoxGeometry()
  function part(x: number, y: number, z: number, w: number, h: number, d: number, lit = false) {
    const panel = new T.Mesh(cube, lit ? trim : shell)
    panel.scale.set(w, h, d)
    panel.position.set(x, y, z)
    root.add(panel)
    return panel
  }
  const wing = part(0, 1.48, 2.1, 2.4, 0.09, 0.38)
  const blade = part(0, 1.49, 2.3, 2.4, 0.045, 0.03, true)
  const fins: T.Mesh[] = []
  for (const s of [-1, 1]) {
    part(s * 0.7, 1.2, 2.07, 0.08, 0.52, 0.19)
    part(s * 1.09, 0.38, 0, 0.14, 0.25, 2.65)
    part(s * 1.17, 0.4, 0, 0.02, 0.065, 2.55, true)
    fins.push(part(s * 1.15, 1.5, 2.1, 0.06, 0.29, 0.48, true))
  }
  root.visible = false
  return (id: number) => {
    root.visible = id >= 0
    if (id < 0) return
    trim.color.set(crews[id].color)
    wing.scale.x = blade.scale.x = 2.32 + id * 0.1
    for (const [i, f] of fins.entries()) {
      f.position.x = (i ? 1 : -1) * (wing.scale.x / 2)
      f.scale.y = [0.32, 0.5, 0.21, 0.43][id]
      f.rotation.z = (i ? 1 : -1) * [-0.55, 0, 0.65, -0.27][id]
    }
  }
}
