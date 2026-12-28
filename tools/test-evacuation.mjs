import assert from 'node:assert/strict'
import {squall} from '../src/squall.ts'
import {crossingAlert, floodGap, escapeAlong, handoff} from '../src/evacuation.ts'
import {advanceSignals, resetSignals, crossingTime, centralLight, evacuationHold} from '../src/signals.ts'

Object.assign(squall,{x:0,z:-21,waterZ:32,intensity:1})
assert(crossingAlert())
for(const dir of [-1,1]) {
  assert.equal(floodGap(true,dir,0,-dir*50),0)
  assert.equal(floodGap(true,dir,0,-dir*90),23)
  assert.equal(floodGap(true,dir,100,-dir*50),32)
  assert.equal(floodGap(true,dir,0,-dir*16),0)
  assert.equal(floodGap(true,dir,0,dir*7),Infinity)
  assert.equal(floodGap(false,dir,160,20),Infinity)
  assert.equal(escapeAlong(true,dir*26,12,dir*80),dir)
  assert.equal(escapeAlong(false,dir*25,12,dir*80),dir)
}
assert.equal(floodGap(false,-1,0,101),10)
assert.equal(floodGap(false,1,0,-59),10)
squall.z=12
assert.equal(escapeAlong(false,19,12,80),0)
squall.z=-21
for(const hz of [15,30,60,90]) {
  resetSignals()
  for(let i=0;i<9*hz;i++) {
    advanceSignals(1/hz,true)
    assert.equal(centralLight(true),'red')
    assert.equal(centralLight(false),'red')
  }
  assert.equal(crossingTime(),21)
  advanceSignals(1/hz,false)
  assert.equal(centralLight(false),'green')
  assert(!evacuationHold)
  advanceSignals(1/hz,true)
  resetSignals()
  assert(!evacuationHold)
  assert.equal(crossingTime(),5)
  let prev=handoff(14)
  for(let i=1;i<=9*hz;i++){
    const k=handoff(14+i/hz)
    assert(k.y>=prev.y&&k.z>=prev.z&&k.x>=prev.x)
    assert(Math.hypot(k.x-prev.x,k.y-prev.y,k.z-prev.z)*hz<3.8)
    prev=k
  }
  assert(prev.y>.98&&prev.z>7&&Math.abs(prev.x-7.55)<.3)
}
squall.intensity=0
assert(!crossingAlert())
assert.equal(floodGap(true,1,0,-16),Infinity)
assert.equal(escapeAlong(true,26,12,80),0)
console.log('Evacuation, road closure, signal recovery, reset and supply handoff passed at 15–90 Hz')
