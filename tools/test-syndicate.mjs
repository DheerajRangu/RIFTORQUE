import assert from 'node:assert/strict'
import {
  company,
  readCompany,
  available,
  revenue,
  buyAsset,
  dispatch,
  advanceCompany,
  canFight,
  warPay,
} from '../src/syndicate-rules.ts'
const s = company()
assert.deepEqual(readCompany({ jobs: [60, 1, 2], level: 3, base: 9, staff: -1, shops: 7 }), s)
assert.equal(canFight(s, 0), false)
assert.equal(buyAsset(s, 'staff', 0, 0, 0), 0)
assert.equal(buyAsset(s, 'staff', 0, 0, 0), -1)
assert.equal(canFight(s, 0), true)
assert.equal(canFight(s, 1), false)
assert.ok(dispatch(s, 0))
assert.ok(!dispatch(s, 0))
assert.equal(canFight(s, 0), false)
assert.equal(advanceCompany(s, 15), 0)
assert.deepEqual(readCompany(s), s)
assert.equal(advanceCompany(s, 45), 550)
assert.equal(advanceCompany(s, 90), 0)
assert.deepEqual(available(s), [0])
assert.equal(buyAsset(s, 'base', 1, 9000, 1), -1)
assert.equal(buyAsset(s, 'base', 0, 999, 1), -1)
for (let i = 0; i < 3; i++) {
  assert.equal(buyAsset(s, 'shops', i, 9000, 1), -1)
  assert.equal(buyAsset(s, 'base', 0, 9000, 1), [1000, 2500, 4500][i])
  assert.ok(buyAsset(s, 'shops', i, 9000, 1) > 0)
  assert.equal(buyAsset(s, 'shops', i, 9000, 1), -1)
}
assert.equal(buyAsset(s, 'base', 0, 9999, 1), -1)
assert.equal(buyAsset(s, 'base', 2, 0, 5), 0)
assert.equal(s.level, 3)
assert.equal(revenue(s), 490)
for (let i = 0; i < 4; i++) {
  assert.ok(canFight(s, i))
  const pay = warPay(s, i)
  s.wins |= 1 << i
  assert.equal(pay - warPay(s, i), 2500)
}
for (const hz of [15, 30, 60, 90]) {
  const a = readCompany(s)
  for (const i of [1, 2]) buyAsset(a, 'staff', i, 5000, 5)
  for (const i of [0, 1, 2]) dispatch(a, i)
  let sum = 0
  for (let f = 0; f <= 120 * hz; f++) sum += advanceCompany(a, 1 / hz)
  assert.equal(sum, 490 * 4 + 550 + 1100 + 1750)
  assert.deepEqual(available(a), [0, 1, 2])
}
console.log('Recruitment, cooldowns, income, HQ upgrades, relocation and war progression passed')
