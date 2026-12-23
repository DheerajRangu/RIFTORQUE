import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const read = (name) => readFileSync(new URL('../src/' + name + '.ts', import.meta.url), 'utf8')
const cars = read('car').replace(/^import .*$/gm, '')
const pursuit = read('pursuit'),
  vehicle = read('vehicle')
const code =
  cars +
  '\n' +
  vehicle.slice(vehicle.indexOf('export function batch'), vehicle.indexOf('export function kestrel')) +
  '\n{' +
  pursuit.slice(pursuit.indexOf('const cube ='), pursuit.indexOf('type Unit =')) +
  ';return units}'
const ctx = new Proxy({ canvas: {} }, { get: (o, k) => o[k] || (() => ctx) })
const units = Function(
  'document',
  'T',
  'mergeGeometries',
  stripTypeScriptTypes('function setup(){' + code.replaceAll('export ', '') + '}') + ';return setup()',
)({ createElement: () => ({ getContext: () => ctx }) }, THREE, mergeGeometries)
assert.equal(units.length, 10)
for (const u of units) {
  assert.equal(u.wheels.length, 4)
  assert.equal(u.lamps.length, 2)
  const marks = u.root.children.filter(
    (o) => o.material?.map?.image === ctx.canvas && !o.material.transparent,
  )
  assert.equal(marks.length, u.hunter ? 0 : 2)
  u.root.traverse((o) => {
    if (!o.isMesh) return
    assert(o.geometry.attributes.position.array.every(Number.isFinite))
    if (o.material.map) assert(o.geometry.attributes.uv)
  })
}
console.log('Verified geometry, wheel assemblies and mapped textures on ten responders')
