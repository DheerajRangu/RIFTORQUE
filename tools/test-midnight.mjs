import assert from 'node:assert/strict'
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v)}
const {garage,cars,equip}=await import('../src/garage.ts')
const {crews,spare,available,settle,finishTime,distanceAt}=await import('../src/midnight.ts')
assert(!available(1))
assert(!equip(16))
assert(!spare(0))
assert.equal(settle(2,2,0),'Crew locked')
assert.equal(garage.credits,0)
garage.owned.push(2,4,12)
garage.selected=4
for (const id of [0,4,12,500]) {
  settle(0,Infinity,id)
  assert.equal(garage.heldCar,0)
}
assert(spare(2))
settle(0,Infinity,2)
assert(!garage.owned.includes(2))
assert.equal(garage.heldCar,2)
assert(!equip(2))
const reload=await import('../src/garage.ts?held')
assert.equal(reload.garage.heldCar,2)
assert.equal(reload.garage.selected,4)
settle(0,4.9,0)
assert(garage.owned.includes(2)&&!garage.heldCar)
assert(available(1))
settle(1,4,2)
assert(garage.owned.includes(3)&&garage.owned.includes(2))
assert(available(2))
settle(2,3.84,0)
assert(equip(16))
assert.equal(cars[16].power,'Redline')
assert.equal(garage.credits,860)
settle(2,3.9,0)
assert.equal(garage.midnightTimes[2],3.84)
assert.equal(garage.owned.filter(i=>i===16).length,1)
const saved=await import('../src/garage.ts?won')
assert.equal(saved.garage.selected,16)
assert.deepEqual(saved.garage.midnightTimes,[4.9,4,3.84])
assert.equal(finishTime(127,131,4,.04),3.99)
for(const [i,c] of crews.entries()) {
  assert.equal(distanceAt(i,c.time),130)
  assert(distanceAt(i,c.time/2)<65)
  for(const hz of [15,30,60,90]) {
    const dt=1/hz, t=Math.ceil((c.time-.001)*hz)/hz
    const v=130/(c.time-.001)
    assert(finishTime((t-dt)*v,t*v,t,dt)<=c.time)
  }
}
console.log('PASS crew unlocks, timing, collateral, recovery, rewards, garage and reload')

const {blocked,breakaway}=await import('../src/midnight.ts')
assert(blocked(198,220,-5,5))
assert(blocked(210,210,0,0))
assert(!blocked(206,215,4,5))
assert(!blocked(200,206,0,0))
garage.credits=99
assert.equal(breakaway(3,true),undefined)
garage.credits=100
const bid=breakaway(3,true)
assert.equal(garage.credits,0)
assert.equal(bid(true),'+220 CR net')
bid(true)
assert.equal(garage.credits,320)
breakaway(3,true)(false)
assert.equal(garage.credits,220)
breakaway(3,false)(false)
assert.equal(garage.credits,220)
