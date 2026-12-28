import * as T from 'three'
import { canvas, texture } from './car'
import { lotId } from './blocks'
import { ruins, destruction } from './demolition'
import { failures } from './collapse'
import { climate } from './climate'
import { SetPiece } from './streetscape'
import { signSheet } from './kasumi-station'
import { mobile } from './mobile'

const steel = 0x202831,
  brass = 0xbd8956
const half = Math.PI / 2
const pane = new T.PlaneGeometry()
const windows = new T.MeshStandardMaterial({
  color: 0x91b4bf,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
  metalness: 0.48,
  roughness: 0.23,
})

// Retain glazing until the complete wall and window kit has decoded.
export const bookshopGlass=windows.clone()
// Artwork for the folded LED wall. The grid is drawn once. The flight of
// paper cranes and the brightness compensation run on the material.
function skyPanel() {
  const c = canvas(1536, 448)
  const sky = c.createLinearGradient(0, 0, 0, 448)
  sky.addColorStop(0, '#122c50')
  sky.addColorStop(0.46, '#509eb4')
  sky.addColorStop(0.8, '#ffc79b')
  sky.addColorStop(1, '#ed7b5e')
  c.fillStyle = sky
  c.fillRect(0, 0, 1536, 448)
  c.fillStyle = '#ffb067'
  c.beginPath()
  c.arc(745, 214, 167, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 110; i++) {
    c.fillStyle = 'rgba(255,236,208,.23)'
    c.fillRect((i * 211.7) % 1536, 130 + ((i * 87.2) % 190), 21 + 52 * Math.cos(i), 2)
  }
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#698a98', '#436583', '#234464', '#102944'][i]
    c.beginPath()
    c.moveTo(0, 448)
    for (let x = 0; x <= 1536; x += 4) {
      const ridge =
        30 * Math.cos(0.017 * x + i * 3) + 10 * Math.sin(0.066 * x + i) + 4 * Math.cos(0.17 * x)
      c.lineTo(
        x,
        325 + 36 * i + ridge - Math.max(0, 133 - 0.72 * Math.abs(x - 1040)) * (i === 0 ? 1 : 0),
      )
    }
    c.lineTo(1536, 448)
    c.fill()
  }
  c.textAlign = 'center'
  c.fillStyle = '#fff8de'
  c.font = 'bold 126px sans-serif'
  c.fillText('空の旅', 274, 201)
  c.font = 'bold 34px sans-serif'
  c.fillText('K A S U M I    A I R', 277, 257)
  c.font = 'italic 900 108px sans-serif'
  c.fillText('SORA', 1280, 180)
  c.font = 'bold 34px sans-serif'
  c.fillText('スカイポート', 1276, 235)
  for (let y = 1; y < 448; y += 3) {
    c.fillStyle = 'rgba(6,20,33,.1)'
    c.fillRect(0, y, 1536, 1)
  }
  const m = new T.MeshBasicMaterial({ map: texture(c) })
  m.map!.anisotropy = 4
  const time = { value: 0 }
  m.onBeforeCompile = (s) => {
    s.uniforms.adClock = time
    s.fragmentShader =
      'uniform float adClock;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      // Two folded wings, a spine and a tail in the space of the bent screen.
      for(int i=0;i<3;i++){
        float n=float(i);
        vec2 p=(vMapUv-vec2(.49+.128*sin(adClock*.24)-.105*n,.54+.09*sin(adClock*.73+n)+.084*n))*vec2(3.43,1.);
        p*=1.+n*.68;
        float flap=.98+.33*sin(2.6*adClock-n);
        float u=p.x+.2*p.y;
        float d=abs(u);
        float top=.04+d*flap;
        float low=-.082+1.56*d*flap;
        float wing=smoothstep(-.006,.005,min(top-p.y,p.y-low));
        float fold=smoothstep(-.004,.004,p.y-.01-.8*d*flap);
        vec3 paper=mix(vec3(.58,.47,.43),vec3(1.,.96,.84),fold);
        diffuseColor.rgb=mix(diffuseColor.rgb,paper*mix(.81,1.,step(0.,u)),wing);
      }
    `,
      )
  }
  return { m, time }
}

// Both street faces share a continuous UV strip around a five metre radius.
function panorama(g: SetPiece) {
  const { m, time } = skyPanel()
  const points = [new T.Vector2(14, -31)]
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * half
    points.push(new T.Vector2(19 - 5 * Math.cos(a), -19 + 5 * Math.sin(a)))
  }
  points.push(new T.Vector2(31, -14))
  const xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  let distance = 0
  const full = 24 + 80 * 2 * Math.sin(half / 32)
  points.forEach((p, i) => {
    if (i) {
      const prev = points[i - 1],
        length = p.distanceTo(prev)
      distance += length
      const end = i * 2
      indices.push(end - 2, end, end - 1, end - 1, end, end + 1)
      const angle = -Math.atan2(p.y - prev.y, p.x - prev.x)
      const x = (prev.x + p.x) / 2,
        z = (prev.y + p.y) / 2
      for (const y of [5.24, 14.37]) {
        g.box(steel, x, y, z, length + 0.035, 0.37, 0.56, angle)
        g.lit(
          0xffdb94,
          x + 0.29 * Math.sin(angle),
          y,
          z + 0.29 * Math.cos(angle),
          length + 0.01,
          0.045,
          0.04,
          angle,
        )
      }
      g.box(
        steel,
        x - 0.22 * Math.sin(angle),
        9.8,
        z - 0.22 * Math.cos(angle),
        length + 0.04,
        9.1,
        0.32,
        angle,
      )
    }
    xyz.push(p.x, 5.4, p.y, p.x, 14.21, p.y)
    uv.push(distance / full, 0, distance / full, 1)
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const wall = new T.Mesh(geometry, m)
  wall.layers.enable(5)
  g.add(wall)
  for (const side of [0, 1]) {
    const at = side ? half : 0
    for (let i = 0; i <= 6; i++) {
      const u = 19 + i * 2
      g.box(steel, side ? 15.3 : u, 13.95, side ? -u : -15.3, 0.15, 0.32, 2.62, at)
      g.box(steel, side ? 15.3 : u, 5.55, side ? -u : -15.3, 0.15, 0.32, 2.62, at)
    }
    g.box(steel, side ? 15.24 : 31, 9.8, side ? -31 : -15.24, 0.2, 9.4, 2.64, at)
  }
  return (t: number) => {
    time.value = t
    m.color.setScalar(0.88 + 0.42 * climate.conditions.value.x)
  }
}

const styles = [
  { name: 'Sora', ink: '#fff', base: '#283449', jp: '空', text: 'KASUMI AIR', wall: 0 },
  {
    name: 'Book café',
    ink: '#252c35',
    base: '#ffdfa1',
    jp: '霞書房',
    text: 'KASUMI BOOKS   /   COFFEE',
    wall: 0x583327,
  },
  {
    name: 'Station gallery',
    ink: '#a6f2eb',
    base: '#113749',
    jp: '中央駅',
    text: 'KASUMI CENTRAL    •    GALLERY',
    wall: 0x18364a,
  },
  {
    name: 'Lantern hall',
    ink: '#ffe7bd',
    base: '#a42d20',
    jp: '横丁',
    text: 'YOKOCHO   /   DINING',
    wall: 0x572022,
  },
]
const bowl = new T.LatheGeometry([new T.Vector2(.12,0),new T.Vector2(.34,.08),new T.Vector2(.49,.84),new T.Vector2(.45,.87),new T.Vector2(.34,.21),new T.Vector2(0,.17)],14)
const ceramic=new T.MeshStandardMaterial({roughness:.18})
const lantern = new T.SphereGeometry(0.5, 24, 16)
const paper = new T.MeshBasicMaterial()
function rooms(g: SetPiece, style: number) {
  const { ink, base, jp, text, wall } = styles[style]
  const book = style === 1,
    station = style === 2
  const { art, panel, finish } = signSheet(768, 512)
  art.fillStyle = base
  art.fillRect(0, 0, 768, 512)
  art.fillStyle = art.strokeStyle = ink
  art.textAlign = 'center'
  art.lineWidth = 3
  art.strokeRect(6, 6, 180, 500)
  art.font = 'bold 142px serif'
  for (let j = 0; j < jp.length; j++)
    art.fillText(jp[j], 96, 256 + 48 + (j - (jp.length - 1) / 2) * 153)
  art.font = 'bold 40px sans-serif'
  art.fillText(text, 480, 71, 548)
  art.fillStyle = station ? '#1a3540' : book ? '#422a21' : '#441c1b'
  art.fillRect(192, 106, 576, 406)
  // Painted back walls sit behind real counters and glazing. All four
  // window bays and both levels reuse this section of the sign atlas.
  for (let i = 0; i < 6; i++) {
    const y = 109 + 67 * i
    for (let j = 0; j < 42; j++) {
      const h = 31 + 23 * Math.abs(Math.sin(i * 175 + j * 61))
      art.fillStyle = ['#9c6247', '#c2a170', '#64392b', '#58686c', '#663028', '#877e6d'][
        (j * 7 + i * 11) % 6
      ]
      if (book) {
        art.fillRect(195 + 13.6 * j, y + 59 - h, 11, h)
        art.fillStyle = '#edc691'
        art.fillRect(195 + 13.6 * j, y + 51, 11, 2)
      }
    }
    art.fillStyle = station ? '#6bc5bd' : '#b17547'
    art.fillRect(192, y + 58, 576, 5)
  }
  if (station) {
    art.fillStyle = '#112c38'
    art.fillRect(196, 113, 567, 390)
    art.fillStyle = '#ffc674'
    art.font = 'bold 48px sans-serif'
    art.fillText('のりば    PLATFORMS', 477, 185)
    for (let i = 0; i < 3; i++) {
      art.fillStyle = ['#6fdbce', '#ffb454', '#d791b6'][i]
      art.fillRect(222, 216 + i * 91, 15, 65)
      art.fillText(['01   Royal Marina', '02   Old Town', '03   Skyport'][i], 479, 267 + i * 91)
    }
  }
  // Local coordinates put both frontages in the north-east quadrant.
  // Rotate the entire shop at installation, including all its signage.
  for (const flank of [false, true]) {
    const turn = flank ? -half : 0
    const pt = (u: number, v: number): [number, number] => (flank ? [v, -u] : [u, -v])
    const box = (
      color: number,
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      lit = false,
    ) => {
      const [x, z] = pt(u, v)
      if (lit) g.lit(color, x, y, z, w, h, d, turn)
      else g.box(color, x, y, z, w, h, d, turn)
    }
    const sign = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      top: number,
      rows: number,
    ) => {
      const [x, z] = pt(u, v)
      panel(192, top, 576, rows, x, y, z, w, h, turn)
    }
    for (const y of [5.08, 9.43, 13.87]) {
      box(steel, 22.4, y, 15.46, 17.4, 0.29, 2.96)
      box(brass, 22.4, y + 0.1, 13.96, 17.4, 0.094, 0.09)
      box(station ? 0x94e7e6 : 0xffc26f, 22.4, y - 0.14, 14.02, 17.4, 0.047, 0.13, true)
    }
    for (const y of [5.25, 9.6]) {
      box(wall, 23.45, y + 2, 16.18, 15.4, 4, 0.25)
      box(steel, 30.96, y + 2, 15.1, 0.18, 4, 2.38)
      for (let i = 0; i < 5; i++) {
        const u = 17.54 + 2.94 * i
        box(steel, u - 1.47, y + 2, 14.37, 0.13, 4.09, 0.2)
        box(brass, u - 1.47, y + 2, 14.23, 0.047, 4, 0.09)
        if (book || (station && i % 2 === 0)) sign(u, y + 1.85, 16.036, 2.83, 3.5, 106, 406)
        if (!book)
          for (let j = 0; j < 5; j++) box(brass, u - 1 + j * 0.52, y + 2, 15.93, 0.065, 3.9, 0.08)
        // Recessed booths, bench backs and warm backlit timber screens.
        if (!station) {
          if (!book) {
            box(0xb66532,u,y+2,16.016,2.76,3.51,.035,true)
            for(let j=-2;j<=2;j++) box(0x382527,u+.5*j,y+2,15.972,.058,3.6,.062)
          }
          box(0xffc175,u,y+3.48,15.86,2.78,.084,.13,true)
          for(const side of [-1,1]){
            const seat=u+side*.95
            box(0x8c3421,seat,y+.51,15.23,.57,.16,1.14)
            box(0x68261e,seat+side*.23,y+.858,15.23,.116,.76,1.17)
            box(0x312524,seat,y+.246,15.23,.53,.42,.98)
          }
          box(0x513222,u,y+.43,15.25,.14,.86,.14)
          box(0xbd773d,u,y+.91,15.25,1.12,.097,1.21)
          for(let j=-1;j<=1;j++) box(j===0?0x585b36:0xffddb1,u+.294*j,y+1.071,15.24,.103,.24,.1)
        }
        box(0x915538, u, y + 0.85, 14.97, 2.78, 0.1, 0.7)
        if (station) box(steel, u, y + 0.39, 14.97, 2.48, 0.78, 0.51)
        for (const side of [-1, 1]) {
          box(
            station ? 0xb2f8ff : 0xffd095,
            u + side * 0.71,
            y + 3.82,
            15.11,
            0.92,
            0.065,
            0.3,
            true,
          )
          box(0x302725, u + side * 0.8, y + 2.93, 14.95, 0.03, 1.77, 0.03)
          if (style === 3) {
            const [x, z] = pt(u + side * 0.8, 14.95)
            g.addPart(lantern, paper, i % 2 ? 0xf24523 : 0xfe9a47, x, y + 2.38, z, 0.42, 0.66, 0.42)
            box(steel, u + side * 0.8, y + 2.05, 14.95, 0.26, 0.092, 0.26)
          } else {
            box(
              station ? 0xb1fafa : 0xffd397,
              u + side * 0.8,
              y + 2.09,
              14.95,
              0.56,
              0.3,
              0.47,
              true,
            )
            box(steel, u + side * 0.8, y + 2.26, 14.95, 0.63, 0.09, 0.52)
          }
          box(0xeacfa1, u + side * 0.62, y + 1.04, 14.91, 0.13, 0.23, 0.13)
        }
      }
      const [x, z] = pt(23.48, 14.45)
      if(style===3){
        // Rebuild dining bays with recessed glazing, slatted ceilings and service settings.
        for(let j=0;j<5;j++){
          const u=17.54+2.94*j
          const [cx,cz]=pt(u,14.4)
          g.addPart(pane,windows,0xffffff,cx,y+2,cz,2.79,3.95,1,turn)
          for(let k=-3;k<=3;k++)box(k%2?0x663b28:0x342325,u+k*.39,y+3.89,15.12,.29,.15,1.88)
          for(const side of [-1,1]){
            const [px,pz]=pt(u+side*.34,14.94)
            g.addPart(bowl,ceramic,0xf6ede3,px,y+1.028,pz,.205,.122,.205)
            for(const diff of [-.015,.015])box(0x372421,u+side*.34+diff,y+.969,14.7,.012,.014,.26)
          }
        }
      }else g.addPart(pane, book?bookshopGlass:windows, 0xffffff, x, y + 2, z, 14.91, 3.98, 1, turn)
      for (const offset of [1.18, 3.24]) box(steel, 23.48, y + offset, 14.33, 15.06, 0.084, 0.13)
    }
    box(steel, 23.45, 9.45, 13.9, 14.93, 0.99, 0.24)
    sign(23.45, 9.45, 13.765, 7.72, 0.934, 0, 106)
    for (let j = 0; j < 7; j++) box(brass, 14.17 + j * 0.31, 9.43, 14.41, 0.13, 9, 0.67)
  }
  g.box(steel, 14.15, 9.5, -14.15, 3.32, 9.33, 1.55, -half / 2)
  panel(0, 0, 192, 512, 13.586, 9.5, -13.586, 3.04, 9.04, -half / 2)
  // Return the blade lettering around the two narrow edges for approaching drivers.
  for (const side of [-1,1]) {
    const offset = side * 1.682 / Math.SQRT2
    panel(0,0,192,512,14.15+offset,9.5,-14.15+offset,1.4,7.1,-half/2+side*half)
  }
  finish(g)
}

export function kasumiCorners(parent: T.Group) {
  const lots = [
    [38, -38],
    [-38, -38],
    [-38, 38],
    [38, 38],
  ]
  const corners = lots.map(([x, z], i) => {
    const g = new SetPiece()
    g.name = 'Kasumi • ' + styles[i].name
    g.rotation.y = half * i
    const update = i === 0 ? panorama(g) : undefined
    if (i) rooms(g, i)
    g.build()
    parent.add(g)
    return { g, id: lotId(x, z), update }
  })
  return (p: T.Vector3, t: number) => {
    const d = p.lengthSq()
    for (const { g, id, update } of corners) {
      const range = (mobile ? 172 : 280) + (g.visible ? 26 : 0)
      const start = failures.get(id)?.start
      g.visible =
        d < range * range && (!ruins.has(id) || (start !== undefined && destruction.clock < start))
      if (g.visible) update?.(t)
    }
  }
}
