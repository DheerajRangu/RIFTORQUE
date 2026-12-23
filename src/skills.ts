import { style } from './adrenaline'
import { expedition } from './league'
import { trick } from './overdrive'
import { slide } from './handling'
import * as T from 'three'
import { scene, player } from './scene'
import { state, traffic, bayTraffic } from './drive'
import { basic, glow } from './car'
import { earn } from './garage'
import { event, el } from './events'
import { grid } from './blocks'

const crystal = new T.OctahedronGeometry(1)
const ice = basic('#60ffff')
const fields = Array.from({ length: 15 }, () => {
  const group = new T.Group()
  const core = new T.Mesh(crystal, ice)
  core.scale.set(1, 1.7, 1)
  group.add(core)
  const cage = new T.Mesh(
    new T.OctahedronGeometry(1.57),
    new T.MeshBasicMaterial({ color: '#9afcff', wireframe: true }),
  )
  cage.scale.y = 1.54
  group.add(cage)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: '#10dbff',
    }),
  )
  halo.scale.setScalar(12)
  group.add(halo)
  scene.add(group)
  return group
})
const taken = new Set<string>(),
  passed = new Set<T.Group>()
let revision = 0,
  drift = 0,
  delay = 0,
  elapsed = 0
export const targets: T.Vector3[] = []
function award(action: string, credits: number) {
  style(action === 'Close pass' ? 20 : action === 'Sky cell' ? 25 : 12)
  trick(
    action.startsWith('Drift') ? 'Drift' : action,
    action === 'Close pass' ? 140 : action === 'Sky cell' ? 100 : 60,
  )
  earn(credits)
  el('skill').textContent = action + '   +' + credits + ' CR'
  delay = 1.4
}
export function skills(dt: number) {
  const p = player.root.position
  elapsed += dt
  targets.length = 0
  if ((delay -= dt) < 0) el('skill').textContent = ''
  if (revision !== slide.revision) {
    revision = slide.revision
    drift = 0
  }
  if (slide.intensity > 0.105 && state.shake === 0) {
    drift += dt
    const angle = Math.round((Math.abs(slide.slip) * 180) / Math.PI)
    if (delay <= 0) el('skill').textContent = 'DRIFT  ' + angle + '°'
    if (drift > 0.54) {
      drift = 0
      award('Drift  ' + angle + '°', 10 + 5 * Math.floor(angle / 10))
      delay = 0.42
    }
  } else drift = 0
  for (const a of [...traffic, ...bayTraffic]) {
    const d = a.root.position.distanceTo(p)
    if (d > 11) passed.delete(a.root)
    else if (
      a.root.visible &&
      d < 3.37 &&
      d > 2.38 &&
      state.speed > 23 &&
      !state.shake &&
      !passed.has(a.root)
    ) {
      const rel = a.root.position.clone().sub(p).applyQuaternion(player.root.quaternion.clone().invert())
      if (Math.abs(rel.z) < 1.22 && Math.abs(rel.x) > 2.23) {
        passed.add(a.root)
        award('Close pass', 35)
      }
    }
  }
  for (let i = 0; i < fields.length; i++) {
    const group = fields[i]
    group.visible = false
    if (expedition.map || event.active || !state.flying) continue
    const a = Math.round(p.x / grid) + (i % 3) - 1,
      b = Math.round((p.z + 80) / grid) + Math.floor(i / 3) - 2
    const id = a + '|' + b
    if (taken.has(id) || Math.abs(a) > 12 || Math.abs(b) > 12) continue
    const height = [42, 66, 104, 42][Math.abs(a * 3 + b) % 4]
    group.position.set(a * grid, height + 1 + Math.sin(elapsed * 2 + b) * 0.5, b * grid - 80)
    group.rotation.y = elapsed * 1.4
    group.visible = true
    targets.push(group.position)
    if (group.position.distanceTo(p) < 5.6) {
      taken.add(id)
      state.fuel = 100
      group.visible = false
      award('Sky cell', 80)
    }
  }
}
