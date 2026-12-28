import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { solarDirection, cityExtinction } from '../src/solar.ts'

const direction = (hour) => solarDirection(hour, new Vector3())
const harbour = new Vector3(0.48, 0.07, -0.877).normalize()
assert(direction(18.4).dot(harbour) > 0.998)
assert(direction(5.6).dot(harbour) < -0.98)
assert(direction(12).y > 0.94)
assert(direction(0).y < 0)
assert(direction(0).distanceTo(direction(24)) < 1e-10)
for (let minute = 0; minute < 1440; minute++) {
  const d = direction(minute / 60)
  assert(Math.abs(d.length() - 1) < 1e-8)
  assert(d.distanceTo(direction((minute + 1) / 60)) < 0.006)
}
const city = cityExtinction(0, 0, 0, 0, 0)
const coast = cityExtinction(0, 1, 0, 0, 0)
const rain = cityExtinction(0, 0, 0.6, 0.7, 0.1)
const fog = cityExtinction(0, 0, 0, 0.6, 0.93)
assert(coast < city && city < rain && rain < fog)
assert(cityExtinction(140, 0, 0, 0.6, 0.93) < fog)
assert(cityExtinction(1200, 1, 0, 0, 0) > 0)
console.log('Dawn, harbour sunset, continuous 24-hour arc and visibility passed')
