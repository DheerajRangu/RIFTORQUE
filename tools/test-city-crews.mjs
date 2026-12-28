import assert from 'node:assert/strict'
import { challenger, crossTime, unlocked, prize } from '../src/crew-course.ts'
const wins=[0,0,0]
for(let i=0;i<3;i++){
  assert.ok(unlocked(i,wins))
  assert.ok(!unlocked(i+1,wins))
  const first=prize(i,wins)
  const results=[]
  for(const fps of [30,60]){
    const r=challenger(i)
    let other,prev=r.course.pose(0)
    for(let j=0;j<120*fps;j++){
      other=r.advance(1/fps,{x:999,z:999})
      assert.ok(Math.hypot(other.x-prev.x,other.z-prev.z)<4)
      prev=other
      if(isFinite(other.finish)) break
    }
    assert.ok(isFinite(other.finish))
    assert.ok(Math.abs(other.x-r.course.goal.x)<10.5)
    results.push(other.finish)
  }
  assert.ok(Math.abs(results[0]-results[1])<.2)
  wins[i]=results[0]
  assert.equal(prize(i,wins),first/4)
}
const r=challenger(0)
let p
for(let i=0;i<30;i++)p=r.advance(1/30,{x:642,z:420})
assert.ok(p.x<636)
const finish=(x,y,z)=>crossTime({x,z:2},{x,y,z},{x:0,z:0},12,.1)
assert.equal(finish(3,0,-2),11.95)
assert.equal(finish(13,0,-2),Infinity)
assert.equal(finish(0,4,-2),Infinity)
assert.equal(finish(0,0,1),Infinity)
console.log('Crew checks passed',wins)
