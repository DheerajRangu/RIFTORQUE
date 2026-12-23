import assert from 'node:assert/strict'
import { roadside } from '../src/roadside.ts'
import { worlds, routeFor, linkFor } from '../src/league.ts'
import { Line3, Vector3 } from 'three'

assert.equal(worlds.length, 15)
for (let id = 1; id < worlds.length; id++) {
  const path = routeFor(id),
    link = linkFor(id)
  const shortcut = new Line3(...link)
  const target = new Vector3()
  const mats = new Set(['hot', 'alloy', 'bright', 'solar'])
  let count = 0
  const put = (key, x, y, z, w, h, d) => {
    assert(mats.has(key))
    assert([x, y, z, w, h, d].every(Number.isFinite))
    assert(w > 0 && h > 0 && d > 0)
    const p = new Vector3(x, 0, z)
    assert(shortcut.closestPointToPoint(p, true, target).distanceTo(p) > 8)
    count++
  }
  roadside(id, path, put, (key) => mats.add(key), link)
  assert(count > 0)
  console.log(worlds[id].name, count)
}
