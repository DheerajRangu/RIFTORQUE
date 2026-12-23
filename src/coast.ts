import { skyWrap } from './sky-wrap'
import * as T from 'three'
import { basic, canvas, texture, glow } from './car'
import panorama from './horizon.webp?inline'

export const length = 3000
export const gaps = [
  [500, 760],
  [1350, 1610],
  [2250, 2510],
]
export const open = (s: number) => gaps.some(([a, b]) => s >= a && s < b)
export const track = (s: number) => 32 * (1 - Math.cos(s / 109)) + 19 * (1 - Math.cos(s / 69))
export const slope = (s: number) => (32 / 109) * Math.sin(s / 109) + (19 / 69) * Math.sin(s / 69)
export const yaw = (s: number) => -Math.atan(slope(s))
export const point = (s: number, x = 0, y = 0) => new T.Vector3(track(s) + x, y, -s)
export const gates = Array.from({ length: 18 }, (_, i) => {
  const leg = Math.floor(i / 6),
    j = i % 6,
    [a, b] = gaps[leg]
  const s = j < 3 ? a - [360, 225, 88][j] : a + [60, 130, 200][j - 3]
  return {
    s,
    x: [-3.7, 3.7, 0, 0, 5, -3][j] * (leg === 1 ? -1 : 1),
    y: j < 3 ? 1.8 : 1 + arc(s),
    taken: false,
  }
})
export function arc(s: number) {
  for (const [a, b] of gaps)
    if (s >= a && s <= b) {
      const f = (s - a) / (b - a)
      return 72 * f * (1 - f)
    }
  return 0
}
const vshader = `varying vec3 world;varying vec4 screen;varying vec2 st;
void main(){st=uv;world=(modelMatrix*vec4(position,1.)).xyz;
screen=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=screen;}`
export async function coast(scene: T.Scene, mirror: T.Texture, pos: T.Vector3) {
  const photo = await new T.TextureLoader().loadAsync(panorama)
  photo.colorSpace = T.SRGBColorSpace
  const env = photo.clone()
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  scene.environment = env
  scene.environmentIntensity = 1.67
  scene.fog = new T.FogExp2('#ee9870', 0.00285)
  const sun = new T.DirectionalLight('#ffba79', 4.4)
  sun.position.set(4, 2, -9)
  scene.add(sun, new T.HemisphereLight('#cfebff', '#695344', 1.23))
  const c = canvas(1024, 1024),
    img = c.createImageData(1024, 1024)
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = Math.random() * 255
    img.data[i + 1] = Math.random() * 255
    img.data[i + 2] = Math.random() * 255
    img.data[i + 3] = 255
  }
  c.putImageData(img, 0, 0)
  const noise = new T.CanvasTexture(c.canvas)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.anisotropy = 4
  const u = {
    sky: { value: photo },
    refl: { value: mirror },
    grain: { value: noise },
    car: { value: pos },
    clock: { value: 0 },
    surge: { value: 0 },
    heading: { value: 0 },
    flash: { value: 0 },
  }
  const atmosphere = `
 uniform sampler2D sky,grain,refl;
 uniform float clock,surge,heading,flash;
 uniform vec3 car;
 varying vec3 world;varying vec4 screen;varying vec2 st;
 ${skyWrap}
 vec3 horizon(vec3 d){
 float u=skyStrip(skyPhase(d,.5,.419));
 return texture2D(sky,vec2(u,.276+asin(clamp(d.y,-1.,1.))*.99)).rgb+vec3(.41,.63,.85)*flash;
 }
 float tex(vec2 p){return texture2D(grain,p).r-.5;}
 float line(float x,float w){float aa=max(.002,fwidth(x)*.6);return 1.-smoothstep(w-aa,w+aa,abs(x));}
 `
  function shader(geo: T.BufferGeometry, body: string) {
    const obj = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: u,
        side: T.DoubleSide,
        vertexShader: vshader,
        fragmentShader:
          atmosphere +
          `
  void main(){
   vec3 dir=normalize(world-cameraPosition);
   float dist=length(world-cameraPosition);
   ` +
          body +
          `
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`,
      }),
    )
    scene.add(obj)
    return obj
  }
  const dome = shader(new T.SphereGeometry(2200, 44, 24), `vec3 col=horizon(dir);`)
  dome.material.depthWrite = false
  dome.renderOrder = -5
  const water = shader(
    new T.PlaneGeometry(3600, 3600),
    `
 vec2 p=world.xz*vec2(.4,1.);
 float a=tex(p*.001+clock*.00022)+.58*tex(p*.006-clock*.0005)+.23*tex(p*.016);
 vec3 ray=reflect(dir,normalize(vec3(.07*tex(p*.002),1.,a*.26)));
 vec3 col=mix(vec3(.004,.048,.069),horizon(ray),.36+.23*a);
 col+=vec3(1.,.53,.22)*pow(max(0.,dot(ray,normalize(vec3(.26,.069,-1.)))),220.)*1.8;
 col=mix(col,horizon(dir),smoothstep(165.,860.,dist));`,
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = -32
  const verts: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (let s = -80; s <= length + 260; s += 2) {
    const i = verts.length / 3
    for (const x of [-10, 10]) {
      verts.push(track(s) + x, 0, -s)
      uv.push(x, s)
    }
    if (!open(s)) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  }
  idx.splice(-6)
  const bed = new T.BufferGeometry()
  bed.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  bed.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  bed.setIndex(idx)
  const asphalt = shader(
    bed,
    `
 vec2 p=st;float x=abs(p.x);float s=p.y;
 float grit=tex(p*.072)+.5*tex(p*.174)+.25*tex(p*.327);
 float pool=tex(p*.0011)+.51*tex(p*.005)+.27*tex(p*.013);
 float tracks=smoothstep(.23,.86,abs(mod(x+1.92,3.84)-1.92));
 float wear=tex(p*vec2(.043,.00057));
 float wet=clamp(.31+pool*.22+tracks*.08+wear*.077,.12,.58);
 vec2 uv=screen.xy/screen.w*.5+.5;uv.y=1.-uv.y;
 uv+=vec2(.006*grit,.037*grit+.018*pool+.012*wear);
 vec3 mirror=texture2D(refl,uv).rgb*.5+texture2D(refl,uv+vec2(.001,.021)).rgb*.25+texture2D(refl,uv-vec2(.001,.021)).rgb*.25;
 vec3 col=vec3(.033,.041,.052)*(.81+grit*.67+wear*.32)+mirror*wet*(.83+grit*.36);
 float lane=line(x-1.92,.066)*step(4.8,mod(s,8.))+line(x-5.76,.068)*step(4.8,mod(s,8.))+line(x-8.66,.085);
 float edge=line(x-8.95,.061)+line(x-9.44,.28)*step(.55,fract((s+x)*.98))*.45;
 col+=((vec3(.69,.65,.57)*lane+vec3(1.,.55,.069)*edge)*clamp(.68+grit+pool*.31,.04,1.));
 col*=1.-.6*line(mod(s+18.,36.)-18.,.063);
 col*=1.-.47*smoothstep(8.55,10.,x);
 col+=vec3(.96,.48,.09)*line(x-9.17,.031);
 float start=line(s-3000.,1.8)*step(1.,mod(floor(x*1.6)+floor(s*1.6),2.));
 col+=start*.67;
 vec2 off=world.xz-car.xz;
 vec2 q=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*off;
 float shadow=exp(-.61*q.x*q.x-.139*q.y*q.y);
 col*=1.-.96*shadow*exp(-.55*car.y);
 float dx=(abs(q.x)-.77)*3.,dz=(q.y-2.78)*.71;
 col+=vec3(.85,.01,.009)*exp(-dx*dx-dz*dz-car.y)*(.57+grit*.43);
 col+=vec3(.02,.87,.99)*exp(-q.x*q.x-dz*dz-car.y)*(.08+surge);
 col=mix(col,vec3(.76,.39,.22),smoothstep(110.,460.,dist)*.72);
 `,
  )
  // Instanced beams, stays and lights have independent visibility per stretch.
  const steel = new T.MeshStandardMaterial({ color: '#3f515a', metalness: 0.65, roughness: 0.38 })
  const concrete = new T.MeshStandardMaterial({ color: '#777670', roughness: 0.84 })
  const black = basic('#131c23'),
    amber = basic('#ffae32'),
    white = basic('#fff6ce'),
    cool = basic('#5fffee'),
    red = basic('#ff3521')
  const beamGeo = new T.BoxGeometry(),
    obj = new T.Object3D()
  const chunks: { s: number; g: T.Group }[] = []
  for (let from = -100; from < length + 200; from += 200) {
    const group = new T.Group(),
      mats = new Map<T.Material, T.Matrix4[]>()
    chunks.push({ s: from + 100, g: group })
    scene.add(group)
    function beam(m: T.Material, a: T.Vector3, b: T.Vector3, w: number, h = w) {
      const dir = b.clone().sub(a)
      obj.position.lerpVectors(a, b, 0.5)
      obj.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir.clone().normalize())
      obj.scale.set(w, h, dir.length() + 0.009)
      obj.updateMatrix()
      if (!mats.has(m)) mats.set(m, [])
      mats.get(m)!.push(obj.matrix.clone())
    }
    for (let s = from; s < from + 200; s += 5) {
      if (open(s)) continue
      const nearJump = gaps.some(([a]) => s >= a - 60 && s < a)
      const p = (x: number, y: number, ds = 0) => point(s + ds, x, y)
      beam(concrete, p(0, -0.72), p(0, -0.72, 5), 20, 1.4)
      for (const k of [-1, 1]) {
        const rail = (m: T.Material, x: number, y: number, w: number, h: number) =>
          beam(m, p(k * x, y), p(k * x, y, 5), w, h)
        rail(concrete, 9.95, 0.17, 0.44, 0.39)
        rail(steel, 9.95, 0.81, 0.24, 0.187)
        rail(black, 9.95, 0.51, 0.22, 0.115)
        rail(nearJump ? cool : amber, 9.81, 0.825, 0.039, 0.045)
        beam(steel, p(k * 9.95, 0.15), p(k * 9.95, 0.93), 0.18)
        beam(nearJump ? cool : white, p(k * 9.79, 0.702), p(k * 9.79, 0.91), 0.12)
        if (s % 35 === 0) {
          beam(steel, p(k * 10, 0), p(k * 10, 6.48), 0.132)
          beam(steel, p(k * 10, 6.43), p(k * 8.1, 7.23), 0.137)
          beam(white, p(k * 8.1, 7.23), p(k * 7.01, 7.23), 0.18)
          beam(amber, p(k * 10, 2.6), p(k * 10, 4.14), 0.16)
        }
        if (s % 50 === 0) beam(concrete, p(k * 6, -34), p(k * 6, -0.6), 2.39)
      }
    }
    for (const s of [76, 318, 865, 1130, 1750, 2080, 2640, 2900]) {
      if (s < from || s >= from + 200) continue
      const p = (x: number, y: number) => point(s, x, y)
      for (const k of [-1, 1]) {
        beam(concrete, p(k * 12, -38), p(k * 12, 7), 3.4, 3.1)
        beam(steel, p(k * 12, 6), p(k * 3, 44), 2.25, 2.4)
        beam(
          white,
          p(k * 11.63, 8).add(new T.Vector3(0, 0, 1.28)),
          p(k * 3.5, 42).add(new T.Vector3(0, 0, 1.28)),
          0.101,
        )
        beam(red, p(k * 3, 44), p(k * 3, 44.77), 0.38)
        for (let j = 0; j < 12; j++)
          for (const sign of [-1, 1]) {
            const end = s + sign * (13 + j * 7)
            if (open(end)) continue
            beam(steel, p(k * (6.8 - j * 0.306), 28 + j * 1.34), point(end, k * 10, 0.86), 0.131)
          }
      }
      beam(steel, p(-5, 37), p(5, 37), 1.59)
      beam(
        amber,
        p(-4.8, 37).add(new T.Vector3(0, 0, 1.01)),
        p(4.8, 37).add(new T.Vector3(0, 0, 1.01)),
        0.112,
      )
    }
    for (const [m, matrices] of mats) {
      const mesh = new T.InstancedMesh(beamGeo, m, matrices.length)
      if (m === concrete) mesh.layers.set(1)
      matrices.forEach((v, i) => mesh.setMatrixAt(i, v))
      group.add(mesh)
    }
  }
  const rings = gates.map(({ s, x, y }) => {
    const g = new T.Group(),
      radius = open(s) ? 4.5 : 2.08
    g.position.copy(point(s, x, y))
    g.rotation.y = yaw(s)
    const m = open(s) ? cool : basic('#dfff55')
    for (const [r, w, mat] of [
      [radius + 0.09, 0.148, steel],
      [radius, 0.102, m],
      [radius - 0.21, 0.022, white],
    ] as const) {
      const ring = new T.Mesh(new T.TorusGeometry(r, w, 8, 72), mat)
      if (mat === steel) ring.position.z = -0.109
      g.add(ring)
    }
    for (let j = 0; j < 8; j++) {
      const gl = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          color: m.color,
          blending: T.AdditiveBlending,
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        }),
      )
      gl.position.set(Math.sin(j * 0.7854) * radius, Math.cos(j * 0.7854) * radius, 0.18)
      gl.scale.setScalar(2.9)
      g.add(gl)
    }
    scene.add(g)
    return g
  })
  return {
    asphalt,
    draw(s: number, t: number, surge: boolean) {
      dome.position.z = water.position.z = -s
      dome.position.y = pos.y
      u.clock.value = t
      u.heading.value = yaw(s)
      u.surge.value = +surge
      u.flash.value =
        Math.pow(Math.max(0, Math.sin(t * 0.75 - 1.55)), 156) * (0.41 + 0.35 * Math.sin(t * 49))
      sun.intensity = 4.4 + u.flash.value * 7
      chunks.forEach(({ s: d, g }) => (g.visible = d - s < 660 && d - s > -140))
      rings.forEach(
        (r, i) => (r.visible = !gates[i].taken && gates[i].s > s - 2 && gates[i].s < s + 310),
      )
    },
  }
}
