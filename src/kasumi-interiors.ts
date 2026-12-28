import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { lotId, railZ } from './blocks'
import { bayWidth, brokenWindows, front } from './frontage'
import { climate } from './climate'
import { mobile } from './mobile'
import { SetPiece } from './streetscape'
import { signSheet } from './kasumi-station'

export const roomDepth = 5.6
export const furnishedFloor = (y: number) => y >= 22 && y <= 38
const steel = 0x222b34,
  brass = 0xbf8c51,
  porcelain = 0xf0e4d0
const box = new T.BoxGeometry(),
  pane = new T.PlaneGeometry()
const cushion = new RoundedBoxGeometry(1, 1, 1, 1, 0.21)
const glass = new T.MeshPhysicalMaterial({
  color: 0x90b5c6,
  roughness: 0.19,
  metalness: 0.29,
  clearcoat: 0.65,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
})

// Local +Z faces the avenue. Furniture is lit in room space so dozens of
// occupied rooms do not add dozens of lights to the vehicle shaders.
const indirect = new T.MeshBasicMaterial()
indirect.onBeforeCompile = (s) => {
  s.uniforms.conditions = climate.conditions
  const varying = 'varying vec3 roomPoint,roomFace;\n'
  s.vertexShader =
    varying +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    roomPoint = (instanceMatrix * vec4(position,1.)).xyz;
    roomFace = normalize(mat3(instanceMatrix)*normal);
  `,
    )
  s.fragmentShader =
    varying +
    'uniform vec4 conditions;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    float high=step(20.,roomPoint.y);
    vec2 bay=vec2(mod(roomPoint.x,4.)-2.,mod(roomPoint.y-22.,4.));
    float depth=max(0.,-roomPoint.z);
    float wall=min(2.-abs(bay.x),5.55-depth);
    float ao=.57+.43*smoothstep(.0,.46,min(abs(wall),abs(bay.y-.63)));
    float cove=.82+.26*smoothstep(2.4,3.75,bay.y);
    float direct=.55+.29*roomFace.y+.13*roomFace.z+.06*roomFace.x;
    float topLight=1.-smoothstep(.15,2.45,length(vec2(bay.x,depth-2.55)));
    float fill=mix(1.,ao*cove+.29*topLight,high);
    float daylight=conditions.x*(1.-smoothstep(0.,5.,depth))*.53;
    float marble=sin(roomPoint.x*13.+sin(depth*9.+roomPoint.x*7.)+depth*17.);
    float ledge=1.-.32*(1.-smoothstep(.0,.25,abs(roomPoint.y-.25)));
    float lobbyShade=(.83+.05*marble)*ledge+.14*cos(roomPoint.x*1.24);
    float edge=1.-smoothstep(.05,.38,abs(bay.x));
    vec3 tint=mix(vec3(1.,.81,.61),vec3(.73,.88,1.),step(.5,roomFace.x));
    float accent=.34*edge*(1.-smoothstep(.05,2.,abs(bay.y-2.)));
    diffuseColor.rgb*=mix(lobbyShade,fill+accent,high)*(direct+daylight);
    diffuseColor.rgb*=mix(vec3(1.),tint,.16);
    
    `,
    )
}

// Backlit artwork and wayfinding share a single atlas and draw per tower.
function artwork(hotel: boolean) {
  const sheet = signSheet(1024, 768),
    c = sheet.art
  const accent = hotel ? '#ffc97e' : '#92efe6'
  c.textAlign = 'center'
  c.fillStyle = hotel ? '#261f1a' : '#101f2c'
  c.fillRect(0, 0, 1024, 768)
  c.fillStyle = accent
  c.fillRect(20, 15, 984, 3)
  c.fillRect(20, 168, 984, 3)
  c.font = hotel ? 'bold 76px serif' : 'bold 74px sans-serif'
  c.fillText(hotel ? 'K A S U M I   G R A N D' : 'MIRAI   EXCHANGE', 512, 99, 943)
  c.font = 'bold 31px sans-serif'
  c.fillText(
    hotel ? '霞 グランドホテル      •      H O T E L' : '未来取引所      /      T O W E R   0 2',
    512,
    148,
  )
  // Layered lacquer panels above the headboards or a market chart.
  for (let row = 0; row < 2; row++) {
    const top = 192 + row * 288
    const sky = c.createLinearGradient(0, top, 0, top + 288)
    sky.addColorStop(0, row ? '#233b52' : '#b86546')
    sky.addColorStop(1, row ? '#dcb685' : '#fff1bd')
    c.fillStyle = sky
    c.fillRect(0, top, 512, 288)
    c.fillStyle = '#ffdf9a'
    c.beginPath()
    c.arc(row ? 339 : 159, top + 104, 63, 0, Math.PI * 2)
    c.fill()
    for (let k = 0; k < 5; k++) {
      c.fillStyle = ['#9b7763', '#735d50', '#425254', '#203d45', '#142531'][k]
      c.beginPath()
      c.moveTo(0, top + 288)
      for (let x = 0; x <= 512; x += 2)
        c.lineTo(
          x,
          top +
            138 +
            k * 28 +
            27 * Math.sin(x * 0.013 + k * 7 + row * 4) +
            6 * Math.sin(x * 0.082 + k) +
            2 * Math.cos(x * 0.37),
        )
      c.lineTo(512, top + 288)
      c.fill()
    }
    c.fillStyle = row ? '#1b3e54' : '#112331'
    c.fillRect(512, top, 512, 288)
    c.textAlign = 'left'
    c.fillStyle = '#e0faff'
    c.font = 'bold 26px sans-serif'
    c.fillText(row ? 'MIRAI    /    02' : 'KASUMI    /    01', 538, top + 41)
    for (let r = 0; r < 6; r++) {
      c.fillStyle = '#486878'
      c.fillRect(533, top + 63 + r * 40, 472, 1)
      c.fillStyle = r % 3 ? '#8dc6d0' : '#efb35a'
      c.fillRect(533, top + 68 + r * 35, 16 + ((r * 71) % 116), 11)
    }
    c.strokeStyle = '#7bf0db'
    c.lineWidth = 4
    c.beginPath()
    for (let i = 0; i < 84; i++)
      c.lineTo(
        677 + i * 3.9,
        top + 201 - i * 1.2 + Math.sin(i * 0.31 + row) * 32 + Math.cos(i * 1.8) * 14,
      )
    c.stroke()
  }
  return sheet
}

function atrium(g: SetPiece, hotel: boolean, sheet: ReturnType<typeof artwork>) {
  const edge = hotel ? brass : 0x7496a1,
    wood = hotel ? 0x845336 : 0x254559
  const light = hotel ? 0xffd69a : 0x9be3f1
  const put = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
  ) => g.addPart(box, indirect, color, x, y, z, w, h, d, ry)
  put(hotel ? 0x8d7560 : 0x6c8490, 0, 0.14, -4.33, 14, 0.22, 8.82)
  put(wood, 0, 4.83, -8.6, 14, 9.3, 0.25)
  put(steel, 0, 9.34, -4.24, 14, 0.25, 8.65)
  // Travertine floor joints and a recessed entrance mat.
  for (let i = -5; i <= 5; i++) put(0x282424, i * 1.2, 0.254, -4.28, 0.012, 0.008, 8.46)
  for (let i = 0; i < 7; i++) put(0x282424, 0, 0.254, -0.61 - i * 1.2, 13.96, 0.008, 0.014)
  put(0x201f22, 0, 0.265, -1.25, 3.94, 0.018, 2.42)
  for (let i = -12; i <= 12; i++) {
    const x = i * 0.533
    put(wood, x, 4.72, -8.39, 0.31, 8.92, 0.24)
    put(edge, x + 0.156, 4.72, -8.24, 0.034, 8.92, 0.07)
    put(wood, x, 9.06, -4.25, 0.118, 0.31, 8.51)
  }
  if (hotel) sheet.panel(0, 192, 512, 288, 0, 3.71, -8.19, 5.52, 2.43)
  if (!hotel) sheet.panel(512, 480, 512, 288, 0, 3.71, -8.16, 4.76, 2.56)
  sheet.panel(0, 0, 1024, 184, 0, 5.95, 0.42, 8.9, 1.58)
  g.box(steel, 0, 5.95, 0.25, 9.18, 1.74, 0.29)
  for (const x of [-6.87, -bayWidth / 2, bayWidth / 2, 6.87]) {
    g.box(steel, x, 4.89, 0.017, 0.169, 9.31, 0.28)
    g.box(edge, x, 4.89, 0.17, 0.085, 9.31, 0.047)
  }
  for (const y of [4.13, 7.19, 9.26]) {
    g.box(steel, 0, y, 0, 14, 0.18, 0.31)
    g.lit(light, 0, y - 0.079, 0.154, 13.9, 0.028, 0.035)
  }
  for (const side of [-1, 1]) {
    put(wood, side * 6.95, 4.8, -4.25, 0.19, 9.4, 8.8)
    for (let i = 0; i < 11; i++) put(edge, side * 6.8, 4.7, -0.45 - i * 0.79, 0.17, 8.94, 0.08)
    // Lift bank with call panels, reveals and floor indicators.
    put(steel, side * 5.27, 1.87, -8.13, 2.5, 3.32, 0.18)
    for (const k of [-1, 1]) put(0x938b79, side * 5.27 + k * 0.52, 1.72, -8.01, 1.02, 2.89, 0.12)
    g.lit(light, side * 5.27, 3.35, -8.01, 0.42, 0.06, 0.12)
    g.lit(light, side * 3.81, 1.38, -8.19, 0.09, 0.22, 0.11)
    // Low upholstered lounge chairs and a stone side table.
    for (const z of [-2.05, -3.47, -4.89]) {
      put(steel, side * 5.92, 0.38, z, 1.1, 0.22, 1.23)
      put(hotel ? 0xa9633a : 0x3b7181, side * 5.92, 0.63, z, 1.18, 0.32, 1.33)
      put(hotel ? 0x83472a : 0x245464, side * 6.36, 1.03, z, 0.3, 0.71, 1.33)
    }
    put(0x393431, side * 4.55, 0.44, -3.15, 0.59, 0.41, 1.42)
    put(porcelain, side * 4.55, 0.69, -3.15, 0.85, 0.09, 1.8)
    for (let j = 0; j < 4; j++)
      put(wood, side * 4.55, 0.75 + j * 0.044, -3.2, 0.31, 0.038, 0.47, j * 0.08)
    put(steel, side * 5.6, 0.62, -0.83, 0.75, 0.75, 0.74)
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4
      g.addPart(
        box,
        indirect,
        j % 2 ? 0x547340 : 0x739361,
        side * 5.6 + 0.28 * Math.sin(a),
        1.5 + 0.19 * Math.cos(j * 3),
        -0.83 + 0.28 * Math.cos(a),
        0.22,
        1.58,
        0.048,
        a,
        0.28 + 0.027 * j,
      )
    }
    for (let j = 0; j < 3; j++) {
      const x = side * (1.4 + j * 1.87)
      g.lit(light, x, 8.92, -4.04, 0.105, 0.1, 7.85)
    }
    // Brushed threshold, door jambs and side fanlights.
    g.box(edge, side * 1.3, 1.86, 0.075, 0.09, 3.26, 0.16)
    g.lit(light, side * 1.3, 3.04, 0.16, 0.034, 0.7, 0.025)
    // Detailed underside to the rain canopy, outside the door swing.
    g.box(edge, side * 4.38, 4.65, 1.03, 0.08, 1.13, 2.26, 0, 0, 0.44)
  }
  g.box(steel, 0, 3.53, 0.14, 2.75, 0.19, 0.32)
  g.lit(light, 0, 3.45, 0.302, 2.48, 0.028, 0.016)
  g.box(edge, 0, 0.247, 0.04, 4.6, 0.02, 0.37)
  g.box(steel, 0, 4.17, 1.28, 13.9, 0.22, 2.71)
  g.box(edge, 0, 4.15, 2.66, 13.98, 0.26, 0.073)
  g.lit(light, 0, 4.04, 2.53, 13.8, 0.058, 0.14)
  for (let j = -16; j <= 16; j++) put(wood, j * 0.41, 4.04, 1.26, 0.09, 0.082, 2.36)
  // Concierge desk and suspended luminaires, kept behind the crash zone.
  put(steel, 0, 0.81, -5.64, 6.55, 1.12, 1.24)
  put(wood, 0, 0.91, -5, 6.56, 0.89, 0.074)
  put(porcelain, 0, 1.42, -5.65, 6.69, 0.104, 1.46)
  g.lit(light, 0, 1.32, -4.946, 6.55, 0.04, 0.05)
  for (const x of [-1.96, 0, 1.96]) {
    put(steel, x, 1.67, -5.73, 0.1, 0.4, 0.13)
    put(steel, x, 1.94, -5.71, 0.79, 0.46, 0.085)
    g.lit(light, x, 1.9, -5.66, 0.077, 0.028, 0.02)
  }
  for (let j = 0; j < 39; j++) {
    const t = j * 2.4,
      x = Math.sqrt(j) * 0.64 * Math.cos(t),
      z = -3.52 + Math.sin(t) * 1.54
    const y = hotel ? 5.26 + 0.9 * Math.sin(j * 0.89) + 0.032 * j : 5 + Math.abs(x) * 0.68
    put(steel, x, (y + 9) / 2, z, 0.018, 9 - y, 0.018)
    g.lit(light, x, y, z, 0.086, hotel ? 0.64 : 1.13, 0.086)
  }
}

// Five real floors face the station. The shell and furniture are split so
// street-level views do not submit all the laptop stands and curtain folds.
function rooms(
  shell: SetPiece,
  detail: SetPiece,
  hotel: boolean,
  sheet: ReturnType<typeof artwork>,
) {
  const metal = hotel ? brass : 0x758d96
  for (let floor = 22; furnishedFloor(floor); floor += 4) {
    const y = floor + 0.69
    const row = (floor - 22) / 4
    const put = (
      g: SetPiece,
      c: number,
      x: number,
      h: number,
      z: number,
      w: number,
      b: number,
      d: number,
      angle = 0,
    ) => g.addPart(box, indirect, c, x, y + h, z, w, b, d, angle)
    put(shell, hotel ? 0x704c36 : 0x505760, 0, 0.016, -2.8, 32, 0.04, 5.6)
    put(shell, 0xaaa9a0, 0, 3.184, -2.8, 32, 0.12, 5.6)
    shell.addPart(pane, glass, 0xffffff, 0, y + 1.58, 0.009, 32, 3.21, 1)
    shell.box(steel, 0, y + 2.87, 0.086, 32, 0.062, 0.105)
    for (let col = 0; col < 8; col++) {
      const x = col * 4 - 14,
        k = col * 13 + row * 17
      const on = k % 7 !== 0 && k % 7 !== 1
      const warm = hotel ? 0xffd195 : 0xc5ebff
      const wood = hotel ? 0x704124 : 0x364350
      const accent = hotel ? [0x8d412b, 0x284a4b, 0x6d4931][k % 3] : 0x386470
      const side = k % 2 ? 1 : -1
      const shade = on ? (hotel ? 0xdfaa74 : 0xaabac1) : 0x45494b
      put(shell, shade, x, 1.57, -5.48, 4, 3.16, 0.15)
      if (hotel || !(col % 2)) put(shell, shade, x - 1.98, 1.6, -2.78, 0.095, 3.2, 5.55)
      shell.box(metal, x, y + 1.58, 0.064, 0.069, 3.21, 0.116)
      if (on) {
        shell.lit(warm, x, y + 3.112, -2.8, hotel ? 2.6 : 3.1, 0.06, hotel ? 0.1 : 0.39)
        shell.lit(warm, x, y + 3.04, -5.19, 3.65, 0.08, 0.08)
      }
      if (hotel) {
        // Headboard, split pillows, runner, bedside tables and pendant shades.
        put(shell, wood, x, 0.96, -4.93, 3.84, 1.76, 0.18)
        put(shell, steel, x, 0.267, -3.57, 1.85, 0.48, 2.44)
        put(shell, on ? 0xf2e7d6 : 0x8e9699, x, 0.579, -3.52, 1.96, 0.23, 2.41)
        put(shell, accent, x, 0.715, -2.87, 1.98, 0.053, 0.68)
        sheet.panel(0, 192 + 288 * (k % 2), 512, 288, x, y + 2.34, 18 - front - 5.36, 2.02, 1.06)
        for (const s of [-1, 1]) {
          detail.addPart(
            cushion,
            indirect,
            porcelain,
            x + s * 0.45,
            y + 0.789,
            -4.3,
            0.81,
            0.195,
            0.51,
            s * 0.08,
            0,
            0.19,
          )
          put(detail, wood, x + s * 1.47, 0.38, -4.44, 0.68, 0.68, 0.72)
          put(detail, metal, x + s * 1.47, 0.47, -4.059, 0.21, 0.039, 0.034)
          put(detail, metal, x + s * 1.47, 2.35, -4.39, 0.03, 1.61, 0.03)
          detail.lit(on ? warm : 0x686566, x + s * 1.47, 1.49, -4.39, 0.44, 0.39, 0.44)
          const length = (on ? 0.24 : 0.76) + 0.099 * ((k + (s + 1) * 2) % 6)
          put(
            shell,
            on ? 0xb4a186 : 0x555761,
            x + s * (2 - length / 2),
            1.57,
            -0.36,
            length,
            3.09,
            0.14,
          )
          for (let j = 0; j < 6; j++)
            put(
              detail,
              on ? 0x937454 : 0x404652,
              x + s * (1.99 - (length * j) / 6),
              1.58,
              -0.27,
              length * 0.078,
              3.1,
              0.095,
            )
        }
        detail.addPart(cushion, indirect, accent, x + side * 1.22, y + 0.38, -1.26, 0.8, 0.56, 0.89)
        put(detail, accent, x + side * 1.61, 0.78, -1.26, 0.21, 0.72, 0.89)
        put(detail, metal, x + side * 0.47, 0.35, -1.35, 0.08, 0.65, 0.08)
        put(detail, wood, x + side * 0.47, 0.69, -1.35, 0.66, 0.05, 0.66)
      } else {
        const meeting = (row + Math.floor(col / 2)) % 3 === 0
        if (meeting && col % 2 === 0) {
          // Conference table and screen span the adjacent two bays.
          put(shell, wood, x + 2, 0.81, -2.85, 5.7, 0.12, 1.47)
          for (const j of [-1, 1]) put(shell, steel, x + 2 + j * 2, 0.4, -2.85, 0.2, 0.8, 1.09)
          sheet.panel(
            512,
            192 + 288 * (k % 2),
            512,
            288,
            x + 2,
            y + 1.81,
            18 - front - 5.37,
            3.65,
            2.05,
          )
        }
        if (!meeting) {
          put(shell, wood, x, 0.8, -2.37, 3.69, 0.095, 1.03)
          put(shell, accent, x, 1.07, -2.84, 3.7, 0.5, 0.05)
          for (const j of [-1, 1]) {
            const u = x + j * 0.92
            put(shell, steel, u, 0.43, -2.4, 0.37, 0.78, 0.61)
            put(detail, metal, u, 1.07, -2.34, 0.1, 0.49, 0.11)
            put(shell, steel, u, 1.345, -2.34, 1.05, 0.63, 0.085)
            if (on)
              sheet.panel(
                512,
                192 + 288 * ((k + (j + 1) / 2) % 2),
                512,
                288,
                u,
                y + 1.345,
                18 - front - 2.28,
                0.986,
                0.55,
              )
            put(detail, steel, u, 0.87, -1.97, 0.62, 0.042, 0.207)
            put(detail, wood, u, 1.13, -5, 1.73, 2.2, 0.71)
            for (let h = 0; h < 5; h++)
              put(detail, metal, u, 0.4 + h * 0.42, -4.63, 1.68, 0.04, 0.08)
          }
        }
        for (const j of [-1, 1]) {
          const u = x + j * 0.83,
            z = meeting ? -1.74 : -1.36
          put(detail, steel, u, 0.28, z, 0.097, 0.53, 0.097)
          put(detail, steel, u, 0.087, z, 0.56, 0.063, 0.42, j * 0.19)
          put(detail, accent, u, 0.57, z, 0.65, 0.13, 0.63, j * 0.12)
          put(shell, accent, u, 0.94, z + 0.28, 0.61, 0.72, 0.119, j * 0.12)
        }
        const length = on ? 0.12 + 0.14 * (k % 6) : 2.23
        put(shell, 0x73848b, x, 3.13 - length / 2, -0.24, 3.92, length, 0.057)
        for (let j = 1; j < length * 10; j++)
          put(detail, 0x495a63, x, 3.13 - 0.1 * j, -0.19, 3.92, 0.026, 0.033)
      }
    }
  }
}

export function towerInteriors(owner: T.Group, side: number) {
  const hotel = side < 0,
    x = 38 * side,
    id = lotId(x, railZ)
  const tower = new T.Group()
  tower.name = hotel ? 'Kasumi Grand Hotel' : 'Mirai Exchange'
  tower.rotation.y = (-side * Math.PI) / 2
  tower.position.set(side * (38 - front), 0, railZ)
  owner.add(tower)
  const lobby = new SetPiece(),
    shell = new SetPiece(),
    detail = new SetPiece()
  tower.add(lobby, shell, detail)
  // Close the podium behind the two shops either side of the atrium.
  for (const k of [-1, 1]) lobby.box(steel, 14 * k, 4.84, -front, 13.97, 9.64, 38.28)
  lobby.box(steel, 0, 4.84, -24, 14, 9.64, 30.6)
  detail.name = 'Room furnishings'
  shell.position.z = detail.position.z = 18 - front
  const entryArt = artwork(hotel)
  atrium(lobby, hotel, entryArt)
  rooms(shell, detail, hotel, entryArt)
  entryArt.finish(lobby)

  // Only the three lower panes respond to the storefront damage mask.
  lobby.addPart(pane, glass, 0xffffff, 0, 6.71, 0.011, 13.72, 5.21, 1)
  const lower = new T.InstancedMesh(pane, glass, 3)
  lower.name = 'Entrance glazing'
  tower.add(lower)
  const handles = new SetPiece()
  for (const k of [-1, 1]) {
    handles.box(steel, k * 0.026, 1.86, 0.036, 0.052, 3.22, 0.058)
    handles.box(hotel ? brass : 0xb6c6cb, k * 0.187, 1.65, 0.17, 0.054, 1.07, 0.055)
    for (const y of [1.23, 2.07]) handles.box(steel, k * 0.187, y, 0.097, 0.065, 0.065, 0.14)
    handles.box(steel, k * 0.64, 0.335, 0.065, 1.27, 0.14, 0.08)
  }
  handles.build()
  tower.add(handles)
  const matrix = new T.Matrix4()
  let previous = -1
  for (const g of [lobby, shell, detail]) g.build()
  // Subtle interior elements never cast shadows on the outside pavement.
  detail.traverse((o) => {
    o.layers.disable(2)
    o.layers.disable(3)
    o.layers.disable(5)
  })
  return (p: T.Vector3) => {
    const distance = (p.x - side * 20) ** 2 + (p.z - railZ) ** 2 + (p.y - 31) ** 2
    const limit = (mobile ? 43 : 73) + (detail.visible ? 7 : 0)
    detail.visible = distance < limit * limit
    const mask = brokenWindows.get(id)?.[hotel ? 1 : 3] ?? 0
    if (mask !== previous) {
      previous = mask
      handles.visible = !(mask & (1 << 4))
      for (let i = 0; i < 3; i++) {
        if (mask & (1 << (i + 3))) matrix.makeScale(0, 0, 0)
        else
          matrix.makeScale(bayWidth - 0.032, 3.88, 1).setPosition((i - 1) * bayWidth, 2.18, 0.018)
        lower.setMatrixAt(i, matrix)
      }
      lower.instanceMatrix.needsUpdate = true
      lower.computeBoundingSphere()
    }
  }
}
