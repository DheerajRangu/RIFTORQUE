import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {windows} from '../src/window-light.ts'
const key=new Vector3(), light=new Vector3(), ruins=new Map()
const sample=(x,z=0)=>{
  windows.sample(new Vector3(x,0,z),key,light)
  return light.length()
}
windows.add(16,0,-1,0,'shop',1)
windows.update(0,1,true,ruins)
const lit=sample(14)
assert(lit>0 && key.x>0 && key.y>0 && light.z>light.x)
assert(sample(11)<lit && sample(14,9)<lit)
assert.equal(sample(18),0)
windows.update(1,1,true,ruins)
assert(sample(14)<lit*.2)
windows.update(0,1,false,ruins)
assert(sample(14)<lit*.2)
windows.update(0,0,true,ruins)
assert.equal(sample(14),0)
windows.update(0,1,true,ruins)
ruins.set('shop',true)
assert.equal(sample(14),0)
ruins.clear()
assert.equal(sample(14),lit)
windows.clear()
assert.equal(sample(14),0)
console.log('Window direction, falloff, day, closing, blackout, demolition and streaming passed')
