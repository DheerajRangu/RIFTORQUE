// Exercise real crowd geometry and transforms without a WebGL context.
// Only the browser resource loader, world inputs and sky probe are stubbed.
import { build } from 'vite'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
const atlas = readFileSync(new URL('../src/complexions.webp', import.meta.url))
assert.equal(atlas.toString('ascii', 8, 12), 'WEBP')
const mocks = {
  './car': 'export const glow=null',
  './climate': 'export const climate={precipitation:{value:.55},wetness:{value:.8}}',
  './blocks': 'export const lane=x=>x-160*Math.round(x/160)',
  './collapse': 'export const failures=new Map()',
  './city-gps': 'export const gps={goal:null}',
  './metro-map': 'export const inArcade=()=>false,localTime={hour:18},rushHour=()=>true',
  './complexions.webp?inline': 'export default "skin"',
  './mobile': 'export const mobile=true',
}
const out = await build({
  configFile: false,
  logLevel: 'silent',
  plugins: [
    {
      name: 'test-world',
      enforce: 'pre',
      resolveId(id) {
        if (id.replace(/\.ts$/, '') in mocks) return '\0' + id.replace(/\.ts$/, '')
      },
      load(id) {
        if (id.startsWith('\0')) return mocks[id.slice(1)]
      },
    },
  ],
  build: {
    ssr: 'src/crowd.ts',
    write: false,
    minify: false,
    rollupOptions: { external: ['three', 'three/addons/utils/BufferGeometryUtils.js'] },
  },
})
const code = out.output.find((o) => o.isEntry).code
const urls = code.replace(/from "([^"]+)"/g, (_, id) => 'from "' + import.meta.resolve(id) + '"')
globalThis.matchMedia = () => ({ matches: true })
const load = T.TextureLoader.prototype.load
T.TextureLoader.prototype.load = () => new T.Texture()
const { crowd } = await import('data:text/javascript;base64,' + Buffer.from(urls).toString('base64'))
T.TextureLoader.prototype.load = load
const scene = new T.Scene()
const c = crowd(scene)
const faces = scene.children.find((m) => m.geometry.attributes.expression)
assert.ok(faces)
assert.ok(faces.instanceColor, 'Mobile face colours must exist before the first shader compile')
let seen = new Set(),
  blink = 0,
  maximum = 0
for (const mesh of scene.children) {
  const g = mesh.geometry
  assert.ok(g.attributes.position.array.every(Number.isFinite))
  if (g.attributes.fibre) assert.equal(g.attributes.fibre.count, g.attributes.position.count)
  assert.ok(g.index === null || g.index.array.every((i) => i < g.attributes.position.count))
  if (!mesh.material.isMeshStandardMaterial) continue
  const shader = { ...T.ShaderLib.standard, uniforms: {} }
  mesh.material.onBeforeCompile(shader)
  if (mesh === faces) {
    assert.ok(shader.uniforms.skinAtlas.value.isTexture)
    assert.ok(shader.vertexShader.includes('eyelids=vec4'))
    assert.ok(shader.fragmentShader.includes('roughnessFactor-=.125*mask'))
  }
}
const eye = new T.Vector3(0, 1.7, 0)
for (let frame = 0; frame < 240; frame++) {
  c.update(1 / 30, eye, 0, false, true)
  c.portraits(eye)
  maximum = Math.max(maximum, faces.count)
  for (const mesh of scene.children) {
    assert.ok(mesh.count <= mesh.instanceMatrix.count)
    assert.ok(mesh.instanceMatrix.array.subarray(0, mesh.count * 16).every(Number.isFinite))
  }
  for (let i = 0; i < faces.count; i++) {
    const e = faces.geometry.attributes.expression
    seen.add(e.getX(i))
    const v = e.getW(i)
    assert.ok(v >= 0 && v <= 1)
    if (v > 0.95) blink++
  }
}
assert.equal(seen.size, 6)
assert.ok(blink > 0)
c.portraits(new T.Vector3(1000, 0, 0))
assert.equal(faces.count, 0)
c.reset()
c.update(1 / 30, eye, 0, true, false)
c.portraits(eye)
assert.ok(scene.children.every((m) => !m.count))
console.log({ identities: seen.size, maximum, blink, frames: 240 })

// Run a swept strike through the actual crowd batches and check each
// collision mode independently of how a phone schedules frames.
const drops = scene.getObjectByName('Impact droplets')
const stains = scene.getObjectByName('Impact stains')
const jackets = scene.children.filter((m) => m.geometry.attributes.wound)
assert.equal(jackets.length, 2)
function injured() {
  return jackets.some((m) => {
    const a = m.geometry.attributes.wound
    for (let j = 0; j < m.count; j++) if (a.getX(j) > 0) return true
    return false
  })
}
function strike(blood, speed, dt, interactive = true) {
  c.reset()
  c.setBlood(blood)
  const contact = new T.Vector3(12.93, 0, 55)
  // Read the real positions of the sidewalk walkers before the first move.
  c.start.copy(contact)
  c.update(dt, contact, 0, false, interactive)
  c.portraits(contact)
  assert.ok(faces.count)
  const target = new T.Vector3().setFromMatrixPosition(
    new T.Matrix4().fromArray(faces.instanceMatrix.array),
  )
  target.y = 0
  c.start.copy(target)
  c.start.z += speed * dt
  const hit = c.update(dt, target, 0, false, interactive)
  c.portraits(target)
  return { hit, target }
}
for (const dt of [1 / 15, 1 / 30, 1 / 60]) {
  const slow = strike(true, 4, dt)
  assert.ok(slow.hit > 0)
  assert.ok(!drops.count && !injured())
  assert.equal(strike(true, 34, dt, false).hit, 0)
  assert.equal(drops.count, 0)
  const hidden = strike(false, 34, dt)
  assert.ok(hidden.hit > 0 && !drops.count && !injured())
  const visible = strike(true, 34, dt)
  assert.equal(visible.hit, hidden.hit)
  assert.ok(drops.count > 0 && injured())
  c.start.copy(visible.target)
  for (let j = 0; j < Math.round(1.5 / dt); j++) c.update(dt, visible.target, 0, false, false)
  assert.ok(stains.count > 0)
  c.setBlood(false)
  assert.ok(!drops.count && !stains.count && !injured())
  c.setBlood(true)
  c.update(dt, visible.target, 0, false, false)
  assert.ok(!drops.count && !stains.count && !injured())
}
console.log('Crowd contact, spray, landing, garment marks, disabled and re-enabled effects passed')
