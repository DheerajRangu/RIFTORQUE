import assert from 'node:assert/strict'
import {invasion as s,beginInvasion,advanceInvasion,disrupt,inRange,exitZ} from '../src/invasion-rules.ts'
for(const hz of [15,30,60,90]){
  for(let breaks=2;breaks<=4;breaks++){
    beginInvasion()
    assert(!disrupt())
    let result
    for(let z=1240;s.active && z>exitZ-10;z-=80/hz){
      result=advanceInvasion(1/hz,815,98,z)
      if(inRange() && s.index<breaks){assert(disrupt());assert(!disrupt())}
    }
    assert.equal(s.broken,breaks)
    assert.equal(result.title,breaks===2?'Too many locks missed':'Invasion escaped')
    assert.equal(result.pay,breaks===2?0:breaks===3?1310:1610)
    assert.equal(advanceInvasion(.1,815,98,-1100),undefined)
  }
}
beginInvasion()
for(let i=0;i<29;i++)advanceInvasion(.1,815,98,850)
assert.equal(advanceInvasion(.11,815,98,850).title,'Captured')
beginInvasion()
assert.equal(advanceInvasion(61,815,98,1000).title,'Out of time')
beginInvasion()
assert.equal(advanceInvasion(.1,815,35,1050).title,'Outside flight corridor')
console.log('PASS locks, cooldown protection, payout, failure and restart')
