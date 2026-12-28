import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { basic, canvas, glow, texture } from './car'
import { build, profile } from './figure'
import { receivesSun } from './lighting'

type FleetKind = 'bus' | 'delivery' | 'rescue' | 'fire'
const ivory = 0xe2e4dd,
  black = 0x11191e,
  steel = 0x9eaeb7,
  seal = 0x252e34
const enamel = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.26, roughness: 0.37 })
receivesSun(enamel)
const interior = new T.MeshBasicMaterial({ vertexColors: true })
const glass = new T.MeshStandardMaterial({
  color: 0x284357,
  metalness: 0.36,
  roughness: 0.16,
  transparent: true,
  opacity: 0.46,
  depthWrite: false,
})
const shade = new T.MeshBasicMaterial({
  map: glow,
  color: 0x000000,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
})
const prototypes = new Map<FleetKind, T.Group>()

// The seat and passenger mesh is shared by every vehicle of the same type.
function cabin(bus: boolean, z: number) {
  const { box, add, finish } = build()
  const skin = [0xd59b78, 0x885a43, 0xe1ae91, 0xb67650]
  function person(x: number, d: number, i: number) {
    const shirt = [0x324764, 0x946455, 0x433f44, 0x54766c][i % 4]
    const face = skin[i % 4]
    add(
      profile(
        [
          [-0.06, 0.174, 0.123],
          [0.27, 0.169, 0.119],
          [0.4, 0.215, 0.115],
          [0.46, 0.092, 0.093],
        ],
        9,
      ),
      shirt,
      x,
      1.155,
      d,
    )
    add(
      profile(
        [
          [0, 0.062, 0.071],
          [0.076, 0.062, 0.077],
          [0.1, 0.081, 0.103, -0.021],
          [0.21, 0.093, 0.101],
          [0.278, 0.058, 0.069],
        ],
        10,
      ),
      face,
      x,
      1.58,
      d - 0.035,
    )
    add(
      new T.SphereGeometry(0.104, 9, 6).scale(1, 1.03, 1.06),
      i % 3 === 0 ? 0x342723 : 0x17181d,
      x,
      1.815,
      d - 0.015,
    )
    for (const s of [-1, 1]) {
      add(new T.CylinderGeometry(0.06, 0.048, 0.32, 7), shirt, x + s * 0.206, 1.409, d - 0.047, 0, 0.42)
      if (!i)
        add(
          new T.CylinderGeometry(0.044, 0.051, 0.32, 7),
          shirt,
          x + s * 0.195,
          1.344,
          d - 0.25,
          0,
          -1.16,
        )
    }
  }
  person(0.57, -z + 0.63, 0)
  box(black, 0, 1.403, -z + 0.164, 2.07, 0.083, 0.296)
  add(new T.TorusGeometry(0.158, 0.016, 4, 18), 0x141517, 0.57, 1.458, -z + 0.233, 0, -0.62)
  if (bus) {
    for (const s of [-1, 1]) {
      box(0xd3984a, s * 0.403, 2.228, 0, 0.033, 0.033, 7.78)
      for (let j = 0; j < 7; j++) {
        const d = 3.51 - j * 0.946
        if (s < 0 && (j === 3 || j === 2)) continue
        box(0x334b58, s * 0.728, 1.329, d + 0.136, 0.49, 0.547, 0.106)
        box(0x779397, s * 0.728, 1.616, d + 0.136, 0.454, 0.082, 0.114)
        if ((j + 2 * s + 6) % 3) person(s * 0.728, d, 1 + j + (s + 1) * 4)
        box(0xe1b154, s * 0.408, 2.139, d, 0.021, 0.18, 0.021)
        add(new T.TorusGeometry(0.052, 0.009, 4, 9), 0xe8c486, s * 0.408, 1.999, d)
      }
      for (const d of [-2.32, 0.93, 2.53]) box(0xe4a342, s * 0.412, 1.857, d, 0.031, 1.27, 0.031)
      box(0xffe7ba, s * 0.652, 2.369, 0, 0.122, 0.042, 8.16)
    }
  }
  const mesh = new T.Mesh(finish(), interior)
  return mesh
}

function fleetModel(kind: FleetKind) {
  const root = new T.Group()
  const bus = kind === 'bus',
    rescue = kind === 'rescue',
    z = bus ? 4.27 : 2.61
  root.userData.length = z
  root.name = kind
  const fire = kind==='fire'
  const paint = fire ? 0xc9291c : ivory
  const accent = fire ? 0xffda80 : bus ? 0x138480 : rescue ? 0xc33a28 : 0xd58121
  const { add, box, finish } = build()
  const lamps = build()
  function panel(c: number, x: number, y: number, d: number, w: number, h: number, l: number, r: number) {
    const rounded = new RoundedBoxGeometry(w, h, l, 1, r)
    // RoundedBoxGeometry is a triangle soup. Match the indexed fleet pieces.
    if (!rounded.index)
      rounded.setIndex(Array.from({ length: rounded.attributes.position.count }, (_, i) => i))
    add(rounded, c, x, y, d)
  }
  panel(paint, 0, 0.825, 0, 2.236, 1.038, z * 2, 0.125)
  panel(seal, 0, 0.386, 0, 2.2, 0.19, z * 2 + 0.052, 0.08)
  panel(accent, 0, 1.124, 0, 2.252, 0.142, 2 * z + 0.013, 0.064)
  panel(black, 0, 1.327, 0, 2.241, 0.12, 2 * z, 0.059)
  panel(paint, 0, 2.515, 0, 2.23, 0.271, 2 * z, 0.126)
  panel(seal, 0, 2.685, 0.65, 1.654, 0.173, bus ? 3.18 : 1.77, 0.07)
  for (let i = -4; i <= 4; i++) box(steel, 0, 2.781, 0.65 + i * 0.162, 1.29, 0.021, 0.051)
  if (!bus) {
    panel(paint, 0, 1.874, 0.892, 2.237, 1.626, 2 * z - 1.77, 0.07)
    box(accent, 0, 1.316, 0.9, 2.26, 0.294, 2 * z - 1.78)
    box(black, 0, 1.587, z + 0.016, 0.027, 1.916, 0.032)
    for (const s of [-1, 1]) {
      for (const y of [0.98, 1.68, 2.32]) box(steel, s * 0.94, y, z + 0.045, 0.181, 0.056, 0.047)
      box(seal, s * 0.773, 1.617, z + 0.046, 0.038, 1.68, 0.048)
      box(black, s * 0.678, 1.012, z + 0.086, 0.223, 0.059, 0.044)
      if (rescue) {
        box(black, s * 0.422, 1.967, z + 0.041, 0.694, 0.55, 0.062)
        box(0x233749, s * 0.422, 1.967, z + 0.076, 0.628, 0.479, 0.017)
        // Orange rescue chevrons on both sides of the medical compartment.
        for (let i = 0; i < 3; i++) {
          for (const k of [-1, 1])
            add(
              new T.BoxGeometry(0.024, 0.343, 0.105),
              0xef5724,
              s * 1.136,
              1.998 + k * 0.128,
              0.37 + i * 0.27,
              0,
              k * 0.61,
            )
        }
        lamps.box(0xff4026, s * 0.591, 2.734, -1.72, 0.47, 0.146, 0.314)
      } else {
        for (let j = 0; j < 8; j++) box(steel, s * 1.119, 1.99, 0.27 + j * 0.294, 0.021, 1.001, 0.026)
      }
    }
    if (rescue || fire) {
      // Rear high-visibility strips, corner flashers and folding step.
      for (const side of [-1,1]) {
        for (let row=0;row<4;row++) {
          add(new T.BoxGeometry(.81,.097,.019), row%2 ? 0xffda51 : 0xcf301c,
            side*.49,.65+.115*row,z+.046,side*.32)
        }
        lamps.box(0xff3927,side*.983,2.049,z+.045,.128,.313,.038)
        lamps.box(0xffcb68,side*.983,1.831,z+.045,.128,.069,.038)
        box(steel,side*.512,.337,z+.117,.91,.055,.183)
        box(black,side*.73,.416,z+.089,.072,.17,.083)
      }
    }
    if(fire){
      for (const side of [-1,1]) {
        box(seal,side*1.13,.877,0,.05,.388,.99)
        for (const port of [-1,0,1]) {
          add(new T.CylinderGeometry(.116,.116,.11,12),steel,side*1.18,.89,port*.33,Math.PI/2)
          add(new T.CylinderGeometry(.078,.078,.12,12),black,side*1.19,.89,port*.33,Math.PI/2)
        }
      }
      for (let j=0;j<9;j++) box(steel,0,1.55+.073*j,z+.042,1.41,.041,.039)
      for(const side of [-1,1]){
        box(steel,side*.44,2.94,0,.065,.095,4.84)
        box(seal,side*1.14,1.98,1.18,.045,1.04,2.5)
        for(let i=0;i<12;i++)box(steel,side*1.17,1.52+i*.083,1.18,.028,.062,2.44)
        box(black,side*1.19,1.76,1.2,.044,.068,.46)
        for(const end of [-1,1])box(seal,side*.44,2.79,end*1.68,.08,.27,.09)
      }
      for(let k=-7;k<=7;k++)box(steel,0,2.94,k*.31,.88,.06,.065)
    }
    if (rescue) box(black, 0, 2.676, -1.72, 1.75, 0.097, 0.344)
  } else {
    for (const hand of [-1,1]) {
      lamps.box(0xff6320,hand*.93,2.56,z+.006,.156,.051,.024)
      box(steel,hand*.718,.758,z+.052,.058,.22,.043)
      box(black,hand*.716,.572,z+.017,.043,.067,.056)
      box(seal,hand*1.12,.946,0,.017,.051,z*1.93)
      for(let k=-2;k<=2;k++) box(steel,hand*1.12,.736,k*1.42,.02,.371,.021)
    }
    box(black,0,1.189,z+.049,1.54,.092,.057)
    lamps.box(0xff2020,0,2.548,z+.014,.52,.044,.021)
    panel(seal, 0, 0.867, z + 0.01, 1.45, 0.4, 0.076, 0.038)
    for (let j = -3; j <= 3; j++) box(steel, 0, 0.867 + j * 0.05, z + 0.055, 1.29, 0.013, 0.024)
    box(seal, 0, 2.332, z, 2.057, 0.431, 0.037)
    box(seal, 0, 2.332, -z, 2.057, 0.431, 0.037)
    box(black, 0, 1.779, z, 0.042, 0.816, 0.046)
  }
  const windows = new T.Mesh(new RoundedBoxGeometry(2.192, 1.145, bus ? z * 2 : 2.668, 2, 0.112), glass)
  windows.position.set(0, 1.869, bus ? 0 : -1.279)
  // The distant tint replaces all seat and passenger geometry in a single draw.
  const saloon = new T.LOD()
  const inside = new T.Group()
  inside.add(windows, cabin(bus, z))
  saloon.addLevel(inside, 0)
  const far = new T.Mesh(
    new T.BoxGeometry(2.196, 1.137, bus ? z * 2 : 2.666),
    new T.MeshStandardMaterial({
      color: 0x223944,
      metalness: 0.41,
      roughness: 0.24,
    }),
  )
  far.position.copy(windows.position)
  saloon.addLevel(far, 48, 0.12)
  root.add(saloon)
  for (const s of [-1, 1]) {
    box(seal, s * 1.023, 1.887, -z + 0.064, 0.116, 1.169, 0.155)
    box(seal, s * 1.105, 1.884, -z + 0.957, 0.076, 1.145, 0.087)
    box(seal, s * 1.166, 2.197, -z + 0.291, 0.333, 0.056, 0.06)
    panel(black, s * 1.29, 1.98, -z + 0.291, 0.185, 0.464, 0.145, 0.063)
    box(steel, s * 1.29, 1.98, -z + 0.216, 0.145, 0.391, 0.017)
    box(black, s * 0.452, 1.549, -z - 0.022, 0.622, 0.033, 0.029, s * 0.26)
    panel(black, s * 0.789, 0.772, -z - 0.004, 0.501, 0.231, 0.074, 0.035)
    lamps.box(0xffeed6, s * 0.786, 0.791, -z - 0.047, 0.425, 0.067, 0.022)
    lamps.box(0xffab48, s * 0.969, 0.702, -z - 0.049, 0.089, 0.036, 0.02)
    panel(black, s * 0.919, 0.852, z + 0.016, 0.203, 0.506, 0.11, 0.046)
    for (let j = 0; j < 3; j++)
      lamps.box(
        j === 2 ? 0xff9e31 : 0xd2281b,
        s * 0.919,
        0.698 + j * 0.15,
        z + 0.077,
        0.139,
        0.094,
        0.021,
      )
    box(black, s * 1.126, 0.533, 0, 0.024, 0.084, 2 * z - 0.14)
    for (const t of [-1, 1]) {
      const axle = t * (z - 1.06)
      add(new T.CylinderGeometry(0.416, 0.416, 0.298, 26), 0x0f1319, s * 1.048, 0.418, axle, Math.PI / 2)
      add(new T.CylinderGeometry(0.251, 0.251, 0.038, 20), steel, s * 1.183, 0.418, axle, Math.PI / 2)
      add(new T.CylinderGeometry(0.106, 0.106, 0.045, 12), seal, s * 1.204, 0.418, axle, Math.PI / 2)
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9
        add(
          new T.CylinderGeometry(0.033, 0.033, 0.009, 6),
          black,
          s * 1.205,
          0.418 + 0.178 * Math.cos(a),
          axle + 0.178 * Math.sin(a),
          Math.PI / 2,
        )
      }
      add(
        new T.TorusGeometry(0.45, 0.035, 5, 18, Math.PI).rotateY(Math.PI / 2),
        seal,
        s * 1.127,
        0.413,
        axle,
      )
      lamps.box(0xffac4e, s * 1.146, 0.676, t * (z - 0.29), 0.021, 0.051, 0.129)
    }
    if (bus) {
      box(seal, s * 1.026, 1.9, z - 0.06, 0.125, 1.159, 0.146)
      for (let j = -3; j <= 3; j++) box(seal, s * 1.093, 1.91, j, 0.082, 1.156, 0.058)
      box(seal, s * 1.108, 2.173, 0, 0.035, 0.029, 8.346)
      for (const d of [-2.14, 0.97]) {
        box(seal, s * 1.13, 1.333, d, 0.052, 2.141, 1.137)
        for (const k of [-1, 1]) {
          box(0x193640, s * 1.159, 1.482, d + 0.263 * k, 0.022, 1.574, 0.451)
          box(steel, s * 1.176, 1.393, d + 0.117 * k, 0.028, 0.459, 0.027)
        }
        box(0xffb638, s * 1.161, 0.413, d, 0.016, 0.06, 1.064)
      }
    }
  }
  box(black, 0, 0.778, -z - 0.013, 0.907, 0.198, 0.063)
  for (let i = -1; i <= 1; i++) box(steel, 0, 0.778 + i * 0.054, -z - 0.047, 0.866, 0.013, 0.026)
  box(black, 0, 0.548, z + 0.03, 0.519, 0.177, 0.067)
  lamps.box(0xe5dfbb, 0, 0.547, z + 0.068, 0.431, 0.132, 0.015)
  root.add(new T.Mesh(finish(), enamel), new T.Mesh(lamps.finish(), interior))
  const board = canvas(768, 136)
  board.fillStyle = '#101516'
  board.fillRect(0, 0, 768, 136)
  board.fillStyle = bus ? '#ffc263' : '#f7f0dd'
  board.font = 'bold 86px sans-serif'
  board.fillText(bus ? '08   KASUMI  中央' : rescue ? 'RESCUE   119' : fire ? 'KASUMI   FIRE' : 'KYO   EXPRESS', 24, 101, 720)
  const ink = new T.MeshBasicMaterial({ map: texture(board) })
  for (const s of [-1, 1]) {
    const sign = new T.Mesh(new T.PlaneGeometry(1.924, 0.337), ink)
    sign.position.set(0, bus ? 2.334 : s > 0 ? 2.397 : 2.328, s * (z + 0.052))
    sign.rotation.y = s < 0 ? Math.PI : 0
    root.add(sign)
  }
  const foot = new T.Mesh(new T.PlaneGeometry(4.46, 2 * z + 4), shade)
  foot.rotation.x = -Math.PI / 2
  foot.position.y = 0.025
  root.add(foot)
  return root
}

// Each instance has independent brake lights, with shared geometry for all fixed parts.
const braking = basic('#ff3921'),
  running = basic('#8b130d')
export function serviceVehicle(kind: FleetKind) {
  if (!prototypes.has(kind)) prototypes.set(kind, fleetModel(kind))
  const root = prototypes.get(kind)!.clone()
  const bar = new T.Mesh(new T.BoxGeometry(1.21, 0.051, 0.022), running)
  bar.position.set(0, 2.56, root.userData.length + 0.035)
  root.add(bar)
  stopLamps.set(root, bar)
  return root
}

const stopLamps = new WeakMap<T.Group, T.Mesh>()
export function serviceBrake(root: T.Group, brake: boolean) {
  const bar = stopLamps.get(root)
  if (bar) bar.material = brake ? braking : running
}
