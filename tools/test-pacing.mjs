// Run with Node 24+. Exercise the same rolling deadlines used in a WebView.
import assert from 'node:assert/strict'
globalThis.matchMedia = () => ({ matches: true })
const { cadence, adapt, pixelBudget } = await import('../src/mobile.ts')
for (const hz of [60, 90, 120, 144]) {
  const due = cadence(30)
  let frames = 0
  for (let tick = 0; tick < hz * 10; tick++) {
    if (due((tick * 1000) / hz)) frames++
  }
  assert.equal(frames, 300)
  assert(due(12000))
  assert(!due(12005))
}
const run = (ms, n) => {
  for (let i = 0; i < n; i++) adapt(ms)
  return pixelBudget()
}
const initial = pixelBudget()
adapt(180)
assert.equal(run(33, 44), initial)
const lowered = run(50, 45)
assert(lowered < initial)
const lowest = run(75, 45)
assert(lowest < lowered)
assert.equal(run(80, 45), lowest)
assert.equal(run(33, 45 * 6), lowest)
assert.equal(run(33, 45), lowered)
assert.equal(run(33, 45 * 7), initial)
console.log('Mobile frame pacing, pause gap and resolution recovery passed')
