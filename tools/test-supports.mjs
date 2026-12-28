import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { supports, loadSupport, buckling, weaken, advanceSupports } from '../src/supports.ts'
import { drivetrain } from '../src/tachometer.ts'
const tower = { id: 'corner', h: 100, x: 0, z: 0, radius: 21 }
const corner = new Vector3(21, 1, 21)
const normal = new Vector3(1, 0, 0)
const ratio = loadSupport(tower, corner, 1900, 1900)
assert(ratio > 0.83 && ratio < 1)
assert(loadSupport({ ...tower, id: 'middle' }, new Vector3(0, 1, 21), 1900, 1900) < 0.83)
assert.equal(supports.get(tower.id)[0], 0)
for (const fps of [15, 30, 60, 90]) {
  weaken(tower, corner, normal, ratio, 2)
  let cracks = 0,
    falls = 0
  for (let i = 0; i < fps * 5; i++)
    advanceSupports(
      i / fps,
      () => cracks++,
      (s, p) => {
        falls++
        assert(p.equals(corner))
      },
    )
  assert.equal(cracks, 3)
  assert.equal(falls, 1)
  assert.equal(buckling.size, 0)
}
assert(loadSupport(tower, corner, 350, 2250) > 1)
assert(drivetrain(48, false, false).rpm < drivetrain(47, false, false).rpm)
assert.equal(drivetrain(300, false, false).gear, '6')
assert.equal(drivetrain(0, false, false).gear, 'N')
console.log(
  'Support concentration, progressive fracture, frame rate independence and tachometer passed',
)
