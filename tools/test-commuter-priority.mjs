import assert from 'node:assert/strict'
import { priority } from '../src/commuter-priority.ts'
for (const slots of [1,2,3]) {
  const selector = priority(slots)
  function frame(distances) {
    selector.advance()
    return distances.flatMap((d,i)=>selector.consider(i,d*d)?[i]:[])
  }
  assert.deepEqual(frame([8,6,4,2]),[])
  assert.deepEqual(frame([8,6,4,2]),[3,2,1].slice(0,slots).reverse())
  frame([1,6,4,2])
  assert.deepEqual(frame([1,6,4,2]),[0,3,2].slice(0,slots).sort())
  frame([])
  assert.deepEqual(frame([1,6,4,2]),[])
}
const single=priority(1)
single.consider(1,4)
single.advance()
single.consider(2,3.9)
single.consider(1,4)
single.advance()
assert(single.consider(1,4))
console.log('Commuter selection, pool limits, camera movement and swap threshold passed')
