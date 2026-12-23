import assert from 'node:assert/strict'
import { loadout, deploy, inCone, mineContact, cooldown } from '../src/combat-rules.ts'
for (const hz of [15, 30, 60, 90]) {
  const kit = loadout()
  for (const slot of [0, 1, 2]) {
    assert.ok(deploy(kit, slot, 1))
    for (let f = 1; f < cooldown[slot] * hz; f++) assert.equal(deploy(kit, slot, 1 + f / hz), false)
  }
  assert.equal(kit.shield, 4)
  assert.equal(kit.mine, 6.5)
  for (const slot of [0, 1, 2]) assert.ok(deploy(kit, slot, 1 + cooldown[slot]))
  kit.armour[0]--
  assert.equal(loadout().armour[0], 2)
}
assert.ok(inCone(0, 120))
assert.ok(!inCone(0, 121))
assert.ok(!inCone(0, -1))
assert.ok(!inCone(9, 5))
assert.ok(mineContact(0, 6, 0))
assert.ok(!mineContact(0, 6.01, 0))
assert.ok(!mineContact(0, 0, 4))
console.log('Combat cooldowns, ranges, reset and deployment passed')
