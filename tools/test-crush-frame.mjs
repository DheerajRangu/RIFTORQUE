import assert from 'node:assert/strict'
import {Group, Matrix4} from 'three'
import {crushFrame} from '../src/crush-frame.ts'

const body = new Group()
const frame = crushFrame(body)
const [parts] = body.children
const matrix = new Matrix4()
assert.equal(parts.visible,false)
for (const front of [true,false]){
  frame.hit(front,-.72,43)
  assert(parts.visible && parts.count>0)
  for(let i=0;i<parts.count;i++){
    parts.getMatrixAt(i,matrix)
    assert(matrix.elements.every(Number.isFinite))
    assert(front ? matrix.elements[14]<0 : matrix.elements[14]>0)
  }
  const single = parts.count
  frame.hit(!front,.5,53)
  assert.equal(parts.count,single*2)
  for(let i=0;i<12;i++)frame.hit(front,.8,78)
  assert(parts.count<=parts.instanceMatrix.count)
  for(let i=0;i<parts.count;i++){
    parts.getMatrixAt(i,matrix)
    assert(matrix.determinant()>0)
    assert(Math.abs(matrix.elements[14])<2.7)
  }
  frame.reset()
  assert.equal(parts.count,0)
  assert.equal(parts.visible,false)
}
console.log('Front, rear, double damage, bounds and reset passed')
