import assert from 'node:assert/strict'
import { contracts, scanners, scan, heistPay } from '../src/heist-rules.ts'
import { worlds, routeFor } from '../src/league.ts'
import { cars } from '../src/garage.ts'
for (const [i, c] of contracts.entries()) {
  assert.equal(worlds[c.map].cost, 0)
  assert(cars[c.car].power)
  if (c.map) assert(routeFor(c.map).length > 120)
  assert.equal(heistPay(i, true, 0, 3), c.pay + 850)
  assert.equal(heistPay(i, false, 100, 0), Math.floor(0.35 * c.pay))
  for (const hz of [15, 30, 60, 90]) {
    let z = 260,
      step = 0
    while (z > -254 && step < 3) {
      const x = c.lanes[step],
        next = z - 94 / hz
      const hit = scan(x, z, x, next, scanners[step], x)
      if (hit !== undefined) {
        assert(hit)
        step++
      }
      z = next
    }
    assert.equal(step, 3)
  }
}
assert.equal(scan(-4, 1, 4, -3, 0, -4), true)
assert.equal(scan(4, 1, 4, -3, 0, -4), false)
assert.equal(scan(4, -1, 4, 2, 0, 4), undefined)
console.log('3 heists, scanner sweeps, misses, reverse and payouts OK')
