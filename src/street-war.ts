import * as T from 'three'
import { car } from './car'
import { batch } from './vehicle'
import { player, scene } from './scene'
import { state, hazardImpact } from './drive'
import { crews } from './empire-rules'
import { available } from './syndicate-rules'
import { garage } from './garage'
export function streetWar() {
  const root = new T.Group()
  scene.add(root)
  const roster = Array.from({ length: 9 }, (_, i) => {
    const ally = i >= 6
    const model = car(ally ? '#00d6bc' : '#ff4422', false, 2)
    batch(model.body)
    const marker = new T.Mesh(
      new T.OctahedronGeometry(0.33),
      new T.MeshBasicMaterial({ color: ally ? 0x3affe1 : 0xff3535 }),
    )
    marker.position.y = 2.25
    model.root.add(marker)
    root.add(model.root)
    return { model, marker, ally, until: 0, hit: 0, speed: 0 }
  })
  let team = 0,
    support: number[] = [],
    jam = 0
  function start(i: number) {
    team = i
    support = available(garage.company)
    root.visible = true
    jam = 2
    roster.forEach(({ model, ally, marker }, j) => {
      model.root.visible = !ally || support.includes(j - 6)
      model.root.position.set(
        ally ? [-7, -2.5, 7][j - 6] : [-7, -2.5, 7, 2.5, -7, 7][j],
        0,
        ally ? 1360 + 9 + (j - 6) * 5 : 1336 - j * 17,
      )
      if (!ally) model.paint.color.set(crews[i].color)
      marker.material.color.set(ally ? 0x3affe1 : 0xff3535)
      roster[j].speed = ally ? 0 : 32 + team * 6 - j * 1.6
      roster[j].until = roster[j].hit = 0
    })
  }
  function pulse(t: number) {
    let count = 0
    for (const u of roster)
      if (!u.ally && u.model.root.position.distanceTo(player.root.position) <= 39) {
        u.until = t + 2.6
        count++
      }
    return count
  }
  function gate() {
    if (support.includes(1)) state.damage = Math.max(0, state.damage - 8)
    if (support.includes(2)) state.fuel = Math.min(100, state.fuel + 36)
  }
  function step(dt: number, t: number) {
    const p = player.root.position
    let closest = Infinity,
      target: (typeof roster)[number] | undefined
    for (const [i, u] of roster.entries()) {
      if (!u.model.root.visible) continue
      const q = u.model.root.position
      if (u.ally) {
        const follow = p.z - 9 + (i - 6) * 8
        // Leave room when a rival passes through the wingman's lane.

        u.speed = T.MathUtils.clamp(state.speed + (q.z - follow) * 2, 0, 105)
        q.z -= dt * u.speed
        for (let j = 0; j < 6; j++) {
          const r = roster[j].model.root.position
          if (Math.abs(r.x - q.x) < 2.2 && Math.abs(r.z - q.z) < 6) q.z = r.z + 6
        }
        continue
      }
      const gap = q.z - p.z
      const desired = 32 + team * 6 - i * 1.6 + Math.min(21, Math.max(0, gap * 0.28))
      u.speed = T.MathUtils.damp(u.speed, desired, 1.8, dt)
      q.z -= dt * u.speed * (u.until > t ? 0.21 : 1)
      for (let j = i + 1; j < 6; j++) {
        const ahead = roster[j].model.root.position
        if (Math.abs(q.x - ahead.x) < 2.2) q.z = Math.max(q.z, ahead.z + 6)
      }
      u.marker.material.color.set(u.until > t ? 0xffc343 : 0xff3535)
      if (q.z <= -240) return 'Rival reached the finish'
      if (Math.abs(gap) < closest && u.until < t) {
        target = u
        closest = Math.abs(gap)
      }
      if (t > u.until && t > u.hit && Math.abs(q.z - p.z) < 4.2 && Math.abs(q.x - p.x) < 2.1) {
        hazardImpact(0, Math.sign(q.x - p.x) || 1)
        u.hit = t + 1.4
        u.until = t + 0.8
      }
    }
    if (target && support.includes(0) && t >= jam && closest < 55) {
      target.until = t + 1.8
      jam = t + 5
    }
    return ''
  }
  function rank() {
    let n = 1
    for (const u of roster) if (!u.ally && u.model.root.position.z < player.root.position.z) n++
    return n
  }
  return { start, step, gate, pulse, rank, hide: () => (root.visible = false) }
}
