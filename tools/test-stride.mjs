import assert from 'node:assert/strict'
import { advance, foot, stride, swing, passFurniture, passStation } from '../src/stride.ts'
for (const fps of [15, 30, 60, 120]) {
  for (const run of [false, true]) {
    const g = stride(0.2),
      dt = 1 / fps,
      h = 0.94,
      v = run ? 3.5 : 1.3
    const last = [NaN, NaN]
    let checks = 0
    for (let i = 0; i < fps * 6; i++) {
      const z = (v * i) / fps
      advance(g, dt, 0, z, h, 0, run, false)
      for (const side of [-1, 1]) {
        const index = side === 1 ? 0 : 1
        const contact = swing(g, side) === 0
        const pos = z + h * foot(g, side)
        if (i > fps * 2 && contact && Number.isFinite(last[index])) {
          assert.ok(Math.abs(last[index] - pos) < 0.00001)
          checks++
        }
        last[index] = contact ? pos : NaN
      }
    }
    assert.ok(checks > fps)
    for (let i = 0; i < fps; i++) advance(g, dt, 0, v * (6 - dt), h, Math.PI, run, false)
    assert.ok(g.weight < 0.0001)
    advance(g, dt, 0, 800, h, 1, run, false)
    assert.equal(g.weight, 0)
    assert.equal(g.yaw, 1)
  }
}
for (let j = -4; j <= 4; j++) assert.ok(passFurniture(j * 14, 12.05) > 13.3)
console.log('Tested stance, stops, relocation and sidewalk clearance')

for (const stream of [12.05, 12.93, 13.81, 15.34]) {
  let previous
  for (let i = 0; i <= 280; i++) {
    const z = i / 10,
      x = passFurniture(z - 80, stream)
    const offset = passStation(z, x)
    if (Math.abs(z - 18.3) < 2.5) assert(offset > 11.48 && offset < 12.41)
    if (Math.abs(z - 18.3) > 5.2) assert.equal(offset, x)
    if (previous != null) assert(Math.abs(previous - offset) < 0.21)
    previous = offset
  }
}
console.log('Checked station and tree clearance transitions')

// The extra space is needed at the two planted tree bays on every arm.
// The inside of the +24 m bay is kept clear by the station stairs.
for (const stream of [12.05, 12.93, 13.81, 15.34]) {
  for (const centre of [-52, -24, 24, 52]) {
    const block = Math.sign(centre) * 80
    for (let i = -40; i <= 40; i++) {
      const along = centre + i / 10
      const offset = passFurniture(along - block, stream, true)
      assert(offset > 12.84)
      if (centre !== 24 || i >= 0) assert(passStation(along, offset) > 12.84)
    }
  }
}
console.log('Checked clearances around the Kasumi gardens')
