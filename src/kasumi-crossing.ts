import * as T from 'three'
import { canvas, texture } from './car'
import { evacuationHold, crossingTime, walkSeconds, scrambleSeconds } from './signals'

// One display texture for every approach. Its timer uses the simulation
// clock, so it pauses with the game and always agrees with the traffic AI.
const ctx = canvas(256, 160)
const map = texture(ctx)
const display = new T.MeshBasicMaterial({ map })
let lastSecond = -1
export function updateWalkSigns() {
  const second = evacuationHold ? -2 : Math.floor(crossingTime())
  if (lastSecond === second) return
  lastSecond = second
  const walk = !evacuationHold && second < walkSeconds
  const remaining = evacuationHold ? 0 : (walk ? walkSeconds : scrambleSeconds) - second
  const ink = walk ? (remaining > 4 ? '#70ffd2' : '#ffca61') : '#ff6454'
  ctx.fillStyle = '#091417'
  ctx.fillRect(0, 0, 256, 160)
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.lineWidth = 13
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.arc(55, 28, 13, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(52, 51)
  ctx.lineTo(walk ? 42 : 52, 94)
  ctx.lineTo(walk ? 17 : 42, 137)
  ctx.moveTo(walk ? 42 : 52, 94)
  ctx.lineTo(walk ? 72 : 62, 110)
  ctx.lineTo(walk ? 83 : 62, 137)
  ctx.moveTo(22, walk ? 86 : 91)
  ctx.lineTo(30, 60)
  ctx.lineTo(51, 53)
  ctx.lineTo(77, walk ? 76 : 60)
  ctx.lineTo(89, walk ? 63 : 91)
  ctx.stroke()
  ctx.font = 'bold 110px monospace'
  ctx.fillText(evacuationHold ? '!!' : String(remaining).padStart(2, '0'), 109, 116)
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle =
      i < Math.ceil((remaining * 10) / (walk ? walkSeconds : scrambleSeconds - walkSeconds))
        ? ink
        : '#223032'
    ctx.fillRect(111 + i * 13, 129, 10, 8)
  }
  map.needsUpdate = true
}

const plate = canvas(768, 176)
plate.fillStyle = '#10454d'
plate.fillRect(0, 0, 768, 176)
plate.strokeStyle = plate.fillStyle = '#fff2d8'
plate.lineWidth = 4
plate.strokeRect(6, 6, 756, 164)
plate.textAlign = 'center'
plate.font = 'bold 92px sans-serif'
plate.fillText('霞 中 央 交 差 点', 384, 96)
plate.font = 'bold 42px sans-serif'
plate.fillText('KASUMI GRAND CROSSING', 384, 149)
const streetName = new T.MeshBasicMaterial({ map: texture(plate) })

type Place = (
  mat: T.Material,
  u: number,
  y: number,
  v: number,
  width: number,
  height: number,
  depth: number,
  yaw?: number,
  roll?: number,
) => void

// The attachment is in the same damage group as its mast. Both faces
// point along the crosswalk, clear of the three vehicle lamps above.
export function walkSign(put: Place, steel: T.Material, side: number) {
  const u = side * 68
  put(steel, u, 2.85, 68.45, 0.19, 0.12, 0.91)
  put(steel, u, 2.78, 68.82, 0.24, 0.57, 0.87)
  put(steel, u + side * 0.15, 3.08, 68.82, 0.56, 0.045, 0.93)
  put(display, u + side * 0.13, 2.78, 68.82, 0.018, 0.485, 0.777)
  put(steel, u, 5.52, 70.12, 0.15, 0.79, 3.19)
  put(streetName, u, 5.52, 70.12, 0.172, 0.705, 3.1)
}
