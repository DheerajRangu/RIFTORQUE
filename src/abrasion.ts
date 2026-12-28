import * as T from 'three'

// Shared linear mask. Red carries lacquer scuffs, green carries safety-glass
// fractures. Generate once and let mipmaps filter the fine edges in motion.
function surfaceWear() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 512
  const ctx = tile.getContext('2d')!
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, 512, 512)
  ctx.globalCompositeOperation = 'lighter'
  let seed = 389
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function stroke(x: number, y: number, dx: number, dy: number, width: number) {
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
  }
  for (let i = 0; i < 92; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      slope = rand() * 0.25 - 0.13
    const length = 15 + rand() ** 3 * 192
    ctx.strokeStyle = 'rgba(255,0,0,.68)'
    for (let j = 0; j < 11; j++) {
      const start = rand() * length * 0.46,
        w = rand() ** 3 * 3 + 0.45
      const run = length * (0.2 + rand() * 0.43)
      stroke(x + start, y + start * slope + rand() * 15, run, run * slope, w)
    }
  }
  // Fractures radiate out from multiple origins, branching and joining along arcs.
  for (let i = 0; i < 19; i++) {
    const x = 38 + rand() * 436,
      y = 38 + rand() * 436
    const span = 30 + rand() * 94
    const previous: number[][] = []
    for (let ray = 0; ray < 13; ray++) {
      const base = ((ray + rand() * 0.65) * Math.PI * 2) / 13
      let px = x,
        py = y
      for (let step = 0; step < 7; step++) {
        const a = base + (rand() - 0.5) * 0.13,
          r = (span * (step + 1)) / 7
        const u = x + r * Math.cos(a),
          v = y + r * Math.sin(a)
        ctx.strokeStyle = 'rgba(0,255,0,.82)'
        stroke(px, py, u - px, v - py, 1.75 - step * 0.16)
        if (ray && rand() > 0.39 + step * 0.065) {
          const [qx, qy] = previous[step]
          stroke(u, v, qx - u, qy - v, 0.94)
        }
        previous[step] = [u, v]
        px = u
        py = v
      }
    }
  }
  // Independent blue channel for chipped lacquer and islands of exposed primer.
  // Wrap the larger flakes over the edge so a deep scrape can span several tiles.
  for(let i=0;i<420;i++){
    const x=rand()*512,y=rand()*512,r=2+rand()**3*21
    ctx.fillStyle='rgba(0,0,255,'+(.28+.68*rand())+')'
    const points=Array.from({length:10},(_,j)=>{
      const angle=j*Math.PI/5, radius=r*(.37+.63*rand())
      return [radius*Math.cos(angle),radius*.52*Math.sin(angle)]
    })
    for(const dx of [0,x<256?512:-512])for(const dy of [0,y<256?512:-512]){
      ctx.beginPath()
      for(const [u,v] of points)ctx.lineTo(x+dx+u,y+dy+v)
      ctx.closePath()
      ctx.fill()
    }
  }
  const map = new T.CanvasTexture(tile)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
export const wearTile = surfaceWear()
