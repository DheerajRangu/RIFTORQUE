import assert from 'node:assert/strict'
import {
  beginMayhem,
  truck as t,
  mayhemStep,
  flip,
  cars,
  walls,
  cops,
  won,
  prize,
  mayhemLive,
  purchase,
  upgradeCost,
} from '../src/mayhem-rules.ts'
import { paradise, clearParadise } from '../src/paradise-rules.ts'
const gas = new Set(['KeyW']),
  idle = new Set(),
  stock = [0, 0, 0]
for (const hz of [15, 30, 60, 90, 120]) {
  const count = Math.ceil(90 / hz)
  const tick = (keys) => {
    for (let i = 0; i < count; i++) mayhemStep(1 / (count * hz), keys)
  }
  for (const map of [0, 1]) {
    beginMayhem(map, stock)
    tick(idle)
    assert.equal(paradise.left, 45)
    assert(!flip())
    for (let i = 0; i < 46 * hz; i++) {
      tick(t.broken ? idle : gas)
      if (t.air && !t.flip) {
        assert(flip())
        assert(!flip())
      }
    }
    assert.equal(paradise.left, 0)
    assert.equal(t.crushed, 10)
    assert.equal(t.flips, 1)
    assert.equal(t.broken, 1)
    assert.equal(t.score, 7050)
    assert(t.damage > 0)
    assert(won())
    assert.equal(prize(), 4820)
    const points = t.score
    tick(gas)
    assert.equal(t.score, points)
    beginMayhem(map, stock)
    assert(cars.every((c) => c.age < 0) && walls.every((w) => w.age < 0))
    assert(!cops.some((c) => c.on))
    assert.equal(t.score, 0)
    assert.equal(prize(), 0)
    paradise.started = true
    paradise.left = 33
    Object.assign(cops[1], { x: 0, z: t.z - 3, on: true })
    t.v = 25
    tick(gas)
    assert.equal(t.rammed, 1)
    assert.equal(t.damage, 0)
    assert(!cops[1].on && cops[1].down > 0)
    t.damage = 99
    t.inv = 0
    t.v = 26
    t.z = -135.99
    tick(gas)
    assert.equal(t.damage, 100)
    assert.equal(prize(), 0)
  }
  beginMayhem(0, [3, 3, 3])
  for (let i = 0; i < hz; i++) tick(gas)
  const tuned = t.v
  beginMayhem(0, stock)
  for (let i = 0; i < hz; i++) tick(gas)
  assert(t.v < tuned)
  clearParadise()
  assert(!mayhemLive())
}
const wallet = { credits: 599, truckParts: [0, 0, 0] }
assert(!purchase(wallet, 0))
assert(!purchase(wallet, 5))
wallet.credits = 10800
for (let i = 0; i < 3; i++) {
  for (const cost of [600, 1200, 1800]) {
    assert.equal(upgradeCost(wallet.truckParts[i]), cost)
    assert(purchase(wallet, i))
  }
  assert(!purchase(wallet, i))
}
assert.equal(wallet.credits, 0)
assert.deepEqual(wallet.truckParts, [3, 3, 3])
console.log('Truck jumps, damage, police, both layouts, rewards, resets and upgrades passed')
