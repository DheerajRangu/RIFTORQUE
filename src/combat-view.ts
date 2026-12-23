import * as T from 'three'
import { loadout } from './combat-rules'
import './combat.css'
export function combatView(root: T.Group, trucks: T.Group[]) {
  const cyan = new T.MeshBasicMaterial({ color: 0x42faff })
  const orange = new T.MeshBasicMaterial({ color: 0xff7732 })
  const field = new T.Mesh(
    new T.SphereGeometry(1, 24, 12),
    new T.MeshBasicMaterial({
      color: 0x40eaff,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  field.scale.set(2.1, 1.65, 3.5)
  const edge = new T.Mesh(new T.TorusGeometry(1, 0.017, 6, 48), cyan)
  edge.rotation.x = Math.PI / 2
  field.add(edge)
  const mine = new T.Mesh(
    new T.CylinderGeometry(0.72, 0.95, 0.36, 12),
    new T.MeshStandardMaterial({ color: 0x182435 }),
  )
  const trail = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 40), cyan)
  trail.rotation.x = Math.PI / 2
  mine.add(trail)
  const wave = new T.Mesh(new T.TorusGeometry(1, 0.035, 6, 40), cyan)
  const missile = new T.Mesh(new T.SphereGeometry(0.38, 10, 8), orange)
  const tail = new T.Mesh(new T.ConeGeometry(0.3, 4, 8), new T.MeshBasicMaterial({ color: 0xffdd87 }))
  tail.rotation.x = -Math.PI / 2
  tail.position.z = -2
  missile.add(tail)
  root.add(field, mine, wave, missile)
  const bars = trucks.map((t) =>
    [0, 1, 2].map((i) => {
      const bar = new T.Mesh(new T.BoxGeometry(1.16, 0.17, 0.09), cyan)
      bar.position.set(i === 2 ? 0 : i ? 0.65 : -0.65, i === 2 ? 2.9 : 1.62, 4.88)
      t.add(bar)
      return bar
    }),
  )
  const origin = new T.Vector3()
  function reset(layers = 2) {
    field.visible = wave.visible = mine.visible = missile.visible = false
    for (const pair of bars)
      for (const bar of pair) {
        bar.visible = pair.indexOf(bar) < layers
        bar.material = cyan
      }
  }
  function update(c: ReturnType<typeof loadout>, p: T.Vector3, t: number) {
    field.visible = t < c.shield
    field.position.copy(p).y += 0.55
    mine.visible = t < c.mine
    trail.scale.setScalar(1.25 + 0.25 * Math.sin(t * 12))
    wave.visible = t < c.wave
    if (wave.visible) {
      const f = 1 - (c.wave - t) / 0.32
      wave.position.copy(origin).z -= 120 * f
      wave.scale.set(3.5 + 10 * f, 1 + 3 * f, 2)
    }
    for (let i = 0; i < bars.length; i++) {
      bars[i][0].material = c.armour[i] === 1 ? orange : cyan
      bars[i][1].visible = c.armour[i] > 1
      bars[i][2].visible = c.armour[i] > 2
    }
  }
  const launch = new T.Vector3()
  function incoming(from: T.Vector3, target: T.Vector3, remaining: number) {
    missile.visible = remaining > 0
    if (!missile.visible) return
    const f = 1 - remaining / 1.1
    if (f < 0.001) launch.copy(from)
    missile.position.lerpVectors(launch, target, f)
    missile.lookAt(target)
  }
  return { missile, mine, origin, reset, update, incoming }
}
