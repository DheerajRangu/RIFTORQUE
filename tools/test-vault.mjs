// Node 24. Use the real World Tour splines, without a browser or a GPU.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Vector3 } from 'three'
import {
  vault as v,
  startRun,
  clearRun,
  chargeDrift,
  droneStrike,
  canHack,
  runPulse,
  runFrame,
  runPay,
  settleRun,
  loseRun,
} from '../src/vault.ts'

registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith('./') && !id.endsWith('.ts') && ctx.parentURL?.includes('/src/')) id += '.ts'
    return next(id, ctx)
  },
})
let data = JSON.stringify({ credits: 913, times: [18, 20], worlds: [0, 1] })
globalThis.localStorage = { getItem: () => data, setItem: (_, value) => (data = value) }
const { routeFor, worlds } = await import('../src/league.ts')
const { garage, earn } = await import('../src/garage.ts')
assert.equal(garage.credits, 913)
assert.equal(garage.vaultClears, 0)
const d = { speed: 30, flying: false, folded: false, damage: 0, fuel: 100, yaw: 0, shake: 0 }
const tick = (p = v.target.clone(), dt = 1 / 30, jam = false, guard = false, sight = true) =>
  runFrame(dt, p, d, 0, jam, guard, () => sight)
function begin(map) {
  d.flying = d.folded = false
  d.damage = 0
  d.fuel = 100
  startRun(map, routeFor(map))
  tick(routeFor(map)[0])
  assert.equal(v.time, 0)
  assert.equal(v.contact, false)
  runPulse(routeFor(map)[0], d)
  assert.equal(v.phase, 'intercept')
  v.started = true
  const p = map === 1 ? new Vector3(0, 0, 333) : routeFor(map)[11]
  tick(p)
  assert.equal(v.contact, true)
  runPulse(p, d)
  assert.equal(v.phase, 'relay')
  return p
}
let amount = 913,
  unlocks = 0
for (let map = 1; map < worlds.length; map++)
  for (const sky of [false, true]) {
    begin(map)
    assert.equal(tick(), 'gate')
    if (sky) {
      d.flying = true
      assert.equal(tick(), 'none')
      assert.equal(tick(v.target.clone().setY(42)), 'escalate')
      assert.equal(v.limit, 110)
      d.folded = true
      assert.equal(tick(), 'none')
      d.folded = false
      for (let i = 0; i < 2; i++) assert.equal(tick(), 'gate')
    }
    assert.equal(tick(), 'finish')
    const win = settleRun(garage, earn)
    assert.ok(win.best)
    if (win.unlocked) unlocks++
    amount += runPay(map, false) * (sky ? 2 : 1)
    assert.equal(settleRun(garage, earn), undefined)
    assert.equal(JSON.parse(data).credits, amount)
  }
assert.equal(unlocks, 1)
assert.equal(garage.vaultClears, 28)
const reloaded = (await import('../src/garage.ts?reload')).garage
assert.deepEqual(garage, reloaded)
const p = begin(1)
for (let i = 0; i < 100; i++) tick(p, 0.1, false, false, false)
assert.equal(v.lock, 0)
for (let i = 0; i < 50; i++) tick(p, 0.1, true)
assert.equal(d.damage, 0)
for (let i = 0; i < 50; i++) tick(p, 0.1, false, true)
assert.equal(d.fuel, 100)
for (let i = 0; i < 80; i++) tick(p, 0.1)
assert.equal(d.damage, 9)
assert.equal(d.fuel, 66)
chargeDrift(2, 1)
assert.equal(runPulse(p, d), true)
assert.equal(v.charge, 0)
assert.equal(v.sleep, 9)
assert.equal(d.fuel, 100)
for (let i = 0; i < 150 && !canHack(); i++) tick(p, 0.1)
assert.ok(canHack())
runPulse(p, d)
assert.equal(v.ally, 8)
const police = [8, 6, 4, 110].map((x) => ({
  root: { position: v.drone.clone().addScalar(x) },
  active: x !== 4,
}))
const sight = () => true
assert.equal(
  droneStrike(police, () => false),
  undefined,
)
assert.equal(droneStrike(police, sight), police[1])
police[1].active = false
assert.equal(droneStrike(police, sight), undefined)
tick(p, 1.5)
assert.equal(droneStrike(police, sight), police[0])
tick(p, 1.5)
assert.equal(droneStrike(police, sight), undefined)
assert.equal(v.shots, 0)
tick(p, 5)
assert.equal(v.ally, 0)
for (const reason of ['Busted', 'Time expired', 'Wrecked']) {
  begin(3)
  if (reason === 'Busted') loseRun(reason)
  else if (reason === 'Wrecked') {
    d.damage = 100
    tick()
  } else tick(p, 65)
  assert.equal(v.reason, reason)
  assert.equal(settleRun(garage, earn), undefined)
  assert.equal(garage.credits, amount)
}
clearRun()
assert.equal(v.phase, 'off')
d.damage = 0
d.flying = true
startRun(1, routeFor(1))
const span = new Vector3(290, 22, 333)
runFrame(1 / 30, span, d, 330, false, false, () => true)
assert.ok(v.contact)
runFrame(1 / 30, span, d, 593, false, false, () => true)
assert.equal(v.reason, 'Train escaped')
clearRun()
console.log(
  '28 Vault routes, save migration and reload, payouts, drone, guard, drift, failure and reset passed',
)

