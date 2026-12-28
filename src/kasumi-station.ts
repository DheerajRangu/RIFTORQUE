import * as T from 'three'
import { canvas, texture } from './car'
import type { SetPiece } from './streetscape'

// Both stairwells sit inside the original vehicle barrier. Cut the same
// rectangle through asphalt, foundation and paving. Treads start at y=.243.
export const arcades = { value: new T.Vector2(1, 1) }
export const shelter = `
  uniform vec2 arcades;
  float coveredFootpath(vec2 p){
    vec2 margin=vec2(2.2,12.5)-abs(p-vec2(-14.34,39.));
    return arcades.x*smoothstep(-.17,.32,min(margin.x,margin.y));
  }`
export const stationCut = `
  bool stairwell(vec2 p) {
    return abs(abs(p.x)-14.)<1.015 && abs(p.y-18.30)<1.96;
  }
`

// All the enamel signs, side maps and wall plaques share a single draw.
export function signSheet(width: number, height: number) {
  const art = canvas(width, height),
    xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  function panel(
    u: number,
    v: number,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    yaw = 0,
  ) {
    const k = xyz.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const dx = (a - 0.5) * sx
      xyz.push(x + dx * Math.cos(yaw), y + (0.5 - b) * sy, z - dx * Math.sin(yaw))
      uv.push((u + 1 + a * (w - 2)) / width, 1 - (v + 1 + b * (h - 2)) / height)
    }
    indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }
  function finish(parent: T.Group) {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    mesh.setIndex(indices)
    const map = texture(art)
    map.anisotropy = 4
    const signs = new T.Mesh(mesh, new T.MeshBasicMaterial({ map }))
    signs.layers.enable(3)
    signs.layers.enable(5)
    parent.add(signs)
    return map
  }
  return { art, panel, finish }
}

export function entrances(g: SetPiece, fine: SetPiece) {
  const { art: c, panel, finish } = signSheet(1024, 1024)
  const steel = 0x35424b,
    edge = 0x92a0a3,
    tile = 0x768185,
    teal = 0x12686f
  const ink = '#0d2131',
    paper = '#f2efda',
    cyan = '#54c5c3',
    amber = '#ffbf52'
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function label(text: string, x: number, y: number, size: number, color: string, width: number) {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px sans-serif'
    c.fillText(text, x, y, width)
  }
  rect(0, 0, 1024, 1024, ink)
  // A street grid below the three lines keeps the map legible at arm's length.
  rect(0, 512, 512, 512, paper)
  for (let i = 0; i < 12; i++) {
    rect(i * 43, 512, 4, 512, '#c8d2cc')
    rect(0, 512 + i * 43, 512, 4, '#c8d2cc')
  }
  rect(0, 512, 512, 66, ink)
  label('路線図   NETWORK', 18, 561, 42, paper, 462)
  for (const [i, color] of ['#176c78', '#c45b30', '#685188'].entries()) {
    c.strokeStyle = color
    c.lineWidth = 11
    c.beginPath()
    for (let j = 0; j < 7; j++) {
      const x = i === 2 ? 255 : 46 + j * 69,
        y =
          i === 2
            ? 604 + 58 * j
            : 662 + i * 223 + (i === 0 ? 1 : -1) * Math.max(0, Math.min(2, j - 2)) * 56
      c.lineTo(x, y)
    }
    c.stroke()
    for (let j = 0; j < 7; j++) {
      const x = i === 2 ? 255 : 46 + j * 69,
        y =
          i === 2
            ? 604 + 58 * j
            : 662 + i * 223 + (i === 0 ? 1 : -1) * Math.max(0, Math.min(2, j - 2)) * 56
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, 12, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = paper
      c.beginPath()
      c.arc(x, y, 5, 0, Math.PI * 2)
      c.fill()
    }
  }
  label('霞中央', 275, 737, 28, ink, 126)
  label('MARINA', 334, 851, 22, ink, 140)
  label('AKARI', 22, 928, 22, ink, 108)
  label('KASUMI LINE   /   中央線', 20, 998, 29, ink, 460)
  rect(516, 512, 508, 512, '#182d38')
  label('↓    改札口', 542, 647, 88, paper, 446)
  label('Ticket gates', 550, 715, 49, paper, 440)
  rect(537, 755, 466, 9, cyan)
  label('1    海岸方面', 550, 851, 58, amber, 421)
  label('2    空港方面', 550, 961, 58, paper, 421)
  const glass = new T.MeshPhysicalMaterial({
    color: 0x609ba5,
    roughness: 0.21,
    metalness: 0.32,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  })
  const pane = new T.BoxGeometry()
  for (const s of [-1, 1]) {
    const X = 14 * s,
      y0 = s === 1 ? 0 : 256
    rect(14, y0 + 16, 210, 214, cyan)
    label('K', 55, y0 + 190, 174, ink, 163)
    label('霞中央駅', 264, y0 + 125, 112, paper, 518)
    label('KASUMI CENTRAL', 266, y0 + 209, 57, paper, 516)
    rect(813, y0 + 16, 194, 214, amber)
    label(s === 1 ? 'A1' : 'A2', 834, y0 + 171, 122, ink, 154)
    // Roof overhang, folded metal edges, skylight, soffit and diffusers.
    // Concealed warm lighting and individual timber ceiling baffles.
    for (let rib=-5;rib<=5;rib++) fine.box(0x885639,X+rib*.208,2.953,18.47,.074,.085,4.56)
    for (const edge of [-1,1]) {
      fine.lit(0xffcb85,X+edge*1.175,2.947,18.47,.067,.066,4.73)
      g.lit(0xffd499,X+edge*1.132,1.63,20.398,.053,1.72,.052)
      fine.box(0x9a744c,X+edge*1.165,1.63,20.35,.047,1.79,.105)
    }
    g.box(steel, X, 3.05, 18.47, 2.78, 0.21, 5.01)
    g.box(teal, X, 3.158, 18.47, 2.84, 0.063, 5.08)
    g.box(edge, X, 3.212, 18.47, 2.38, 0.06, 4.86)
    g.box(0x274251, X, 3.25, 18.47, 2.22, 0.025, 4.72)
    for (let j = 0; j < 8; j++) fine.box(steel, X, 3.28, 16.14 + j * 0.662, 2.36, 0.046, 0.05)
    for (const d of [-1, 1]) {
      g.box(steel, X, 2.73, 18.47 + 2.397 * d, 2.69, 0.614, 0.175)
      panel(0, y0, 1024, 256, X, 2.735, 18.47 + 2.487 * d, 2.64, 0.589, d > 0 ? 0 : Math.PI)
      const x = X + d * 1.057
      g.box(tile, x, 0.413, 18.3, 0.124, 0.829, 4.12)
      g.box(steel, x, -0.64, 18.3, 0.135, 1.9, 4.12)
      g.box(edge, x, 0.875, 18.3, 0.194, 0.089, 4.15)
      g.box(teal, x, 2.62, 18.3, 0.094, 0.707, 4.21)
      for (let j = 0; j <= 4; j++) {
        const z = 16.27 + j * 1.015
        g.box(steel, x, 1.604, z, 0.129, 2.8, 0.092)
        if (j < 4) g.addPart(pane, glass, 0xffffff, x, 1.597, z + 0.51, 0.026, 1.385, 0.928)
        fine.box(edge, x + d * 0.069, 1.602, z, 0.019, 2.69, 0.038)
      }
      for (const y of [1.04, 2.25]) fine.box(edge, x, y, 18.3, 0.105, 0.043, 4.14)
      for (let j = 0; j < 8; j++)
        fine.box(steel, x + 0.065 * d, 0.519, 16.46 + j * 0.513, 0.008, 0.57, 0.014)
      fine.lit(0xffedc8, X + d * 0.72, 2.927, 18.31, 0.113, 0.05, 4.24)
      // Paired continuous rails follow the pitch of the staircase.
      for (const y of [1.05, 0.78]) {
        fine.box(0xe5b473, X + d * 0.858, y - 0.866, 18.37, 0.066, 0.062, 4.09, 0, 0, -0.442)
        fine.box(edge, X + d * 0.858, y, 20.36, 0.064, 0.063, 0.34)
      }
      for (let j = 0; j < 4; j++)
        fine.box(edge, X + d * 0.858, 0.662 - j * 0.425, 20.2 - j * 0.9, 0.045, 0.95, 0.045)
      // Backlit passenger map faces the pavement.
      g.box(steel, x + d * 0.111, 1.61, 17.29, 0.11, 1.38, 1.28)
      panel(0, 512, 512, 512, x + d * 0.172, 1.61, 17.29, 1.19, 1.25, (d * Math.PI) / 2)
    }
    g.box(0x172834, X, 0.71, 16.302, 2.07, 4.33, 0.12)
    panel(516, 512, 508, 512, X, 0.82, 16.367, 1.47, 1.33)
    for (let j = 0; j < 12; j++) {
      const z = 20.1 - 0.327 * j,
        y = 0.243 - 0.155 * (j + 1)
      g.box(j % 2 ? 0x747576 : 0x666d70, X, y - 0.086, z, 2.045, 0.172, 0.329)
      fine.lit(j === 0 ? 0xe8ac52 : 0x988367, X, y + 0.004, z - 0.14, 1.82, 0.006, 0.035)
      for (const d of [-1, 1]) fine.lit(0xffcf87, X + d * 0.924, y + 0.01, z, 0.054, 0.02, 0.27)
    }
    g.box(steel, X, -1.68, 18.3, 2.26, 0.15, 4.18)
    g.box(steel, X, -0.72, 20.31, 2.12, 1.925, 0.105)
    fine.box(0xe7aa44, X, 0.25, 20.68, 1.93, 0.012, 0.54)
    for (let j = -8; j <= 8; j++)
      for (let k = -1; k <= 1; k++)
        fine.box(0xffc350, X + j * 0.11, 0.264, 20.68 + k * 0.136, 0.047, 0.017, 0.047)
  }
  finish(g)
}
