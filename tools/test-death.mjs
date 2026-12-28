import assert from 'node:assert/strict'
import {death,beginEscape,advanceEscape,resolveEscape,escapeGate} from '../src/death-rules.ts'
import {advanceDeck,clearParadise,spans,gap,paradise} from '../src/paradise-rules.ts'
for(const hz of [15,30,60,90]){
  clearParadise()
  beginEscape()
  const fires=[],dropped=[]
  for(let s=247;s<escapeGate;s+=42/hz){
    advanceDeck(1/hz,()=>{},i=>dropped.push(i))
    advanceEscape(1/hz,s,0,i=>fires.push(i))
    assert(!gap(s))
  }
  assert.equal(death.cleared,6)
  assert.equal(death.clean,6)
  assert.deepEqual(fires,Array.from({length:18},(_,i)=>i))
  assert.deepEqual(dropped,[0,1,2,3,4,5])
  assert(resolveEscape(escapeGate).pay>=1350)
  assert.equal(resolveEscape(escapeGate),undefined)
  assert.equal(paradise.points,0)
}
clearParadise()
beginEscape()
const s=spans[0].center
advanceEscape(.1,s,0,()=>{})
advanceDeck(3,()=>{},()=>{})
assert(gap(s))
assert.equal(resolveEscape(s,'Lost at sea').pay,0)
clearParadise()
beginEscape()
advanceEscape(79,247,0,()=>{})
assert.equal(resolveEscape(247).pay,0)
console.log('PASS six spans, 18 explosions, payout, sea loss, timeout')
