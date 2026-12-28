import assert from 'node:assert/strict'
import {startMeteor,advanceMeteor,resolveMeteor,meteor,sites,guard,refuge} from '../src/meteor-rules.ts'
for(const hz of [15,30,60,120]){
  startMeteor()
  const impacts=[]
  let damage=0
  for(let s=247;s<=refuge;s+=60/hz){
    damage+=advanceMeteor(1/hz,s,0,i=>impacts.push(i))
  }
  assert.deepEqual(impacts,[0,1,2,3,4,5,6])
  assert.equal(meteor.clean,2)
  assert.equal(damage,149)
  assert.equal(resolveMeteor(refuge,'Wrecked').pay,0)
  assert.equal(resolveMeteor(refuge),undefined)
  startMeteor()
  assert(sites.every(t=>!t.crater&&!t.passed))
  assert(guard())
  assert(!guard())
  advanceMeteor(1.1,360,2,()=>{})
  assert.equal(advanceMeteor(.2,480,-4,()=>{}),0)
  advanceMeteor(2.2,530,2,()=>{})
  assert(guard())
  advanceMeteor(48,540,2,()=>{})
  assert.equal(resolveMeteor(refuge).pay,0)
  startMeteor()
  assert.equal(resolveMeteor(refuge).pay,1480)
}
console.log('Meteor impacts, shield, cooldown, restart, deadline, payout OK')
