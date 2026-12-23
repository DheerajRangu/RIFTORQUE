import assert from 'node:assert/strict'
import {rescues,pickup,danger,payout,phase,waveFront} from '../src/rescue-rules.ts'
assert.deepEqual(Array.from({length:8},(_,i)=>i).filter(pickup),[2,5])
assert.equal(waveFront(0,0)-1360,70)
assert.ok(waveFront(4,0)<1360)
assert.ok(waveFront(4,30)<waveFront(4,0))
assert.equal(danger(1,0,4),true)
assert.equal(danger(1,0,5),false)
for(const [id,start,end] of [[2,1.6,3.6],[3,2,3.4]]){
 assert.ok(!danger(id,start-.01,0))
 assert.ok(danger(id,start,0))
 assert.ok(!danger(id,end,0))
 assert.ok(!danger(id,start,6))
}
assert.equal(phase(4,0),0)
for(const i of rescues.keys())assert.equal(payout(i,true)-payout(i,false),1500)
console.log('Rescue thresholds and rewards OK')
