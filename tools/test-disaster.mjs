import assert from 'node:assert/strict'
import { hazards, crossing } from '../src/disaster-path.ts'
for (const [i, { z, y, h }] of hazards.entries()) {
  for (const side of [-1, 1]) {
    const from = { x: -480 + 4 * side, y, z: z + 5 }
    const to = { ...from, z: z - 6 }
    const test = (a, b) => crossing(a, b, -480, i, side)
    assert.equal(test(from, to), 'hit')
    assert.equal(test(to, from), undefined)
    assert.equal(test(from, { ...to, z: z + 1 }), undefined)
    assert.equal(test({ ...from, y: y + h + 1 }, { ...to, y: y + h + 1 }), 'clear')
    assert.equal(test({ ...from, x: -480 - side * 3 }, { ...to, x: -480 - side * 3 }), 'clear')
    assert.equal(test({ ...from, x: -440 }, { ...to, x: -440 }), 'bypass')
    assert.equal(test({ ...from, z }, to), undefined)
  }
}
console.log('5 hazards, both sides, fast crossings, vertical clearance and bypass passed')
