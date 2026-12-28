import * as T from 'three'
import { canvas } from './car'

// One persistent fracture sheet in vehicle coordinates. Each strike draws
// only once, and follows the glass through steering, flight and body roll.
const ctx = canvas(512, 1024)
export const laminate = new T.CanvasTexture(ctx.canvas)
laminate.flipY = false
const hits = new Uint8Array(4)
export function replaceGlass() {
  if (!hits.some(Boolean)) return
  hits.fill(0)
  ctx.clearRect(0, 0, 512, 1024)
  laminate.needsUpdate = true
}
export function fracturePane(hit: T.Vector3, force: number) {
  if (force < 20) return
  const side = Math.abs(hit.z) < .85 && Math.abs(hit.x) > .63
  const pane = side ? (hit.x < 0 ? 2 : 3) : (hit.z < 0 ? 0 : 1)
  if (hits[pane] >= 3) return
  const index = hits[pane]++
  const x = side ? Math.sign(hit.x)*.88 : T.MathUtils.clamp(hit.x*.62,-.56,.56)
  const z = side ? hit.z : pane === 0 ? -.96 : 1.18
  let seed = 283 + 37*pane + index*169
  const rand = () => (seed = seed*16807 % 2147483647) / 2147483647
  const strength = T.MathUtils.clamp((force-16)/30,.19,1)
  ctx.save()
  ctx.translate(256+x*224+index*17,512+z*224+index*12)
  ctx.strokeStyle = '#e0f3ff'
  ctx.lineCap = 'round'
  const rays = Math.floor(9+strength*14)
  for (let i=0; i<rays; i++) {
    let a = (i+rand()*.7)*Math.PI*2/rays
    const length = (50+rand()*163)*strength
    let px=0, py=0
    for (let j=0;j<12;j++) {
      const step = length*(.4+rand())/11
      a += (rand()-.5)*.49
      ctx.beginPath()
      ctx.moveTo(px,py)
      px += Math.cos(a)*step
      py += Math.sin(a)*step
      ctx.lineTo(px,py)
      ctx.globalAlpha = .95-j*.053
      ctx.lineWidth = (1.65-j*.11)*(.6+rand()*.6)
      ctx.stroke()
      if (rand()<.38) {
        const fork = a + (rand()<.5 ? 1 : -1)*(.55+rand())
        ctx.beginPath()
        ctx.moveTo(px,py)
        ctx.lineTo(px+Math.cos(fork)*step*2,py+Math.sin(fork)*step*2)
        ctx.lineWidth = .62
        ctx.stroke()
      }
    }
  }
  for(let ring=1;ring<=7;ring++) {
    ctx.beginPath()
    for(let j=0;j<=rays;j++) {
      const a = j*Math.PI*2/rays, r = (ring*6+rand()*5)*strength
      const u = Math.sin(a)*r, v = Math.cos(a)*r
      if (!j || rand()<ring*.07) ctx.moveTo(u,v)
      else ctx.lineTo(u,v)
    }
    ctx.lineWidth = 1.35
    ctx.globalAlpha = .96-ring*.08
    ctx.stroke()
  }
  ctx.restore()
  laminate.needsUpdate = true
}
