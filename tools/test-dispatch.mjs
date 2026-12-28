import assert from 'node:assert/strict'
import { siteFor, bypass, travel, responseLane, deployment } from '../src/dispatch-rules.ts'
for (const h of [true, false])
  for (const sign of [-1, 1]) {
    const site = siteFor(h ? 48 : sign * 9, h ? sign * 9 : 48)
    assert.equal(site.horizontal, h)
    const d = site.dir
    const at = (age, z) => responseLane(site, age, h, d, 0, -d * (site.start + z), sign*7.55)
    assert.equal(at(25.2,22.6),sign*2.5)
    for (let n=0;n<=360;n++) {
      const age = 25.36+n/90
      const tail = 22.6 + travel(age-1.36)
      if (tail >= 0) assert.equal(at(age,tail),sign*2.5)
      assert.ok(Math.abs(at(age,22.6)-at(age+1/90,22.6))<.07)
      assert.equal(responseLane(site,age,h,-d,0,0,-sign*7.55),-sign*7.55)
    }
    assert.equal(at(31,22),sign*7.55)
    const lane = (z) => bypass(site, h, d, 0, -d * (site.start + z), 7.55 * sign)
    for (const z of [0, 10, 22, 31]) assert.equal(lane(z), 2.5 * sign)
    for (const z of [-33, 80]) assert.equal(lane(z), 7.55 * sign)
    assert.equal(bypass(site, h, -d, 0, 48, -7.55 * sign), -7.55 * sign)
    assert.equal(bypass(site, h, d, 160, 48, 167.55), 167.55)
  }
assert.equal(siteFor(0, 120), undefined)
for (let n = 0; n < 3400; n++) {
  const t = n / 100
  assert(travel(t) >= travel(t + 0.01))
  assert(travel(t) - travel(t + 0.01) < 0.161)
  if (t >= 8 && t <= 24) assert.equal(travel(t), 0)
}
console.log('Four road orientations, bypass, map bounds, braking and departure passed')

for(const t of [0,9,23,36])assert.equal(deployment(t),0)
for(const t of [14,16,18])assert.equal(deployment(t),1)
for(let i=0;i<=500;i++)assert.ok(Math.abs(deployment(9+i/100)-deployment(23-i/100))<1e-12)
console.log('Police tail clearance, continuous merge and hose deployment passed')
