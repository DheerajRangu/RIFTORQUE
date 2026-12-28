import * as T from 'three'
import { ridge, mountainLine, trailOffset, eastEdge } from './metro-map'
import type { SetPiece, cityWalls } from './streetscape'
import { strata, pavement } from './field'
import { mobile } from './mobile'

const rock = new T.MeshStandardMaterial({
  map: strata,
  bumpMap: strata,
  bumpScale: 0.23,
  roughness: 0.95,
  color: 0x878b8d,
  side: T.DoubleSide,
})
const stone = new T.DodecahedronGeometry(1, 0)
const time = { value: 0 }
export function mountainClock(t: number) {
  time.value = t
}
function waterfall(g: SetPiece, z: number) {
  const p = ridge(z)
  const water = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock: time },
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float clock;
  void main(){
   float u=v.x+.012*sin(v.y*9.+clock*3.);
   float t=v.y+clock*.65;
   float streak=.5+.24*sin(139.*u+sin(18.*t))+.14*sin(233.*u-36.*t)+.11*sin(48.*u+7.*t);
   float edge=smoothstep(0.,.16,min(u,1.-u));
   float foam=1.-smoothstep(0.,.19,v.y);
   gl_FragColor=vec4(mix(vec3(.26,.51,.57),vec3(.93,.97,1.),streak*.74+foam*.26),edge*(.4+.5*streak+.1*foam));
   #include <colorspace_fragment>
  }`,
  })
  const geo = new T.PlaneGeometry(9, 22, 24, 16)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i)
    pos.setZ(
      i,
      ridge(z - u).x -
        p.x +
        2.2 * Math.cos(u * 0.37) +
        Math.sin(u * 2.5 + v * 0.18) * 0.18 +
        Math.max(0, -v - 6) * 0.18,
    )
  }
  const sheet = new T.Mesh(geo, water)
  sheet.rotation.y = Math.PI / 2
  sheet.position.set(p.x - 15.1, p.y + 10, z)
  g.add(sheet)
  for (let i = -5; i <= 5; i++) {
    const y = p.y + 9 + i * 1.9
    for (const s of [-1, 1])
      g.addPart(stone, rock, 0x888886, p.x - 19, y, z + s * (6 + Math.cos(i)), 4.7, 4.4, 3, i)
  }
  g.addPart(stone, rock, 0x98979a, p.x - 19, p.y + 19, z, 4.2, 2.3, 9)
  for (let n = -5; n <= 5; n++) {
    const a = ridge(z + n)
    g.box(0x52878d, a.x - 14, a.y + 0.06, z + n, 4, 0.18, 1.2)
    g.addPart(stone, rock, 0x96958a, a.x - 16, a.y + 20, z + n, 2.9, 1.7, 1.4, n)
  }
  const spray = new T.Mesh(
    new T.PlaneGeometry(6, 3),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { clock: time },
      vertexShader: water.vertexShader,
      fragmentShader: `varying vec2 v;uniform float clock;void main(){
 float d=length((v-.5)*2.);float a=1.-smoothstep(.08,1.,d);
 gl_FragColor=vec4(.75,.91,.96,a*(.36+.1*sin(15.*v.x+clock*3.)));
 #include <colorspace_fragment>
 }`,
    }),
  )
  spray.position.set(p.x - 12.5, p.y + 1, z)
  spray.rotation.y = 1
  g.add(spray)
}
function villa(g: SetPiece, walls: typeof cityWalls, z: number) {
  const p = ridge(z),
    x = p.x + 29,
    y = p.y + 2
  const gray = 0x35383b,
    wood = 0x965f40
  g.tile(14, x, y - 10.4, z, 15, 20, 17)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) g.box(gray, x + 7 * s, y / 2, z + 8 * t, 0.6, y, 0.6)
  walls.push([x, y + 2.9, z, 16, 6.7, 18])
  for (let n = 0; n < 2; n++) {
    const h = y + n * 3.5,
      dx = x + n * 1.6
    g.box(0xd3cabe, dx, h, z, 18, 0.36, 20)
    g.tile(12, dx, h + 1.7, z, 14, 3.35, 16)
    for (const s of [-1, 1]) {
      g.lit(0xffd5a1, dx, h + 0.24, z + 8.23 * s, 14, 0.07, 0.09)
      g.box(gray, dx, h + 1.14, z + s * 9.68, 17.6, 0.085, 0.085)
      for (let j = -8; j <= 8; j++) {
        g.box(gray, dx + j, h + 0.61, z + s * 9.68, 0.045, 1.12, 0.045)
        g.box(wood, dx + 7.13 * s, h + 1.69, z + j, 0.18, 3.4, 0.14)
      }
    }
  }
  g.box(gray, x + 1.6, y + 7, z, 18, 0.52, 20)
  for (let i = 0; i < 8; i++) g.box(wood, x - 4 + i, y + 7.6, z - 6, 0.49, 0.9, 5)
}
export function highlands(g: SetPiece, walls: typeof cityWalls) {
  // Cross sections span from the high escarpment down to the wooded valley.
  const land = new T.MeshStandardMaterial({
    map: strata,
    color: 0x76825e,
    roughness: 1,
    side: T.DoubleSide,
  })
  const dirt = new T.MeshStandardMaterial({
    map: strata,
    bumpMap: pavement,
    bumpScale: 0.07,
    color: 0xb29878,
    side: T.DoubleSide,
  })
  function surface(material: T.Material, section: (z: number) => number[][], rows = mountainLine) {
    const xyz: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    rows.forEach(({ x, y, z }, j) => {
      const pts = section(z),
        n = pts.length
      pts.forEach(([dx, h], i) => {
        xyz.push(x + dx, Math.max(-0.4, y + h), z)
        uv.push(dx / 10, (z + h * 0.7) / 13)
        const k = j * n + i
        if (j && i) idx.push(k - n - 1, k - n, k - 1, k - 1, k - n, k)
      })
    })
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.setIndex(idx)
    geom.computeVertexNormals()
    const mesh = new T.Mesh(geom, material)
    mesh.layers.enable(3)
    g.add(mesh)
  }
  const rise = (z: number) =>
    Math.min(1, (-z - 960) / 80, (z + 1920) / 80) *
    (20 + 6 * Math.sin(z * 0.056) + 3 * Math.cos(z * 0.21))
  surface(rock, (z) => [
    [-38, rise(z) + 3],
    [-24 + Math.cos(z), rise(z)],
    [-18 + Math.sin(z), rise(z) * 0.54],
    [-13, 0],
    [-11.9, -0.08],
  ])
  surface(land, (z) => {
    const side = eastEdge(z),
      h = ridge(z).y
    return [
      [-340, -h],
      [-165, rise(z) * 0.46 - h * 0.43],
      [-88, rise(z) + 6 * Math.sin(0.12 * z)],
      [-38, rise(z) + 3],
      [-12, -0.07],
      [12, -0.07],
      [side + 0.6, -0.07],
      [side + 15, -10],
      [side + 57, -36 + 6 * Math.cos(0.067 * z)],
      [side + 180, -h],
      [340, -h],
    ]
  })
  const rows = mountainLine.filter((p) => trailOffset(p.z))
  for (const [center, width, m, y] of [
    [0, 10, dirt, 0.036],
    [-1.1, 0.51, land, 0.062],
    [1.1, 0.51, land, 0.062],
  ] as const)
    surface(m, (z) => [-1, 1].map((s) => [trailOffset(z) + center + (s * width) / 2, y]), rows)
  for (const { x, y, z } of mountainLine) {
    const edge = eastEdge(z)
    if (z % 10 === 0) {
      g.tree(x - 31, y + rise(z) + 1, z, 10 + 4 * Math.cos(z))
      if (edge > 29) g.tree(x + edge * 0.47, y - 0.15, z, 11 + 3 * Math.sin(z))
      g.tree(x + edge + 4, Math.max(0, y - 3), z, 9 + 2 * Math.cos(z))
    }
    if (z < -1010 && z > -1870 && Math.cos(z) > 0.12) {
      const size = 3 + Math.sin(z * 1.47) * 1.5
      g.addPart(
        stone,
        rock,
        0xd5cbb7,
        x - 18,
        y + 4 + 3 * Math.cos(3 * z),
        z,
        size,
        1.7 * size,
        size * 1.15,
        z,
        0.17,
        z,
      )
    }
    for (let n = 0; n < (mobile ? 2 : 4); n++) {
      const f = Math.abs(Math.sin(z * 6.17 + n * 18.74))
      const dx = 40 + 45 * f
      g.tree(x - dx, y + rise(z) + 3 + (6 * Math.sin(0.12 * z) * (dx - 38)) / 50, z, 6 + 8 * f)
      const t = 0.1 + 0.87 * f
      g.tree(
        x + edge + 15 + 42 * t,
        Math.max(0, y - 10 + t * (-26 + 6 * Math.cos(0.067 * z))),
        z,
        8 + 5 * f,
      )
    }
  }
  for (let j = 0; j < (mobile ? 470 : 920); j++) {
    const x = -1896 + Math.abs(Math.sin(j * 78.922)) * 908,
      z = -1890 + ((j * 173) % 900),
      p = ridge(z)
    const dx = x - p.x
    if (dx > -345 && dx < 345) continue
    g.tree(x, 0, z, 9 + 8 * Math.cos(j) ** 2)
  }
  // Guard the planted median where the two routes are completely separated.
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1],
      q = rows[i]
    if (Math.min(trailOffset(p.z), trailOffset(q.z)) < 19) continue
    for (const lane of [0, 1]) {
      const a = p.x + (lane ? trailOffset(p.z) - 5.35 : 11.45)
      const b = q.x + (lane ? trailOffset(q.z) - 5.35 : 11.45)
      const x = (a + b) / 2,
        y = (p.y + q.y) / 2,
        z = (p.z + q.z) / 2
      const angle = Math.atan2(a - b, 5),
        len = Math.hypot(5, a - b)
      g.box(0x66492e, x, y + 0.66, z, 0.21, 0.35, len + 0.32, angle, 0, Math.atan2(q.y - p.y, len))
      g.box(0x453327, x, y + 0.25, z, 0.22, 1.26, 0.25)
      walls.push([x, y + 0.33, z, 0.3, 2.3, len + 0.32, angle])
    }
  }
  for (const z of [-1045, -1235, -1365, -1445, -1500]) villa(g, walls, z)
  for (const z of [-1290, -1805]) waterfall(g, z)
  for (const z of [-1545, -1865]) {
    const p = ridge(z)
    g.sign(
      '杉林   /   CEDAR TRAIL  ↗',
      '#264639',
      '#ffe8b1',
      p.x + 10,
      p.y + 3.47,
      z,
      5.6,
      1.34,
      0.19,
      z === -1545 ? 0 : Math.PI,
    )
    g.box(0x635441, p.x + 10, p.y + 1.5, z, 0.16, 3, 0.16)
  }
}
