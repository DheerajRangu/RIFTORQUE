import assert from 'node:assert/strict'
import { crews, accessible, contract, award, pace } from '../src/empire-rules.ts'
import { worldCount, realms } from '../src/realms.ts'
const best = Array(worldCount).fill(0)
const maps = crews.flatMap((c) => c.maps)
assert.deepEqual(
  maps.toSorted((a, b) => a - b),
  best.map((_, i) => i),
)
for (const [i, crew] of crews.entries()) {
  let credits = 0
  for (const [rank, map] of crew.maps.entries()) {
    const c = contract(map)
    assert.equal(c.prize, 12 + i)
    assert.equal(c.boss, rank === crew.maps.length - 1)
    assert.equal(c.driver, crew.drivers[rank])
    assert.ok(accessible(best, map))
    if (!c.boss) assert.ok(!accessible(best, crew.maps[rank + 1]))
    const cost = map < 3 ? [0, 450, 850][map] : realms[map - 3].cost
    credits -= cost
    assert.ok(credits >= 0)
    assert.equal(award(map, true, true, 1) - award(map, true, false, 0), 3 * c.fee + 25)
    assert.ok(award(map, true, false, 0) > award(map, false, false, 0))
    for (const bend of [0, 0.5, 1]) {
      const speed = pace(i, rank, c.boss, 0.8, bend, false)
      assert.ok(speed > 15 && speed < 100)
      assert.ok(pace(i, rank, c.boss, 0.8, bend, true) > speed)
    }
    credits += award(map, true, false, 0)
    best[map] = 70
  }
}
assert.ok(!accessible(best, worldCount))
console.log(
  worldCount,
  'worlds covered once, four crews, boss keys, progression, world costs, repeat and stake pay passed',
)
