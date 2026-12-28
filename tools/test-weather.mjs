import assert from 'node:assert/strict'
import {
  air,
  weather,
  preset,
  selectWeather,
  advanceWeather,
  contactGrip,
  compatible,
  quick,
  skies,
  pool,
} from '../src/forecast.ts'
assert.equal(skies.length, 13)
assert.equal(quick.length, 10)
assert.deepEqual(quick.slice(-2), ['Golden Evening','Wet Dusk'])
const outputs = []
for (let fps of [30, 60, 90]) {
  Object.assign(air, preset(0), { standing: 0, coat: 0 })
  selectWeather(preset(12), false)
  for (let i = 0; i < fps * 220; i++) advanceWeather(1 / fps, 0, false, false)
  assert(air.standing > 0.96)
  outputs.push(air.wet)
  for (let i = 0; i < fps * 127; i++) advanceWeather(1 / fps, 0, false, false)
  assert(air.wet < 0.2)
}
assert(Math.max(...outputs) - Math.min(...outputs) < 0.001)
for (let m = 0; m < 15; m++) {
  const v = preset(7, 0)
  selectWeather(v, false)
  Object.assign(air, v)
  assert.equal(advanceWeather(0.01, m, false, false) > 0, compatible(m))
  assert.equal(advanceWeather(0.01, m, true, false), 0)
}
advanceWeather(0.01, 0, false, false)
assert.equal(contactGrip(60, 30, 12, 0), 1)
weather.physics = 2
assert(contactGrip(60, 30, 12, 0) < 0.9)
assert.notEqual(pool(0, 0), pool(2, 2))
advanceWeather(0.01, 0, false, true)
assert.equal(contactGrip(60, 30, 12, 0), 1)
console.log(
  'PASS 13 presets, 10 quick settings, 15 world rules, wet/dry, 30/60/90Hz, cover, grip and scored lock',
)

const saved = new Map()
globalThis.localStorage = { getItem: k => saved.get(k) ?? null, setItem: (k,v) => saved.set(k,v) }
const prefs = preset(7,0)
prefs.physics=2
prefs.wiper=4
prefs.flash=0
selectWeather(prefs)
const reloaded=await import('../src/forecast.ts?saved')
assert.deepEqual(reloaded.weather,prefs)
saved.set('neon.weather.1','{"id":23,"wiper":99}')
assert.equal((await import('../src/forecast.ts?invalid')).weather.id,12)
Object.assign(air,prefs,{standing:.87,cover:false,locked:false})
const distances=[]
for (const mode of [0,1,2]) {
 weather.physics=mode
 let speed=35,distance=0
 while(speed>0) {
  distance+=speed/90
  speed=Math.max(0,speed-(22*contactGrip(speed,0,distance,0)+speed*(.022+.0017*speed))/90)
 }
 distances.push(distance)
}
assert(distances[0]<distances[1]&&distances[1]<distances[2])
console.log('Straight-line braking estimate at 35 m/s',distances)
const {deviceHour,advanceHour}=await import('../src/forecast.ts')
assert.equal(deviceHour(new Date(2026,1,4,18,30,0)),18.5)
assert.equal(advanceHour(23,15,2),0)
assert.equal(advanceHour(18,360,2),18)
assert.equal(advanceHour(18.5,600,3),18.5)
selectWeather({...preset(12),clock:1})
assert.equal((await import('../src/forecast.ts?clock')).weather.clock,1)
