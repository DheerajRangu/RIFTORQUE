import assert from 'node:assert/strict'
import { escapePrizes, getaway, pursuitTiers } from '../src/crew-chase.ts'
import { challenger } from '../src/crew-course.ts'
assert.deepEqual(pursuitTiers,[3,4,5])
const chase=getaway()
for(const i of [0,1,2]){
  chase.start(i)
  assert.equal(chase.seconds,60)
  assert.equal(chase.step(59,'',true,false),undefined)
  assert.equal(chase.seconds,1)
  assert.equal(chase.step(1,'escaped',false,false),escapePrizes[i])
  assert.equal(chase.step(0,'escaped',false,false),undefined)
  for(const args of [[61,'escaped',false,false],[61,'',true,false],[1,'busted',false,false],[1,'',false,false],[1,'escaped',false,true]]){
    chase.start(i)
    assert.equal(chase.step(...args),0)
    assert.equal(chase.prize,0)
  }
}
for (const sign of [-1,1]){
  const c=challenger(0)
  let rival
  for(let i=0;i<130;i++) rival=c.advance(1/60,{x:640,z:999},{x:640+sign*3,z:350})
  assert.ok((rival.x-640)*sign < -6)
}
console.log('Crew pursuit checks passed')
