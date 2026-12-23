import assert from 'node:assert/strict'
import { ImpactRig } from '../src/impact-rig.ts'
import { abandoned, beginOutbreak, run, stepOutbreak, wreckMotion, zone } from '../src/outbreak-rules.ts'
import { paradise } from '../src/paradise-rules.ts'

const rig = new ImpactRig()
const reference = []
for (const hz of [15, 30, 60, 90, 120]) {
  for (const speed of [6, 13, 21]) {
    rig.launch(31, speed)
    const initial = rig.points[2].clone()
    for (let frame = 0; frame < hz; frame++) {
      rig.advance(1 / hz)
      for (const p of rig.points) assert(Number.isFinite(p.length()) && p.y >= 0.05)
      assert(Math.abs(rig.points[0].distanceTo(rig.points[1]) - 0.422) < 0.04)
    }
    assert(rig.points[2].y < 0.45)
    if (hz === 15) reference[speed] = rig.points.map((p) => p.clone())
    else rig.points.forEach((p, i) => assert(p.distanceTo(reference[speed][i]) < 0.0001))
    rig.launch(31, speed)
    assert(rig.points[2].equals(initial))
  }
  beginOutbreak(0)
  paradise.started = true
  const w = abandoned[0]
  const z = zone().pickup + w.z
  assert(stepOutbreak(1 / hz, w.x, z, 40, false) > 0)
  assert(w.hit && wreckMotion(w) === 0)
  let slide = 0
  for (let frame = 0; frame < hz; frame++) {
    stepOutbreak(1 / hz, 0, 880, 0, false)
    assert(wreckMotion(w) >= slide)
    slide = wreckMotion(w)
  }
  assert(slide === 1)
  beginOutbreak(0)
  assert.equal(wreckMotion(w), 0)
}
console.log('Impact rig, floor constraints, timing, wreck response and reset passed at 15–120 Hz')
