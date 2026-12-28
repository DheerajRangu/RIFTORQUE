import assert from 'node:assert/strict'
import {hunt,beginHunt,chase,shield,finishHunt,hazards,shelter} from '../src/hunt-rules.ts'
import {air,weather,advanceWeather} from '../src/forecast.ts'
import {squall,sampleStorm} from '../src/squall.ts'
const prefs={...weather}
for(const hz of [15,30,60,90]){
  beginHunt()
  for(let z=1110;z>shelter-8;z-=72/hz){
    const h=hazards[hunt.step]
    if(h&&z-h.z<60&&!hunt.cooldown)assert(shield())
    const hit=chase(1/hz,2.55,z)
    assert.notEqual(hit,'hit')
  }
  assert(hunt.scan)
  assert.equal(hunt.safe,5)
  assert(finishHunt('').pay>=1200)
  assert(!finishHunt(''))
}
beginHunt()
assert(shield())
assert(!shield())
assert.equal(chase(5,2,450),'hit')
assert.equal(chase(1,2,170),'clear')
assert.equal(finishHunt('Wrecked').pay,0)
beginHunt()
advanceWeather(8,0,false,false)
assert(air.rain>.7)
sampleStorm(2,0,940,0,true)
assert.equal(squall.z,940)
chase(28,2,1110)
assert.equal(finishHunt('').title,'Tornado lost')
assert.deepEqual(weather,prefs)
beginHunt()
chase(66,2,1110)
assert.equal(finishHunt('').title,'Time expired')
console.log('PASS storm scan, shield, dodges, timeout, weather, rewards and failure at 15–90 Hz')
const {beginFury,eyeX,fronts}=await import('../src/hunt-rules.ts')
for(const hz of [15,30,60,90]){
  beginFury()
  for(let z=1110;z>shelter-8;z-=65/hz){
    const d= z-fronts[hunt.step]
    if(d<64&&!hunt.shield)assert(shield())
    assert.notEqual(chase(1/hz,2.55,z),'hit')
  }
  assert.equal(hunt.safe,4)
  assert(finishHunt('').pay>=1590)
  assert.equal(finishHunt(''),undefined)
  beginFury()
  assert.equal(chase(1,eyeX(1),800),'hit')
  chase(50,0,750)
  assert.equal(finishHunt('').pay,0)
  beginHunt()
  assert(!hunt.fury)
}
console.log('Fury crossings, restart, timer and payout passed')
