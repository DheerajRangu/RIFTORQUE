import assert from 'node:assert/strict'
import { Group } from 'three'
import { districtGhost, readRun } from '../src/district-ghost.ts'
import { relayReward } from '../src/district-rush.ts'

let saved, frame
Object.defineProperty(globalThis,'localStorage',{value:{
  setItem(_, value) { saved = value },
  getItem() { return saved },
}})
const player = new Group()
const ghost = districtGhost(player, new Group(), {
  show(position, rotation, flying) { frame = {position:[...position], flying, angle:rotation.length()} },
  hide() { frame = undefined },
})
ghost.begin(0)
for (let t=1;t<=5;t++) {
  player.position.set(t*10,t*2,-t*5)
  ghost.tick(t,t>=4)
  assert.match(ghost.split(t),/ahead vs pace/)
}
ghost.save(5)
assert.equal(readRun(6),undefined)
assert.deepEqual(readRun(5).splits,[1,2,3,4,5])
ghost.begin(5)
ghost.tick(.5,false)
assert.deepEqual(frame,{position:[5,1,-2.5],flying:false,angle:1})
assert.match(ghost.split(1.4),/0.4s behind vs ghost/)
assert.match(ghost.split(1.9),/0.1s ahead vs ghost/)
ghost.tick(4.5,true)
assert.equal(frame.flying,true)
ghost.tick(6,true)
assert.equal(frame,undefined)
if (relayReward(5,6).record) ghost.save(6)
assert.ok(readRun(5))
const corrupt=JSON.parse(saved)
corrupt.trace[9]=0
saved=JSON.stringify(corrupt)
assert.equal(readRun(5),undefined)
saved='bad'
assert.equal(readRun(5),undefined)
console.log('District ghost replay, splits, best time and corrupt saves passed')
