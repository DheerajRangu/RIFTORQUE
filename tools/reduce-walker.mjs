import { MeshoptSimplifier as opt } from 'meshoptimizer'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
await opt.ready
const lite = process.argv[3]?.endsWith('-lite.glb')
const src = fs.readFileSync(process.argv[2]),
  end = 20 + src.readUInt32LE(12)
const doc = JSON.parse(src.subarray(20, end))
const content = doc.bufferViews.map((v) =>
  src.subarray(end + 8 + v.byteOffset, end + 8 + v.byteOffset + v.byteLength),
)
const v = content[3],
  i = content[4]
if (doc.bufferViews[3].byteStride !== 52) throw Error('Unexpected rig layout')
// The knit model has many separate hair strands with locked UV seams.
// Budget those in addition to the face, hands and clothing.
const knit = Math.round(doc.accessors[0].max[1] * 100) === 165
const triangles = (lite ? 7000 : 18000) + (knit ? 17500 : 0)
const [idx] = opt.simplify(
  new Uint32Array(i.buffer, i.byteOffset, i.length / 4),
  new Float32Array(v.buffer, v.byteOffset, v.length / 4),
  13,
  triangles * 3,
  lite ? 0.035 : 0.014,
)
const [map, n] = opt.compactMesh(idx)
const compact = Buffer.alloc(n * 52)
map.forEach((j, k) => {
  if (j < n) v.copy(compact, j * 52, k * 52, k * 52 + 52)
})
content[3] = compact
content[4] = Buffer.from(idx.buffer, idx.byteOffset, idx.byteLength)
for (let k = 0; k < 5; k++) doc.accessors[k].count = n
doc.accessors[5].count = idx.length
if (lite) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'commuter-'))
  try {
    for (const image of doc.images) {
      const file = path.join(dir, 'map.jpg')
      fs.writeFileSync(file, content[image.bufferView])
      execFileSync('sips', ['-Z', '512', file])
      content[image.bufferView] = fs.readFileSync(file)
    }
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
}
let bytes = 0
const pieces = []
content.forEach((a, k) => {
  const view = doc.bufferViews[k]
  view.byteOffset = bytes
  view.byteLength = a.length
  pieces.push(a, Buffer.alloc((4 - (a.length % 4)) % 4))
  bytes += a.length + pieces.at(-1).length
})
doc.buffers[0].byteLength = bytes
let json = JSON.stringify(doc)
json += ' '.repeat((4 - (Buffer.byteLength(json) % 4)) % 4)
const h = Buffer.from(src.subarray(0, 20))
h.writeUInt32LE(28 + bytes + Buffer.byteLength(json), 8)
h.writeUInt32LE(Buffer.byteLength(json), 12)
const bin = Buffer.from(src.subarray(end, end + 8))
bin.writeUInt32LE(bytes)
fs.writeFileSync(
  process.argv[3] ?? 'src/kasumi-assets/commuter.glb',
  Buffer.concat([h, Buffer.from(json), bin, ...pieces]),
)
console.log(idx.length / 3, bytes)
