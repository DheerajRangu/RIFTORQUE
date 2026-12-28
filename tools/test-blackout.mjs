import assert from 'node:assert/strict'
import { paradise as mode, advanceBlasts, clearParadise, ignite } from '../src/paradise-rules.ts'
import {
  beginBlackout,
  stepBlackout,
  blackout as run,
  activate,
  patrols,
  generators,
  payout,
  live,
} from '../src/blackout-rules.ts'
const noop = () => {}
for (const hz of [15, 30, 60, 120]) {
  const dt = 1 / hz
  beginBlackout()
  stepBlackout(3, 0, 680)
  assert.equal(run.lock, 0)
  assert(!ignite(0))
  mode.started = true
  for (let z = 850; z > 110; z -= 42 * dt) {
    advanceBlasts(dt, noop, noop)
    if (activate(2, z)) assert(!activate(2, z))
    stepBlackout(dt, 2, z)
    if (run.below) break
  }
  assert(run.below)
  assert(patrols.every((p) => p.jammed))
  assert.equal(run.lock, 0)
  for (let z = 260; z > -268; z -= 45 * dt) {
    advanceBlasts(dt, noop, noop)
    if (activate(0, z)) assert(!activate(0, z))
    stepBlackout(dt, 0, z)
  }
  assert(run.escaped)
  assert(generators.every((g) => g.on))
  assert(payout() >= 8100)
  beginBlackout()
  assert(!run.escaped && !run.restored && !run.below)
  mode.started = true
  for (let i = 0; i < 2 * hz; i++) stepBlackout(dt, 0, 680)
  assert.equal(run.lock, 1)
  assert.equal(payout(), 0)
  beginBlackout()
  mode.started = true
  stepBlackout(dt, 15, 110)
  assert(!run.below)
  stepBlackout(dt, 0, 110)
  activate(0, 140)
  stepBlackout(dt, 0, -255)
  assert.equal(payout(), 0)
  beginBlackout()
  mode.started = true
  stepBlackout(dt, 0, 110)
  activate(0, 140)
  activate(0, 10)
  stepBlackout(dt, 0, -255)
  assert(payout() > 0)
  advanceBlasts(41, noop, noop)
  assert.equal(payout(), 0)
  clearParadise()
  assert(!live())
}
console.log('Blackout detection, generator count, timer, retry and scoring OK')
beginBlackout()
mode.started=true
for(const [i,z] of [770,570,330].entries()){
  stepBlackout(.02,2,z)
  assert.equal(run.count,i+1)
  assert.equal(run.flash,1)
  stepBlackout(.5,2,z+5)
  assert.equal(run.flash,0)
  assert.equal(run.count,i+1)
}
beginBlackout()
assert.equal(run.count,0)
assert.equal(run.flash,0)
