import * as T from 'three'
import assert from 'node:assert/strict'
import { impactBlood } from '../src/impact-blood.ts'
for (const mobile of [true, false]) {
  const scene = new T.Scene()
  const fx = impactBlood(scene, mobile, () => 0.25)
  const spray = scene.getObjectByName('Impact droplets')
  const stains = scene.getObjectByName('Impact stains')
  const dt = 1 / 30
  for (let i = 0; i < 70; i++) {
    fx.burst(12, 1, 45, 0, -10, 1, false)
    fx.tick(dt, 0)
    for (const m of [spray, stains]) {
      assert.ok(m.count <= m.instanceMatrix.count)
      assert.ok(m.instanceMatrix.array.subarray(0, m.count * 16).every(Number.isFinite))
    }
  }
  for (let i = 0; i < 60; i++) fx.tick(dt, 0)
  assert.equal(spray.count, 0)
  assert.ok(stains.count > 0)
  for (let i = 0; i < stains.count; i++)
    assert.ok(Math.abs(stains.instanceMatrix.array[16 * i + 13] - 0.259) < 1e-6)
  fx.clear()
  for (const rain of [0, 1]) {
    fx.burst(13, 0.42, 25, 1, 3, 0.9, false, true)
    for (let i = 0; i < 270; i++) fx.tick(dt, rain)
    assert.equal(stains.visible, !rain)
    for (let i = 0; i < 600; i++) fx.tick(dt, rain)
    assert.equal(stains.count, 0)
  }
}
console.log('Mobile and desktop pools, surface height, weather fading and cleanup passed')
