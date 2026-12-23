import assert from 'node:assert/strict'
import {
  sites,
  ledger,
  advance,
  collect,
  settle,
  restoreLedger,
  income,
  owns,
  paceFor,
} from '../src/takeover-rules.ts'
assert.deepEqual(restoreLedger({ raid: 2, seconds: -4, owned: -1, bank: Infinity }), ledger())
for (const hz of [15, 30, 60, 90]) {
  const s = ledger()
  advance(s, 200)
  assert.equal(s.bank, 0)
  for (const i of sites.keys()) {
    assert.equal(settle(s, i, false, false), 0)
    assert.ok(settle(s, i, false, true) > 0)
    assert.equal(settle(s, i, false, true), 0)
    assert.ok(paceFor(i, true) > paceFor(i, false))
  }
  assert.equal(income(s), 425)
  for (let i = 0; i <= 180 * hz; i++) advance(s, 1 / hz)
  assert.equal(s.raid, 0)
  assert.equal(income(s), 380)
  assert.deepEqual(restoreLedger(s), s)
  assert.equal(collect(s), 2550)
  assert.equal(collect(s), 0)
  advance(s, 30)
  assert.equal(s.bank, 380)
  assert.ok(settle(s, 0, true, true) > 0)
  assert.equal(settle(s, 0, true, true), 0)
  assert.equal(s.defences, 1)
  advance(s, 180)
  assert.equal(s.raid, 1)
  assert.equal(settle(s, 1, true, false), 0)
  assert.equal(owns(s, 1), false)
  assert.ok(settle(s, 1, false, true) > 0)
  advance(s, 3600)
  assert.equal(s.bank, 25000)
}
console.log(
  'Territory payouts, raid rotation, cap, loss, duplicate collection, recovery and saves passed at 15–90 Hz',
)
