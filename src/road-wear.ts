import * as T from 'three'

// One linear mask per game, sampled in metres. R is aggregate brightness,
// G is rubber, B is a sealed repair. Tile edges are kept clean.
export function wearAtlas() {
  const el = document.createElement('canvas')
  el.width = 1024
  el.height = 2048
  const c = el.getContext('2d')!
  let seed = 773
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.fillStyle = 'rgb(180,0,0)'
  c.fillRect(0, 0, 1024, 2048)
  for (let i = 0; i < 24; i++) {
    const w = 28 + rnd() * 101,
      h = 22 + rnd() * 152
    const x = 46 + rnd() * (932 - w),
      y = 21 + rnd() * (2000 - h)
    c.fillStyle = 'rgb(42,0,154)'
    c.fillRect(x, y, w, h)
    c.fillStyle = 'rgb(' + Math.floor(118 + rnd() * 96) + ',0,225)'
    c.fillRect(x + 2, y + 2, w - 4, h - 4)
  }
  function fracture(x: number, y: number, a: number, count: number, width: number) {
    c.beginPath()
    c.moveTo(x, y)
    const fork = Math.floor(count * 0.42)
    let fx = x,
      fy = y
    for (let i = 0; i < count; i++) {
      a += (rnd() - 0.5) * 0.48
      x += Math.cos(a) * 6 + rnd() * 5 - 2.5
      y += Math.sin(a) * 6 + rnd() * 5 - 2.5
      if (x < 5 || x > 1019 || y < 8 || y > 2040) break
      c.lineTo(x, y)
      if (i === fork) {
        fx = x
        fy = y
      }
    }
    c.lineWidth = width * 2.6
    c.strokeStyle = 'rgba(76,0,0,.45)'
    c.stroke()
    c.lineWidth = width
    c.strokeStyle = 'rgb(24,0,0)'
    c.stroke()
    if (width > 1) fracture(fx, fy, a + 1, Math.ceil(count * 0.42), width * 0.66)
  }
  for (let i = 0; i < 182; i++)
    fracture(10 + rnd() * 1004, 10 + rnd() * 2028, rnd() * 6.28, 6 + rnd() * 37, 1 + rnd() * 1.5)
  for (let i = 0; i < 12; i++) {
    const x = 150 + rnd() * 710,
      y = 50 + rnd() * 1320,
      d = (rnd() - 0.5) * 190
    for (const side of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const u = x + side * 29 + j * 1.6
        c.beginPath()
        c.moveTo(u, y)
        c.quadraticCurveTo(u + d, y + 227, u + d * 0.71, y + 530)
        c.strokeStyle = 'rgba(48,224,0,.32)'
        c.lineWidth = 1.5
        c.stroke()
      }
  }
  const map = new T.CanvasTexture(el)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 2
  return map
}
export const wear = wearAtlas()
