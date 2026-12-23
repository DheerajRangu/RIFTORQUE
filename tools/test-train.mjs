import assert from 'node:assert/strict'
import {
  trainLive,
  run,
  startTrain,
  trainAction,
  command,
  ride,
  engine,
  trainPay,
  cutAge,
  spanAge,
  trainPosition,
  travelStep,
} from '../src/train-rules.ts'
import { trainX } from '../src/basin-map.ts'
import { advanceBlasts, clearParadise, ignite, paradise as mode } from '../src/paradise-rules.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 90, 120]) {
  const dt = 1 / hz
  function tick(gas = true) {
    advanceBlasts(travelStep(dt), noop, noop)
    ride(dt, gas)
  }
  function board() {
    startTrain()
    tick()
    assert.equal(mode.left, 26)
    assert(!ignite(0))
    assert(!command(-60, 365))
    mode.started = true
    for (let i = 0; i < 8 * hz; i++) tick()
    assert(!command(0, 500))
    assert(command(0, 370))
    assert(!command(0, 370))
  }
  function reachCab() {
    board()
    let jumps = 0
    for (let i = 0; i < 16 * hz; i++) {
      tick()
      const a = trainAction(run.x, run.z)
      if (a === 'Jump') {
        assert(command(run.x, run.z))
        assert(!command(run.x, run.z))
        jumps++
      }
      if (a === 'Brake') break
    }
    assert.equal(jumps, 3)
    assert.equal(run.cuts, 3)
    for (let i = 0; i <= 10; i++) assert.equal(cutAge(i) >= 0, i >= 3)
    assert.equal(trainAction(run.x, run.z), 'Brake')
  }
  reachCab()
  const at = engine()
  assert(command(run.x, run.z))
  assert(!command(run.x, run.z))
  assert.equal(trainPay(), 0)
  for (let i = 0; i < 2 * hz + 1; i++) tick()
  assert(Math.abs(engine() - at - 20) < 0.001)
  assert(run.stopped && trainPay() >= 7500)
  board()
  for (let i = 0; i < 6 * hz; i++) tick(false)
  assert.equal(run.loss, 'Bridge collapsed')
  assert.equal(trainPay(), 0)
  board()
  for (let i = 0; i < 12 * hz; i++) {
    tick()
    if (run.cuts < 1) command(run.x, run.z)
  }
  assert.equal(run.loss, 'Bridge collapsed')
  assert(spanAge(1) >= 0)
  reachCab()
  mode.left = 0.5
  command(run.x, run.z)
  for (let i = 0; i < 2 * hz; i++) tick()
  assert.equal(run.loss, 'Train reached town')
  assert.equal(trainPay(), 0)
  startTrain()
  mode.started = true
  for (let i = 0; i < 13 * hz; i++) tick()
  assert.equal(run.loss, 'Boarding window missed')
  clearParadise()
  assert(!trainLive())
  assert.equal(trainPosition(32), trainX(32))
  assert.equal(spanAge(0), -1)
}
console.log(
  'Boarding, repeat input, cargo, both bridge failures, braking distance, timeout and reset passed',
)
