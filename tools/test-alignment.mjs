import assert from 'node:assert/strict'
import * as T from 'three'
import {alignment,coolant,tyrePressure} from '../src/road-damage.ts'
const wheels=[-1,1].map(x=>{const w=new T.Group();w.position.set(x,.373,-1.47);return w})
const stock=alignment(wheels)
assert.equal(stock.grip,1)
wheels[0].rotation.z=-.23
const left=alignment(wheels)
assert(left.pull>0 && left.grip<1 && left.drag>0)
wheels[1].rotation.z=.23
assert(alignment(wheels).pull===0)
const scene=new T.Scene(),root=new T.Group()
const leak=coolant(scene,root)
leak.hit(.6,38)
leak.step(.1,20,false)
const pool=scene.getObjectByName('Radiator leak')
assert.equal(pool.count,0)
for(let i=0;i<800;i++)leak.step(1/90,20,true)
assert(pool.count>0&&pool.count<=48)
for(let i=0;i<1200;i++)leak.step(1/90,20,true)
assert.equal(pool.count,0)
console.log('Wheel symmetry, directional pull, airborne suppression, bounded coolant pool and expiry passed')

for (const hz of [15,30,60,90]) {
  const wheel = new T.Group(), rim = new T.Group(), tyre = new T.Group()
  wheel.position.y = .373
  wheel.add(rim,tyre)
  tyre.userData.rubber = true
  wheel.userData.flat = 1
  for (let frame=0;frame<hz;frame++) tyrePressure(wheel,1/hz)
  assert(Math.abs(tyre.scale.y - (.845+.155*Math.exp(-3.6))) < 1e-6)
  assert(tyre.scale.x>1 && rim.scale.y===1 && rim.scale.x===1)
  assert(Math.abs(wheel.position.y - .373*tyre.scale.y)<1e-6)
  wheel.userData.flat=0
  tyrePressure(wheel,0)
  assert(tyre.scale.equals(new T.Vector3(1,1,1)))
}
console.log('Tyre deflation, rigid rim, ground contact and repair passed at 15–90 Hz')
