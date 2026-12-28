import assert from 'node:assert/strict'
import {air,weather,preset} from '../src/forecast.ts'
import {floodDepth,sampleStorm,squall as s} from '../src/squall.ts'

Object.assign(air,preset(8),{time:13.6,cover:false,map:0,locked:false})
Object.assign(weather,preset(8))
const tick=(enabled=true)=>sampleStorm(3,0,38,39,enabled)
tick()
assert(s.depth>.99 && s.drag===0 && s.grip===1 && !s.gustX)
weather.physics=1
tick()
const drag=s.drag, wind=s.gustX
assert(drag>0 && wind<0 && s.grip<1)
weather.physics=2
tick()
assert(s.drag>drag && s.gustX<wind)
air.cover=true
tick()
assert(s.gustX===0)
air.cover=false
sampleStorm(3,12,38,39,true)
assert.equal(s.depth,0)
for(const key of ['locked','map']){
  air[key]=1
  tick()
  assert(!s.intensity && !s.drag && !s.gustX && !s.warning && s.grip===1)
  air[key]=0
}
tick(false)
assert.equal(s.intensity,0)
weather.id=12
air.time=192+13.6
tick()
assert(s.depth>.99)
air.time=240
tick()
assert(!s.intensity)
weather.id=8
for(const [i,x] of [0,320,-160,480].entries()){
  air.time=32*i+13.6
  sampleStorm(x,0,38,39,true)
  assert.equal(s.x,x)
  assert(s.depth>.99)
}
console.log('PASS visual, balanced, realistic, cover, altitude, event lock, map, dynamic and four routes')

air.time=9.8
weather.physics=2
for (const sign of [-1,1]) {
  sampleStorm(sign*36,1,0,3,true)
  const windOnly=s.gustX
  sampleStorm(sign*36,0,0,3,true)
  const slow=s.drag
  assert(s.depth>.65 && (s.gustX-windOnly)*sign>0)
  sampleStorm(sign*36,0,0,35,true)
  assert(s.drag>slow && s.grip<.85)
  assert.equal(floodDepth(sign*36,12),0)
  assert.equal(floodDepth(sign*65,0),0)
  sampleStorm(sign*36,1,0,35,true)
  assert.equal(s.depth,0)
}
air.time=6
sampleStorm(32,0,0,30,true)
assert(s.depth===0 && floodDepth(2,0)>0)
air.time=16.5
sampleStorm(50,0,0,30,true)
assert(s.depth>0 && floodDepth(0,0)===0)
weather.physics=0
sampleStorm(50,0,0,30,true)
assert(s.depth>0 && !s.gustX && !s.gustZ && !s.drag && s.grip===1)
console.log('PASS delayed crossflow, drainage, kerbs, drag and visual-only mode')
