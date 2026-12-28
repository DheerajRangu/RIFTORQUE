import { MeshoptSimplifier as opt } from 'meshoptimizer'
import fs from 'node:fs'
await opt.ready
const base = 'src/kasumi-assets/rt017'
const src = fs.readFileSync(base + '.glb'),
  end = 20 + src.readUInt32LE(12)
const doc = JSON.parse(src.subarray(20, end))
let bytes = 0,
  total = 0
const pieces = []
function buffer(i) {
  const acc = doc.accessors[i],
    v = doc.bufferViews[acc.bufferView]
  const t = acc.type === 'SCALAR' ? Uint32Array : Float32Array
  return new t(src.buffer, src.byteOffset + end + 8 + v.byteOffset, v.byteLength / 4)
}
function put(i, a, n) {
  const acc = doc.accessors[i],
    v = doc.bufferViews[acc.bufferView]
  acc.count = n
  v.byteOffset = bytes
  v.byteLength = a.byteLength
  pieces.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength))
  bytes += a.byteLength
}
for (const m of doc.meshes) {
  const p = m.primitives[0],
    a = p.attributes
  const pos = buffer(a.POSITION),
    indices = buffer(p.indices)
  const [idx] = opt.simplify(indices, pos, 3, Math.floor((indices.length * 0.26) / 3) * 3, 0.009)
  const [map, n] = opt.compactMesh(idx)
  for (const key of [a.POSITION, a.NORMAL]) {
    const data = buffer(key),
      out = new Float32Array(n * 3)
    map.forEach((j, i) => {
      if (j < n) out.set(data.subarray(i * 3, i * 3 + 3), j * 3)
    })
    put(key, out, n)
  }
  put(p.indices, idx, idx.length)
  total += idx.length / 3
}
doc.buffers[0].byteLength = bytes
let json = JSON.stringify(doc)
json += ' '.repeat((4 - (json.length % 4)) % 4)
const h = Buffer.from(src.subarray(0, 20))
h.writeUInt32LE(28 + bytes + json.length, 8)
h.writeUInt32LE(json.length, 12)
const bin = Buffer.from(src.subarray(end, end + 8))
bin.writeUInt32LE(bytes)
fs.writeFileSync(base + '-lite.glb', Buffer.concat([h, Buffer.from(json), bin, ...pieces]))
console.log(total, bytes)
