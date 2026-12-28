import assert from 'node:assert/strict'
import {roof, resetRoof, roofs, roofX, floorY, roofStep, rise} from '../src/roof-run.ts'
assert.equal(rise(24),0)
assert.equal(rise(0),4)
for(const hz of [15,30,60,90]){
  const dt=1/hz
  for(const combo of [false,true]){
    resetRoof(true)
    let z=1700, sum=0, rewards=0
    for(let i=0;i<15*hz && roof.active;i++){
      const y=roofStep(roofX,z,0,-50,dt,combo,combo && roof.duration>0 && roof.air/roof.duration>.4)
      assert(y>=floorY && y<floorY+19)
      z-=dt*50
      if(roof.reward){sum+=roof.reward; rewards++}
    }
    assert(roof.exit && !roof.active)
    assert.equal(rewards,2)
    assert.equal(sum,combo?450:240)
    assert.equal(sum,roof.total)
  }
  resetRoof(true)
  for(let z=roofs[0].edge;roof.active;z-=10*dt)roofStep(roofX,z,0,-10,dt,false,false)
  assert.equal(roof.total,0)
  resetRoof(true)
  roofStep(roofX+9,1700,0,-45,dt,false,false)
  assert(roof.exit && !roof.reward)
  resetRoof()
  assert(!roof.active && !roof.exit && !roof.total)
}
console.log('Skyline Relay rewards, combo, short jump, edge recovery and reset passed at 15–90 Hz')
