import { boroughs } from './boroughs'
import { gps, cityStops } from './city-gps'
import { districts, cedarLine, mountainLine } from './metro-map'
import { ramps, avenue } from './stunts'
import { destinations, at, highway, beacon, shore } from './geography'
import { player } from './scene'
import { el } from './events'
import { ruins } from './demolition'
import { units } from './pursuit'
export function chart(page = 0) {
  const c = (el('chart') as HTMLCanvasElement).getContext('2d')!
  c.fillStyle = '#091f30'
  c.fillRect(0, 0, 1140, 720)
  c.save()
  c.translate(589, 359)
  c.scale(0.178, 0.178)
  for (const [x, z, w, d, color] of [
    [-1984, -1984, 1424, 3968, '#392731'],
    [-560, -1984, 880, 1584, '#252648'],
    [-560, -400, 880, 800, '#193244'],
    [-560, 400, 880, 1584, '#3b233d'],
    [320, -1984, 332, 3968, '#163e41'],
  ] as const) {
    c.fillStyle = color
    c.fillRect(x, z, w, d)
  }
  c.lineWidth = 9
  c.strokeStyle = '#546073'
  c.beginPath()
  for (let i = -12; i <= 12; i++) {
    c.moveTo(-1984, i * 160)
    c.lineTo(shore, i * 160)
    if (i <= 4) {
      c.moveTo(i * 160, -1984)
      c.lineTo(i * 160, 1984)
    }
  }
  c.stroke()
  c.beginPath()
  c.arc(beacon.x, beacon.z, 232, 0, Math.PI * 2)
  c.fillStyle = '#245150'
  c.fill()
  c.fillStyle = '#29483d'
  c.fillRect(-1910, -1910, 940, 940)
  c.strokeStyle = '#ffc785'
  c.lineWidth = 20
  c.beginPath()
  for (const p of mountainLine) c.lineTo(p.x, p.z)
  c.stroke()
  c.save()
  c.beginPath()
  c.lineWidth=10
  c.strokeStyle='#9adbbe'
  for(const node of cedarLine)c.lineTo(node.x,node.z)
  c.stroke()
  c.restore()
  c.fillStyle = '#c98768'
  c.fillRect(915, -94, 40, 44)
  c.lineWidth = 22
  c.strokeStyle = '#fac383'
  c.beginPath()
  highway.forEach((p) => c.lineTo(p.x, p.z))
  c.stroke()
  c.fillStyle = '#f47630'
  for (const r of ruins.values()) if (r.kind === 'tower') c.fillRect(r.x - 20, r.z - 20, 40, 40)
  c.fillStyle = '#ff3359'
  for (const r of units)
    if (r.active) {
      c.beginPath()
      c.arc(r.root.position.x, r.root.position.z, 26, 0, Math.PI * 2)
      c.fill()
    }
  c.fillStyle = '#ffae5d'
  c.fillRect(avenue - 9, 480, 18, 1060)
  c.font = 'italic bold 58px sans-serif'
  c.textAlign = 'right'
  for (const r of ramps) {
    c.fillStyle = r.color
    c.fillRect(avenue - 28, r.lip, 56, 40)
  }
  c.font = 'bold 66px sans-serif'
  for (const b of boroughs) {
    c.fillStyle = b.ink + '63'
    c.fillRect(b.x - 153, b.z - 153, 306, 306)
  }
  for (const [group, locations] of cityStops.entries()) {
    for (const q of locations) {
      c.beginPath()
      c.arc(q.x, q.z, group === page ? 40 : 26, 0, Math.PI * 2)
      c.fillStyle = ['#ffb673', '#8ff6ff', '#d9faff'][group]
      c.fill()
    }
  }
  if (gps.goal) {
    c.beginPath()
    c.moveTo(player.root.position.x, player.root.position.z)
    for (const q of gps.route) c.lineTo(q.x, q.z)
    c.strokeStyle = '#74ffe0'
    c.lineWidth = 19
    c.stroke()
    c.beginPath()
    c.arc(gps.goal.x, gps.goal.z, 68, 0, Math.PI * 2)
    c.stroke()
  }
  if (page === 2) {
    const sides = [boroughs.filter((b) => b.x === -1600), boroughs.filter((b) => b.x !== -1600)]
    sides.forEach((side, index) => {
      side.sort((a, b) => a.z - b.z)
      side.forEach((b, j) => {
        const tx = index ? 1230 : -1910,
          tz = (j - (side.length - 1) / 2) * (index ? 380 : 565)
        c.strokeStyle = b.ink
        c.lineWidth = 6
        c.beginPath()
        c.moveTo(b.gate.x, b.gate.z)
        c.lineTo(tx, tz)
        c.stroke()
        c.fillStyle = b.ink
        c.font = 'bold 115px sans-serif'
        c.textAlign = index ? 'left' : 'right'
        c.fillText(b.name, tx + (index ? 32 : -32), tz + 36, index ? 1430 : 1290)
      })
    })
  } else if (page === 0) {
    districts.forEach(({ name, x, z }, i) => {
      const [dx, dz] = [
        [-560, 146],
        [-484, 244],
        [570, 280],
        [-445, -114],
        [320, -777],
        [-60, -489],
        [610, -270],
        [-524, -205],
      ][i]
      c.strokeStyle = '#ffcf8b'
      c.lineWidth = 6
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(x + dx, z + dz)
      c.stroke()
      c.fillStyle = '#ffba73'
      c.beginPath()
      c.arc(x, z, 37, 0, Math.PI * 2)
      c.fill()
      c.font = 'bold 106px sans-serif'
      c.textAlign = dx < 0 ? 'right' : 'left'
      c.fillStyle = '#fff6e4'
      c.fillText('0' + (i + 1) + '  ' + name, x + dx, z + dz + 35, 1430)
    })
  } else
    destinations.forEach(({ name, s, spawn }, i) => {
      const { x, z } = spawn ?? (s < 0 ? { x: 0, z: 57 } : at(s))
      c.beginPath()
      c.arc(x, z, 53, 0, Math.PI * 2)
      c.fillStyle = '#73f0ff'
      c.fill()
      c.textAlign = 'center'
      c.fillStyle = '#061a27'
      c.font = 'bold 66px sans-serif'
      c.fillText(String(i + 1), x, z + 22)
      const flip = i === 4 || i === 3 || i === 6
      c.textAlign = flip ? 'right' : 'left'
      c.fillStyle = '#ffffff'
      c.shadowColor = '#000'
      c.shadowBlur = 6
      c.font = 'bold 87px sans-serif'
      c.fillText(name, x + (flip ? -76 : 76), z + 21)
      c.shadowBlur = 0
    })
  const p = player.root.position
  c.translate(p.x, p.z)
  c.rotate(-player.root.rotation.y)
  c.beginPath()
  c.moveTo(0, -62)
  c.lineTo(-43, 49)
  c.lineTo(0, 28)
  c.lineTo(43, 49)
  c.closePath()
  c.fillStyle = '#ff682d'
  c.fill()
  c.lineWidth = 7
  c.strokeStyle = '#fff'
  c.stroke()
  c.restore()
}
