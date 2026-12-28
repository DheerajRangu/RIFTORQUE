import assert from 'node:assert/strict'
import {
  rearSiren, followLimit,
  clearSignals,
  signals,
  signal,
  strobes,
  approaching,
  crossingGap,
} from '../src/street-response.ts'
signal(20, 0, 30, 0, 15, true, 1300)
const unit = signals[0]
assert.equal(crossingGap(unit, true, 1, 0, 0, 2, 10), 14)
assert.equal(crossingGap(unit, true, -1, 40, 0, 2, 10), 14)
assert.equal(crossingGap(unit, true, 1, 0, 0, 2, 25), Infinity)
assert.equal(crossingGap(unit, true, 1, 18, 0, 2, 10), Infinity)
assert.equal(approaching(20, 10), unit)
assert.equal(approaching(20, 33), undefined)
signal(9, 0, 21, Math.PI / 2, 10, false, 522)
assert.equal(crossingGap(signals[1], false, 1, 0, -11, 4, 10), 13)
signal(0, 8, 1, 0, 10, true, 65)
assert.equal(approaching(0, 0), signals[1])
assert.deepEqual(
  strobes.map((s) => s.w),
  [-1, 1],
)
clearSignals()
assert.equal(signals.length, 0)
assert.deepEqual(
  strobes.map((s) => s.w),
  [0, 0],
)
console.log('Cross traffic, clearance, pedestrian response, light priority and reset passed')

clearSignals()
signal(2.5, 0, 14, 0, 22, true, 500)
assert.equal(rearSiren(false,-1,0,2.5,0,10),1)
assert.equal(rearSiren(false,-1,20,2.5,0,10),0)
assert.equal(rearSiren(false,-1,0,7,0,10),0)
assert.equal(rearSiren(false,-1,0,2.5,5,10),0)
assert.equal(rearSiren(false,-1,0,2.5,0,25),0)
clearSignals()
signal(-14,0,2.5,-Math.PI/2,22,true,500)
assert.equal(rearSiren(true,1,0,2.5,0,10),1)
clearSignals()
assert.equal(rearSiren(true,1,0,2.5,0,10),0)
assert.equal(followLimit(5,0,10,1),10)
assert.ok(followLimit(25,1,12,1)<followLimit(25,1,12,0))
assert.equal(followLimit(8,3,10,1),Infinity)
