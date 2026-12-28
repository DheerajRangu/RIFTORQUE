import assert from 'node:assert/strict'
import {companions, visit, martPhase, visitorNearDoor, witness} from '../src/kasumi-life.ts'

for(let n=0;n<=48*60;n++){
  const t=n/60
  for(const second of [false,true]){
    const v=visit(martPhase(t,second))
    const last=visit(martPhase(t-1/60,second))
    assert(Math.hypot(v.x-last.x,v.z-last.z)<.04)
    // Clear the outer lip of the 1.1 m wide planters even at the turn.
    for (const bed of [32,38,44]) {
      if (Math.abs(v.z-bed)<1.55) assert(-v.x>12.8)
    }
    if(Math.abs(v.x+16)<.5){
      assert(visitorNearDoor(t))
      assert.equal(v.z,39.2)
    }
  }
  const a=companions(t,false), b=companions(t,true)
  assert.equal(a.z,b.z)
  assert(b.x-a.x>1)
  assert(a.x>12.8 && b.x<14.7)
  assert.equal(Number(a.speaking)+Number(b.speaking),Number(a.waiting))
}
assert(visit(24).bag && !visit(7).bag)
assert.equal(witness(0,6,67),0)
assert.equal(witness(1,6,67),2)
assert.equal(witness(1,20,67),1)
assert.equal(witness(1,30,67),0)
assert.equal(witness(4,6,67),0)
console.log('Kasumi visits, door timing, walking pairs and impact response passed')

import { clearCrossing } from '../src/kasumi-life.ts'
for (const hz of [15,30,60,90]) {
  for (const metres of [26, 43]) {
    let u = 0, arrival = Infinity
    for (let i=0;i<=20*hz;i++) {
      const t = i/hz, scheduled = Math.min(1,t/16)
      const next = clearCrossing(u,scheduled,t>=2 && t<3,1/hz,metres,72)
      assert(next>=u && next<=1)
      assert((next-u)*metres*hz <= 3.701)
      if (next===1) arrival=Math.min(arrival,t)
      u=next
    }
    assert(arrival<13)
    assert.equal(clearCrossing(u,0,true,1/hz,metres,72),0)
    assert.equal(clearCrossing(.4,.401,false,1/hz,metres,72),.401)
  }
}
console.log('Straight and diagonal evacuation, kerb hold and phase rollover passed at 15–90 Hz')
