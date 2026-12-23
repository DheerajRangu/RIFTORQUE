import * as T from 'three'
import { canvas, texture } from './car'
import {
  bridges,
  riverX,
  rimWidth,
  riverBank,
  rimRoad,
  passSites,
  stormX,
  sideRoads,
  nearLane,
} from './basin-map'
import type { Put, Mat } from './scenery'
import { splash } from './overboard'
import { mobile } from './mobile'
// Separate pieces of land leave an open channel, including under the bridges.
export function bankFloor() {
  const g = new T.BufferGeometry(),
    xyz: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  for (const side of [-1, 1]) {
    for (const p of riverBank) {
      const i = xyz.length / 3
      for (const x of [p.x + side * rimWidth(p.z), 768 * side]) {
        xyz.push(x, -p.z, 0)
        uv.push(0.5 + x / 1536, 0.5 - p.z / 1536)
      }
      if (p.z > -768)
        faces.push(
          ...(side < 0 ? [i - 2, i - 1, i, i, i - 1, i + 1] : [i - 2, i, i - 1, i, i + 1, i - 1]),
        )
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const time = { value: 0 }
let wall: T.Group | undefined
export function moveWall(t: number, free: boolean) {
  time.value = t
  if (wall) {
    wall.position.x = stormX(t)
    wall.visible = free
  }
}
export function forgetWall() {
  wall = undefined
}
const noise = `
float hash(vec2 p){vec3 f=fract(p.xyx*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
float n(vec2 v){vec2 i=floor(v),s=fract(v);s=s*s*(3.-2.*s);
return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),s.x),s.y);}
`
export function channel(
  park: T.Group,
  rock: T.Texture,
  put: Put,
  mat: Mat,
  materials: Map<string, T.Material>,
  rand: () => number,
  shade: CanvasRenderingContext2D,
  main: T.Vector3[],
) {
  const shore = new T.MeshStandardMaterial({
    map: rock,
    color: '#e9bd9d',
    side: T.DoubleSide,
    vertexColors: true,
  })
  const profile = [
    [0, 0.01],
    [1, -2],
    [3, -4],
    [4, -10],
    [9, -13],
    [16, -14.2],
    [21, -17.6],
    [33, -20],
  ]
  const xyz: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  for (const side of [-1, 1])
    for (const p of riverBank) {
      const width = rimWidth(p.z)
      for (const [j, [d, y]] of profile.entries()) {
        const f = xyz.length / 3,
          u = rand()
        xyz.push(p.x + side * (width - d + (j ? u * 2 : 0)), y + (j ? rand() - 0.5 : 0), p.z)
        uv.push(p.z / 26 + y * 0.023, y / 15)
        const light = (0.66 + u * 0.36) * (j === 2 || j === 4 ? 0.67 : 1)
        rgb.push(light, light, light)
        const b = f - profile.length
        if (p.z > -768 && j) idx.push(b - 1, b, f - 1, b, f, f - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  park.add(new T.Mesh(geo, shore))
  const water = new T.ShaderMaterial({
    uniforms: { time, splash },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p;uniform float time;void main(){
   p=(modelMatrix*vec4(position,1.)).xyz;
   p.y+=.075*sin(.52*p.z+time*2.)+.08*sin(p.x*.73+p.z*.24-time);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
    fragmentShader: `varying vec3 p;uniform float time;uniform vec4 splash;
  ${noise}
  void main(){
    float z=p.z,x=p.x-306.-31.*sin(z*.014)-13.*sin(z*.026);
    float depth=45.+4.*sin(z*.048)+2.*cos(z*.087)-19.-abs(x);
    vec2 q=vec2(x,z+time*3.);
    float w=n(q*vec2(.92,1.62)+time*.3)*.49+n(q*vec2(.23,.86))*.32+.19*n(q*.062);
    float d=distance(cameraPosition,p);
    vec3 col=mix(vec3(.065,.31,.29),vec3(.014,.117,.13),smoothstep(-1.,17.,depth+w*6.-4.));
    col+=vec3(.15,.26,.34)*smoothstep(.39,.96,w);
    col+=vec3(.82,.87,.89)*(smoothstep(.76,.94,w)+smoothstep(.61,.77,w)*(1.-smoothstep(0.,6.,depth)));
    float ring=distance(p.xz,splash.xy)-splash.z*4.;
    col+=vec3(.8)*exp(-abs(ring)*1.4)*max(0.,1.-splash.z*.37);
    col*=.59+.41*smoothstep(3.,11.,abs(z-338.));
    gl_FragColor=vec4(mix(col,vec3(.61,.49,.39),1.-exp(-d*d*.0000025)),1.);
    #include <colorspace_fragment>
  }`,
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(220, 1536, 16, 260), water)
  sheet.rotation.x = -Math.PI / 2
  sheet.position.set(306, -16, 0)
  park.add(sheet)
  // Cottonwood canopies with daylight through the leaves, along both banks.
  const ctx = canvas(256, 256)
  ctx.fillStyle = '#443426'
  ctx.fillRect(121, 98, 13, 158)
  for (let i = 0; i < 51; i++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand()) * 87,
      x = 128 + Math.cos(a) * r,
      y = 103 + Math.sin(a) * r * 0.8
    ctx.strokeStyle = '#37291c'
    ctx.lineWidth = 2 + rand() * 3
    ctx.beginPath()
    ctx.moveTo(128, 210)
    ctx.lineTo(x, y)
    ctx.stroke()
  }
  for (let j = 0; j < 65; j++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand()) * 85,
      x = 128 + Math.cos(a) * r,
      y = 101 + Math.sin(a) * r * 0.83
    for (let i = 0; i < 390; i++) {
      const u = rand() * 6.28,
        d = Math.sqrt(rand()) * 35
      ctx.fillStyle = ['#242c1c', '#364222', '#525929', '#717b32', '#a3a551'][
        T.MathUtils.clamp(Math.floor(1.8 - Math.sin(u) * 1.2 + rand() * 1.8 - x * 0.005), 0, 4)
      ]
      ctx.fillRect(x + d * Math.cos(u), y + d * Math.sin(u), 3 + rand() * 6, 2 + rand() * 4)
    }
  }
  mat('cotton', '#ffffff', new T.PlaneGeometry(1, 1), true)
  const tree = materials.get('cotton') as T.MeshBasicMaterial
  tree.map = texture(ctx)
  tree.alphaTest = 0.44
  tree.side = T.DoubleSide
  for (const p of riverBank)
    for (const s of [-1, 1]) {
      const x = p.x + s * (rimWidth(p.z) - 13)
      if (Math.abs(p.z - 333) < 8 || bridges.some((b) => Math.abs(p.z - b) < 10)) continue
      const size = rand() > 0.24 ? 3 + rand() * 11 : 0
      const treeX = x + s * rand() * 3
      if (size)
        for (const a of [0, 1.58])
          put('cotton', treeX, size * 0.47 - 14, p.z + Math.sin(p.z) * 3, size, size, 1, a + 0.12)
      for (let j = 0; j < 3; j++) {
        const r = 0.64 + rand() * 2.7
        put('outcrop', x - s * (4 + rand() * 8), -16.1, p.z + j * 2, r, r * 0.8, r * 1.2, rand() * 5)
      }
    }
  for (const z of bridges) {
    const c = riverX(z)
    put('iron', c, -0.69, z, 132, 1.35, 16)
    for (const s of [-1, 1]) {
      put('zinc', c, 1.04, z + s * 7.94, 121, 0.23, 0.2)
      put('iron', c, 0.52, z + s * 7.94, 121, 0.12, 0.2)
      for (let i = -12; i <= 12; i++) {
        put('iron', c + i * 5, 0.55, z + s * 7.94, 0.24, 1.14, 0.25)
        put('amber', c + i * 5, 1.14, z + s * 7.94, 0.32, 0.1, 0.32)
      }
      for (const d of [-1, 1]) put('zinc', c + s * 24, -9.4, z + d * 5, 3.9, 18.5, 4)
    }
  }
  // Windblown plants and scree break up the road edges and the top of the gorge.
  const pathShade = canvas(96, 96),
    fade = pathShade.createRadialGradient(48, 48, 1, 48, 48, 48)
  fade.addColorStop(0, '#1e0b07a9')
  fade.addColorStop(1, '#19090000')
  pathShade.fillStyle = fade
  pathShade.fillRect(0, 0, 96, 96)
  const patch = (x: number, z: number, r: number) =>
    shade.drawImage(pathShade.canvas, x - r, z - r * 0.73, r * 2, r * 1.46)
  for (const line of sideRoads)
    for (const [k, p] of line.entries()) {
      if (k === line.length - 1) continue
      const q = line[k + 1],
        a = Math.atan2(q.x - p.x, q.z - p.z)
      for (const side of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const d = (10 + rand() ** 2 * 29) * side,
            x = p.x + Math.cos(a) * d + rand() * 3,
            z = p.z - Math.sin(a) * d + rand() * 3
          if (
            Math.abs(x - riverX(z)) < rimWidth(z) + 1 ||
            nearLane(x, z, 9) ||
            main.some((m) => (m.x - x) ** 2 + (m.z - z) ** 2 < 17 ** 2)
          )
            continue
          const r = 0.26 + rand() ** 2 * 1.1
          patch(x, z, r * 2.2)
          if (j === 0) put('outcrop', x, r * 0.14, z, r, r * 0.67, r * 1.31, rand() * 5)
          else if (j === 1 && rand() > 0.71 && Math.abs(d) > 17) {
            const h = 3 + rand() * 9
            patch(x + h * 0.32, z, h * 0.75)
            for (const f of [a, a + 1.57]) put('cotton', x, h * 0.46, z, h, h, 1, f)
          } else for (const f of [a, a + 1.57]) put('brush', x, r * 0.54, z, r * 2.05, r * 1.21, 1, f)
        }
    }
  for (const p of riverBank)
    for (const side of [-1, 1]) {
      const x = p.x + side * (rimWidth(p.z) + rand() * 7)
      if (nearLane(x, p.z, 12) || Math.abs(p.z - 333) < 8) continue
      const h = rand() * 6 + 1
      put('outcrop', x, -1.2, p.z, h, h * 0.56, h * 0.82, p.x)
      patch(x, p.z, h * 1.56)
      if (rand() > 0.43)
        for (const a of [0, 1.57]) put('cotton', x, h * 0.59, p.z, h * 1.4, h * 1.37, 1, a + 0.32)
    }
  // Additional cuts on the east rim. Line up the spurs with the rockfall origins.
  for (const site of passSites) {
    const { p, dx, dz, k } = site
    for (const j of [-1, 1]) {
      const q = rimRoad[k + 7 * j],
        r = rimRoad[k + 7 * j + 1],
        a = Math.atan2(r.x - q.x, r.z - q.z)
      const x = q.x - 10 * Math.cos(a),
        z = q.z + 10 * Math.sin(a)
      put('zinc', x, 1.48, z, 0.14, 3, 0.14)
      put('amber', x, 3, z, 1.6, 1.6, 0.14, a, 0.785)
      put('tar', x, 3.2, z, 0.16, 0.7, 0.2, a)
      put('tar', x, 2.62, z, 0.19, 0.17, 0.2, a)
    }
    for (let j = -3; j <= 3; j++) {
      const r = 4 + rand() * 5
      put(
        'outcrop',
        p.x + dx * 21 + dz * j * 4,
        3 + r * 0.8,
        p.z + dz * 21 - dx * j * 4,
        r * 0.79,
        r * 1.38,
        r,
        j,
      )
    }
  }
  // Worn rails on the tighter bends above the river.
  for (let k = 104; k < 254; k++) {
    const p = rimRoad[k],
      q = rimRoad[k + 1],
      a = Math.atan2(q.x - p.x, q.z - p.z)
    if (p.x - riverX(p.z) > 92) continue
    const x = (p.x + q.x) * 0.5 + Math.cos(a) * 9,
      z = (p.z + q.z) * 0.5 - Math.sin(a) * 9
    put('iron', x, 0.45, z, 0.24, 0.91, 0.19, a)
    put('zinc', x, 0.77, z, 0.19, 0.22, p.distanceTo(q) + 1.55, a)
  }
  wall = new T.Group()
  // Two corrugated moving curtains of dust, each with an independent
  // rolling upper edge. Fog is applied separately when the camera enters.
  for (const s of [-1, 1]) {
    const m = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `varying vec2 q;varying vec2 view;uniform float time;
   void main(){q=uv;vec3 p=position;
   p.z+=sin(p.x*.024+time*.6)*14.+sin(p.x*.073+p.y*.033)*9.;
   p.y+=sin(p.x*.019+time)*16.+sin(p.x*.044)*7.;
   view=vec2(p.y+82.,length((modelViewMatrix*vec4(p,1.)).xyz));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 q;varying vec2 view;uniform float time;
   ${noise}
   void main(){
    vec2 a=q*vec2(32.,3.7)-vec2(time*.042,time*.22);
    a+=.43*vec2(n(a+time*.16),n(a*1.3-time*.22));
    float billow=.4*n(a)+.24*n(a*2.3)+.17*n(a*5.6)+.11*n(a*14.)+.06*n(a*31.+q*49.)+.02*n(a*72.+q*76.);
    float alpha=(1.-smoothstep(.34,.78,q.y+.68*(.56-billow)))*.98;
    alpha*=smoothstep(0.,24.,view.x)*smoothstep(24.,108.,view.y)*(1.-smoothstep(660.,980.,view.y));
    vec3 tint=mix(vec3(.085,.028,.012),vec3(.96,.413,.144),smoothstep(.25,.81,billow+.24*q.y));
    gl_FragColor=vec4(tint,alpha);
    #include <colorspace_fragment>
   }`,
    })
    const w = new T.Mesh(new T.PlaneGeometry(1980, 240, mobile ? 90 : 180, 9), m)
    w.rotation.y = (s * Math.PI) / 2
    w.position.set(s * 62, 82, 0)
    wall.add(w)
  }
  park.add(wall)
}
