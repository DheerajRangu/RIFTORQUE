import assert from 'node:assert/strict'
import { gear, stock, restoreStock, purchase, unlocked, legendPay, pace } from '../src/arsenal-rules.ts'
import { mineContact } from '../src/combat-rules.ts'
const s = stock()
assert.deepEqual(restoreStock(), s)
assert.deepEqual(restoreStock({ times: [0, 2], style: 1, ranks: [4, -1, '1', 2], rail: true }), s)
let credits = 11700
for (const [i, g] of gear.entries()) {
  for (const cost of g.cost) {
    assert.equal(purchase(s, i, cost - 1), 0)
    assert.equal(purchase(s, i, credits), cost)
    credits -= cost
  }
  assert.equal(purchase(s, i, 99999), 0)
}
assert.equal(credits, 0)
assert.ok(s.rail)
for (let i = 0; i < 4; i++) {
  assert.ok(unlocked(s, i))
  assert.ok(!unlocked(s, i + 1))
  assert.equal(legendPay(i, true, 5) - legendPay(i, false, 0), 3500)
  s.times[i] = 30 + i
  s.style = i
  assert.deepEqual(restoreStock(JSON.parse(JSON.stringify(s))), s)
}
assert.ok(pace(0, 1, 1300) > pace(0, 5, 1300))
assert.ok(pace(3, 7, 1510) > pace(3, 7, 1490))
assert.ok(mineContact(9, 0, 0, 10) && !mineContact(9, 0, 0))
console.log('Arsenal purchases, save, ladder and rewards passed')
