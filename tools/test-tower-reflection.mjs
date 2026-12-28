import assert from 'node:assert/strict'
import {buildingBounds,recordTower} from '../src/tower-reflection.ts'
const data=buildingBounds.image.data
const occupied=new Set()
for(let bx=-13;bx<=12;bx++)for(let bz=-13;bz<=12;bz++){
  for(const x of [-42,0,42])for(const z of [-42,0,42]){
    const px=160*bx+80+x,pz=160*bz+80+z
    const offset=4*(40+3*bx+x/42+81*(40+3*bz+z/42))
    assert(!occupied.has(offset))
    occupied.add(offset)
    recordTower(px,pz,30,36,151,2)
    assert.deepEqual(Array.from(data.slice(offset,offset+4)),[180,216,151,2])
    recordTower(px,pz,0,0,0,0)
    assert.equal(data[offset+2],0)
  }
}
assert.equal(data.some(Boolean),false)
console.log('Verified',occupied.size,'tower locations, bounds and removal')
