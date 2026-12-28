import { hoist } from './quay'
import { spans, delay } from './paradise-rules'
import { homes as apartments, retail, palms, towersMap } from './surfaces'
import { mobile } from './mobile'
import { oceanTime, splash, splashFX, brokenRail, railId } from './overboard'
import { crag, coastalMaterial, scrub, lighthouse } from './headland'
import { waterMirror, reflectedWater, ferry } from './tide'
import { foliage } from './greenery'
import { masonry, facade } from './finishes'
import { climate, skyShader } from './climate'
import { destruction, falling, ruins } from './demolition'
import * as T from 'three'
import { basic, canvas, glow, texture } from './car'
import { at, highway, span, count, unit, beacon, islandHeight, nearest, shore } from './geography'
import bayUrl from './bay.webp?inline'
// Port parcels must exist before the first harbour render, including after fast travel.
export const portBuildings = [
  { id: 'port:office', x: 758, z: -95, w: 30, d: 35, h: 58, floors: 12, tint: '#7894a1' },
  { id: 'port:terminal', x: 780, z: -220, w: 26, d: 34, h: 38, floors: 8, tint: '#a77b62' },
  { id: 'port:control', x: 758, z: -355, w: 28, d: 32, h: 46, floors: 10, tint: '#867e70' },
  { id: 'port:customs', x: 790, z: -490, w: 24, d: 31, h: 32, floors: 7, tint: '#70827c' },
].map((building) => ({
  ...building,
  site: {
    id: building.id,
    x: building.x,
    z: building.z,
    h: -13.19 + building.h,
    kind: 'tower' as const,
    radius: building.w / 2,
    depth: building.d / 2,
    width: building.w,
    bodyDepth: building.d,
    mainHeight: building.h,
  },
}))

// The rendering batches and Rapier use the same transforms for each load-bearing beam.
export const gantries = [-30, -157, -282].map((z, i) => ({
  z,
  key: 10000 + i,
  beams: [] as T.Matrix4[],
  ...hoist(),
}))
export const panorama = new T.TextureLoader().load(bayUrl)
panorama.colorSpace = T.SRGBColorSpace
export function bay(scene: T.Scene, noise: T.Texture, clock: { value: number }, day: { value: number }) {
  const palmMap = palms.clone()
  const tree = new T.MeshBasicMaterial({
    map: palmMap,
    side: T.DoubleSide,
    alphaTest: 0.53,
    color: '#7a9296',
  })
  foliage(tree)
  const shopMap = retail.clone()
  shopMap.repeat.set(0.33, 0.238)
  shopMap.offset.set(0.01, 0.754)
  const units = apartments.clone()
  units.repeat.set(0.49, 0.424)
  const homes = new T.MeshBasicMaterial({ map: units })
  const house = new T.MeshBasicMaterial({ map: shopMap, color: '#cca986' })
  const reflection = waterMirror()
  const spray = splashFX(scene)
  const cruise = ferry(scene)
  const uniforms = {
    ...reflection.uniforms,
    ...climate,
    sky: { value: panorama },
    noise: { value: noise },
    clock,
    splash,
    day,
  }
  // Concentrate wave vertices around the playable waterfront and keep a sparse horizon.
  const ocean = new T.PlaneGeometry(2, 2, mobile ? 98 : 210, mobile ? 106 : 232)
  const pos = ocean.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setXY(i, 920 * x + 3880 * x ** 7, 1280 * y + 3520 * y ** 7)
  }
  const sea = new T.Mesh(
    ocean,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 p;uniform vec4 conditions;uniform float clock;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;
        float swells=.45*sin(dot(p.xz,vec2(.092,.047))-clock*1.16)+.19*sin(dot(p.xz,vec2(.144,-.105))-clock*1.52);
        p.y+=swells*(.72+conditions.z)*(1.-smoothstep(360.,1420.,distance(cameraPosition,p)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D sky,noise; uniform float clock,day;uniform vec4 splash;varying vec3 p;
  ${skyShader}
  ${reflectedWater}
  float n(vec2 v){return texture2D(noise,v).r-.5;}
  void main(){
    vec3 ray=normalize(p-cameraPosition);
    float d=length(cameraPosition-p);
    vec2 v=p.xz*vec2(.45,1.);
    float f=n(v*.00082+clock*.00011)+.55*n(v*.0031-clock*.00025)+.31*n(v*.013+clock*.00043);
    float g=n(v.yx*.0014+clock*.00021)+n(v*.008)*.35;
    float storm=conditions.z;
    float a=dot(p.xz,vec2(.092,.047))-clock*1.16;
    float b=dot(p.xz,vec2(.144,-.105))-clock*1.52;
    vec2 slope=vec2(.0414,.02115)*cos(a)+vec2(.02736,-.01995)*cos(b);
    slope+=.024*vec2(sin(p.z*1.63+clock*2.3+g),cos(p.x*2.1+clock*2.27+f));
    vec2 waves=slope*(.72+storm)+vec2(.125*g,.176*f)*(1.+storm*.85);
    vec3 ref=reflect(ray,normalize(vec3(-waves.x,1.,-waves.y)));
    vec3 light=baySky(sky,ref);
    float sun=pow(max(0.,dot(ref,solarAxis)),170.);
    vec3 c=mix(vec3(.004,.035,.059)*(1.+f),light,.12+.39*pow(1.+ray.y,3.));
    vec3 glint=mix(vec3(1.,.51,.19),vec3(1.,.93,.81),day);
    c+=glint*sun*(.65+f*.6)*(conditions.y+.72*day)*(1.-conditions.z)*(1.-conditions.w);
    c=harbour(c,p,waves,d,ray.y);
    if(splash.z<5.){
      float r=length(p.xz-splash.xy)+f*1.22;
      float radius=1.6+sqrt(splash.z)*6.7;
      float wake=exp(-abs(r-radius)*1.32)+.66*exp(-abs(r-radius*.62)*2.);
      wake+=smoothstep(-.18,.48,f+g*.4+n(p.xz*.075)*.55)*(1.-smoothstep(1.,radius,r))*.87;
      c=mix(c,vec3(.39,.52,.56),clamp(wake*(.69+.42*g)*splash.w*(1.-splash.z*.2),0.,.9));
    }
    float radius=length((p.xz-vec2(1217.,-38.))/vec2(246.,249.));
    float beach=698.+10.*sin(p.z*.021)+6.*sin(p.z*.057);
    float shore=min(abs(radius-.95)*175.,abs(p.x-beach));
    float surf=sin(shore*.95+clock*1.49+f*5.+cos(p.z*.27));
    float breaker=smoothstep(.78,1.53,surf+g*.92+.57)*smoothstep(-.22,.22,f+g*.88);
    c+=vec3(.54,.73,.79)*breaker*(1.-smoothstep(1.,18.+storm*16.,shore));
    c+=vec3(.65,.76,.81)*smoothstep(1.33,1.75,sin(a)*.87+sin(b)*.38+f+g)*(.23+storm);
    c+=vec3(.38,.63,.64)*smoothstep(.67,1.6,surf+f*2.)*(1.-smoothstep(0.,24.,shore));
    c+=vec3(.14,.32,.38)*smoothstep(.51,.88,f);
    float city=exp(-.007*abs(p.x-666.));
    c+=vec3(.85,.44,.14)*pow(.5+.5*sin(p.z*.214+f*2.5),8.)*city*max(0.,f+.18);
    c+=vec3(.035,.17,.16)*exp(-.033*shore);
    c*=.35+.65*(conditions.x+conditions.y);c+=vec3(.016,.12,.18)*day*(1.-conditions.z);
 c=mix(c,airColor,conditions.w*smoothstep(30.,415.,d));
    vec3 farSea=baySky(sky,ray);

    c=mix(c,farSea,smoothstep(800.,1810.,d));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`,
    }),
  )
  sea.rotation.x = -Math.PI / 2
  sea.position.set(1000, -16, 0)
  scene.add(sea)
  const stone = masonry('#848688')
  const oxide = new T.MeshStandardMaterial({ color: '#bd522a', roughness: 0.5, metalness: 0.32 })
  const steel = new T.MeshStandardMaterial({ color: '#445262', metalness: 0.38, roughness: 0.42 })
  const slate = new T.MeshStandardMaterial({ color: '#252832', roughness: 0.78 })
  const under = stone.clone()
  const wire = new T.MeshStandardMaterial({ color: '#929caf', metalness: 0.28 })
  const lit = basic('#fff2c8'),
    warm = basic('#ffa851'),
    warning = basic('#ff3821')
  const flare = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  const rock = coastalMaterial(noise)
  const granite = [crag(0), crag(2.41), crag(4.2)]
  const canopy = scrub()
  const bush = new T.MeshStandardMaterial({ color: '#16472d', roughness: 0.92 })
  const bark = new T.MeshStandardMaterial({ color: '#473728' })
  const leaves = new T.MeshStandardMaterial({ color: '#254738', side: T.DoubleSide })
  const cube = new T.BoxGeometry(),
    quad = new T.PlaneGeometry()
  const crown = crag(5.18)
  const frond = new T.BufferGeometry(),
    v: number[] = [],
    ix: number[] = []
  for (let i = 0; i <= 17; i++) {
    const t = i / 17,
      w = Math.sin(t * Math.PI) * (0.41 + (i % 2) * 0.21),
      h = Math.sin(t * Math.PI) * 1.02 - t * 0.82
    v.push(-w, h - w * 0.48, 4 * t, 0, h, 4 * t, w, h - w * 0.48, 4 * t)
    if (i)
      for (const k of [0, 1]) {
        const a = i * 3 + k
        ix.push(a - 3, a - 2, a, a, a - 2, a + 1)
      }
  }
  frond.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  frond.setIndex(ix)
  frond.computeVertexNormals()
  let seed = 91442
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let railKey = 0
  const sections = new Map<number, { mesh: T.InstancedMesh; i: number; base: T.Matrix4 }[]>()
  const obj = new T.Object3D()
  const groups = new Map<string, Map<T.Material, { mat: T.Matrix4; color: T.Color; key: number; site?: string }[]>>()
  const buildingSections = new Map<string, { mesh: T.InstancedMesh; i: number; base: T.Matrix4 }[]>()
  let buildingKey = ''
  const temp = new T.Vector3()
  function add(
    m: T.Material,
    p: T.Vector3,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
    color = '#ffffff',
    rotation?: T.Quaternion,
  ) {
    const id = Math.floor(p.x / 370) + ',' + Math.floor(p.z / 370)
    if (!groups.has(id)) groups.set(id, new Map())
    const group = groups.get(id)!
    if (!group.has(m)) group.set(m, [])
    obj.position.copy(p)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    if (rotation) obj.quaternion.copy(rotation)
    obj.updateMatrix()
    const mat = obj.matrix.clone()
    group.get(m)!.push({ mat, color: new T.Color(color), key: railKey, site: buildingKey || undefined })
    if (railKey >= 10000 && (m === oxide || m === steel) && w >= 0.6)
      gantries[railKey - 10000].beams.push(mat)
  }
  const axis = new T.Vector3(0, 0, 1)
  function beam(m: T.Material, a: T.Vector3, b: T.Vector3, w: number, h = w) {
    const delta = b.clone().sub(a),
      len = delta.length()
    const q = new T.Quaternion().setFromUnitVectors(axis, delta.normalize())
    add(m, temp.lerpVectors(a, b, 0.5), w, h, len + 0.012, 0, 0, 0, '#ffffff', q)
  }
  function lamp(p: T.Vector3, size: number, angle: number, color = '#ffaf52') {
    add(flare, p, size, size, 1, angle, 0, 0, color)
    add(flare, p, size, size, 1, angle + Math.PI / 2, 0, 0, color)
  }
  const P = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  function palm(x: number, y: number, z: number, h: number) {
    const a = random() * Math.PI
    for (const turn of [a, a + Math.PI / 2]) add(tree, P(x, y + h * 0.54, z), h * 0.83, h * 1.23, 1, turn)
    if (random() < 0.81) return
    const head = P(x + random() * 1.5, y + h, z + random())
    beam(bark, P(x, y, z), head, 0.25)
    for (let i = 0; i < 11; i++) {
      const f = 0.58 + random() * 0.6
      add(leaves, head, f, f, f, i * 2.4, random() * 1.07 - 0.64, random() * 0.49, '#b6e2d4')
    }
  }
  const deckPos: number[] = [],
    tex: number[] = [],
    index: number[] = []
  for (let i = 0; i <= count; i++) {
    const s = unit * i
    for (const side of [-1, 1]) {
      deckPos.push(...at(s, side * 10.6).toArray())
      tex.push(side * 10.6, s)
      if (i === count) continue
      const rail = (m: T.Material, x: number, y: number, w: number, h: number) =>
        beam(m, at(s, x * side, y), at(s + unit, x * side, y), w, h)
      railKey = railId(i, side)
      rail(stone, 10.24, 0.33, 0.68, 0.68)
      rail(slate, 9.888, 0.12, 0.034, 0.18)
      rail(wire, 9.89, 0.66, 0.032, 0.046)
      if (i % 4 === 0)
        for (let k = 0; k < 3; k++)
          add(
            k % 2 ? slate : warm,
            at(s + k * 0.23, 9.866 * side, 0.398),
            0.038,
            0.43,
            0.205,
            highway[i].angle,
            -0.39 * side,
          )
      rail(steel, 10.24, 0.891, 0.14, 0.14)
      railKey = -10000 - i
      rail(slate, 10.24, -0.54, 0.89, 1.1)
      rail(steel, 10.24, -1.31, 0.87, 0.5)
      railKey = railId(i, side)
      beam(steel, at(s, 10.24 * side, 0.58), at(s, 10.24 * side, 0.955), 0.13)
      if (i % 2 === 0) {
        add(warm, at(s, 9.887 * side, 0.46), 0.06, 0.1, 0.39, highway[i].angle)
        lamp(at(s, 9.79 * side, 0.46), 1.75, highway[i].angle)
      }
      if (i % 7 === 0) {
        beam(steel, at(s, 10.52 * side, 0), at(s, 10.52 * side, 7.34), 0.124)
        beam(steel, at(s, 10.52 * side, 7.32), at(s, 8.74 * side, 7.66), 0.116)
        beam(steel, at(s, 10.52 * side, 6.78), at(s, 9.52 * side, 7.51), 0.068)
        add(lit, at(s, 8.62 * side, 7.58), 0.93, 0.175, 0.44, highway[i].angle)
        lamp(at(s, 8.62 * side, 7.49), 6.6, highway[i].angle)
      }
      railKey = -10000 - i
      if (i % 11 === 0) {
        beam(stone, at(s, side * 5.7, -17), at(s, side * 5.7, -1), 2.6, 3.46)
        beam(stone, at(s, side * 5.7, -5), at(s, side * 9.2, -1), 1.74, 2.1)
      }
    }
    railKey = -10000 - i
    if (i < count) {
      const a = i * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      beam(under, at(s, 0, -0.87), at(s + unit, 0, -0.87), 21.1, 1.61)
      beam(under, at(s, 0, -1.98), at(s + unit, 0, -1.98), 16.1, 0.8)
    }
  }
  railKey = 0
  for (const s of [381, 581, span - 566, span - 356]) {
    for (const side of [-1, 1]) {
      const base = side * 11.78
      beam(stone, at(s, base, -17), at(s, base, 4), 3.4, 3.7)
      beam(stone, at(s, base, 3), at(s, side * 1.47, 56), 2.45, 2.78)
      beam(steel, at(s, base + side * 1.26, 3), at(s, side * 2.73, 56), 0.36, 0.86)
      for (const sign of [-1, 1]) {
        beam(warm, at(s + 1.52 * sign, base, 4), at(s + 1.52 * sign, side * 1.47, 56), 0.086)
        for (let j = 0; j < 13; j++) {
          railKey = -20000 - Math.floor((s + sign * (20 + j * 5.85)) / unit)
          beam(
            wire,
            at(s + sign * (20 + j * 5.85), side * 10.83, 0.4),
            at(s + sign * 1.19, side * (7.11 - j * 0.407), 27.4 + j * 2.14),
            0.098,
          )
          railKey = 0
        }
      }
      add(warning, at(s, side * 1.47, 56.67), 0.34, 0.68, 0.34)
      lamp(at(s, side * 1.47, 56.88), 4, 0, '#ff2727')
      lamp(at(s + 1.73, side * 11.6, 4), 13, 0)
      lamp(at(s - 1.73, side * 11.6, 4), 13, 0)
    }
    beam(stone, at(s, -4.2, 47), at(s, 4.2, 47), 2.47, 2.66)
  }
  const indexed = new T.BufferGeometry()
  indexed.setAttribute('position', new T.Float32BufferAttribute(deckPos, 3))
  indexed.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  indexed.setIndex(index)
  // Independent triangle vertices let adjacent slabs rotate apart without stretching asphalt.
  const geo = indexed.toNonIndexed()
  const positions = geo.getAttribute('position') as T.BufferAttribute
  const intact = positions.clone()
  const lastDrop = spans.map(() => -3)
  const slabAxis = new T.Vector3(),
    pivot = new T.Vector3()
  function moveDeck() {
    for (let k = 0; k < spans.length; k++) {
      const b = spans[k],
        age = b.age < 0 ? -3 : Math.min(3, b.age - delay)
      if (lastDrop[k] === age) continue
      lastDrop[k] = age
      for (let i = b.first; i < b.end; i++) {
        const section = Math.floor((i - b.first) / 4)
        const a = Math.max(0, age - [0.12, 0, 0.26][section])
        // Pre-failure movement stays within tyre travel until the gap opens.
        const strain = b.age < 0 ? 0 : Math.min(1, b.age / delay) ** 3
        const sag = strain * (section === 1 ? 0.13 : 0.045)
        const mid = b.first + section * 4 + 2,
          path = highway[mid]
        pivot.set(path.x, 0, path.z)
        slabAxis.set(path.dx, 0, path.dz)
        hinge.makeRotationAxis(slabAxis, (a + 0.011 * strain) * [0.41, -0.62, -0.36][section])
        hinge
          .setPosition(path.x, -sag - 4.905 * a * a, path.z)
          .multiply(shift.makeTranslation(-path.x, 0, -path.z))
        for (let n = i * 6; n < i * 6 + 6; n++) {
          temp.fromBufferAttribute(intact, n).applyMatrix4(hinge)
          positions.setXYZ(n, temp.x, temp.y, temp.z)
        }
        for (const { mesh, i: slot, base } of sections.get(-10000 - i) ?? []) {
          mesh.setMatrixAt(slot, fallen.multiplyMatrices(hinge, base))
          mesh.instanceMatrix.needsUpdate = true
        }
        for (const { mesh, i: slot, base } of sections.get(-20000 - i) ?? []) {
          mesh.setMatrixAt(slot, age < 0 ? base : zero)
          mesh.instanceMatrix.needsUpdate = true
        }
      }
      positions.needsUpdate = true
    }
  }
  // Coastal land falls away from the boulevard. The island road cuts into the rock.
  function ground(isle: boolean) {
    const nx = isle ? 155 : 26,
      nz = isle ? 155 : 600,
      verts: number[] = [],
      faces: number[] = [],
      colors: number[] = []
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = isle ? beacon.x - 310 + i * 4 : 646 + i * 4,
          z = isle ? beacon.z - 310 + j * 4 : -2100 + j * 7
        const beach = 698 + 10 * Math.sin(z * 0.021) + 6 * Math.sin(z * 0.057)
        const y = isle
          ? Math.min(islandHeight(x, z), Math.max(-2, nearest(x, z).dist - 17))
          : z > 200 && z < 560 && x > 660
            ? -18
            : -0.42 - (15.6 * Math.max(0, x - 656)) / (beach - 656) + 0.37 * Math.sin(z * 0.23)
        verts.push(x, y, z)
        const color = new T.Color(
          y < -12 ? '#b79c76' : y < -7 ? '#514e49' : y > 12 ? '#434842' : '#254337',
        )
        colors.push(...color.multiplyScalar(0.75 + random() * 0.36).toArray())
        const k = j * (nx + 1) + i
        if (i * j) faces.push(k, k - 1, k - nx - 1, k - 1, k - nx - 2, k - nx - 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, coastalMaterial(noise, true))
    scene.add(mesh)
  }
  ground(true)
  ground(false)
  for (let i = 0; i < 3890; i++) {
    const x = beacon.x + random() * 482 - 241,
      z = beacon.z + random() * 484 - 242,
      y = islandHeight(x, z)
    if (y < -19 || nearest(x, z).dist < 18 || Math.hypot(x - beacon.x, z - beacon.z) < 15) continue
    const r = 1 + random() * 6
    const slope = Math.hypot(islandHeight(x + 2, z) - y, islandHeight(x, z + 2) - y)
    if (y < -9 || slope > 1.57 || random() < 0.16) {
      const h = r * (y < -10 ? 0.88 : 0.66)
      add(
        rock,
        P(x, y - h * 0.22, z),
        r * 1.27,
        h,
        r * 0.95,
        0.6 + random() * 0.53,
        random() * 0.22,
        random() * 0.26,
      )
      if (y < -8) add(rock, P(x + 2, y - 0.13, z + 1.3), r * 0.6, h * 0.5, r * 0.42, random() * 1.73)
    }
    if (y > -12 && slope < 2.1) {
      const size = 2.3 + r * 0.91,
        a = random() * 3.14
      for (const angle of [a, a + Math.PI / 2])
        add(
          canopy,
          P(x, y + size * 0.27, z),
          size * 1.8,
          size * 1.44,
          1,
          angle,
          0,
          0,
          random() < 0.5 ? '#b7c7a0' : '#80947e',
        )
    }
    if (y > -13 && i % 11 === 0) palm(x, y, z, 5 + random() * 8)
  }
  for (let z = -1940; z < 1950; z += 9 + random() * 9) {
    if ((z > 210 && z < 552) || Math.abs(Math.abs(z) - 640) < 32 || (z > -242 && z < 81)) continue
    palm(654 + random() * 5, -1.2, z, 8 + random() * 9)
    const beach = 698 + 10 * Math.sin(z * 0.021) + 6 * Math.sin(z * 0.057)
    if (random() < 0.53) add(rock, P(beach - 4, -15, z), 5, 2.4, 3, random() * 6)
    const h = 7 + random() * 6
    palm(667, -5, z + 3, h)
    for (let k = 0; k < 4; k++) {
      const r = 1.2 + random() * 3
      add(bush, P(654 + random() * 7, -1, z + random() * 9), r * 1.32, r * 0.78, r, random() * 6)
    }
    if (Math.sin(z * 0.025) > 0.1) {
      const height = 5.85 + random() * 7
      add(homes, P(665, height * 0.5 - 6, z), 9, height, 10)
      add(house, P(669.48, -3.6, z), 0.28, 3.2, 9.94)
      add(steel, P(669.8, -1.87, z), 1.1, 0.23, 10.1)
      add(stone, P(664, height - 5.31, z), 2.5, 1.13, 2.36)
      add(steel, P(664, height - 4.69, z), 2.72, 0.18, 2.53)
      add(slate, P(665, height - 6, z), 10, 0.42, 11)
      add(lit, P(669, height - 7, z + 3), 0.41, 0.23, 0.62)
      lamp(P(670, height - 7, z + 3), 4, 0.2)
    }
    if (z % 20 < 10) lamp(P(657, 1.7, z), 5, 0)
  }
  for (let i = 0; i < 130; i++) {
    const a = random() * 6.28,
      r = 122 + random() * 84
    const x = beacon.x + Math.sin(a) * r,
      z = beacon.z + Math.cos(a) * r
    if (nearest(x, z).dist < 20) continue
    const y = islandHeight(x, z)
    if (i % 3 === 0) {
      add(house, P(x, y + 1, z), 9, 6.2, 12, a)
      add(slate, P(x, y + 4.4, z), 10, 0.72, 13, a)
      lamp(P(x, y + 4.9, z), 7, a)
    } else palm(x, y - 1, z, 7 + random() * 8)
  }
  // Seawall follows the rigid barrier at x=652. Keep bridge openings clear.
  for (let z = -1920; z <= 1920; z += 12) {
    if (Math.abs(Math.abs(z) - 640) < 18) continue
    add(stone, P(652, 0.38, z), 0.86, 0.97, 11.95)
    add(steel, P(652, 0.978, z), 0.16, 0.12, 12)
    for (const q of [-4, 0, 4]) add(steel, P(652, 0.9, z + q), 0.11, 0.34, 0.13)
    add(warm, P(651.554, 0.59, z), 0.047, 0.085, 0.41)
    if (Math.abs(z) < 240) {
      for (let i = 0; i < 6; i++) {
        const q = z - 5 + i * 2
        add(slate, P(651.54, 0.41, q), 0.088, 0.55, 1.86)
        add(warm, P(651.49, 0.42, q), 0.06, 0.58, 0.18, 0, -0.54)
      }
      if (z % 24 === 0) {
        add(steel, P(652, 1.31, z), 0.28, 0.89, 0.28)
        add(warm, P(652, 1.69, z), 0.29, 0.17, 0.29)
        lamp(P(651.94, 1.76, z), 1.58, 0)
      }
    }
    if (Math.abs(z) < 300 && z % 36 === 0) {
      beam(steel, P(651.9, 0.5, z), P(651.9, 8.9, z), 0.132)
      beam(steel, P(651.9, 8.9, z), P(648.6, 9.6, z), 0.124)
      add(slate, P(648.58, 9.54, z), 1.53, 0.18, 0.53)
      add(lit, P(648.58, 9.435, z), 1.19, 0.067, 0.45)
      lamp(P(648.58, 9.38, z), 11, 0, '#ffbb63')
    }
  }
  // Riveted loading gantries on the east quay. The lattice and hoist
  // cables share the same spatial batches as the waterfront.

  for (const crane of gantries) {
    const z = crane.z
    crane.beams.length = 0
    const b = 694
    // All three cranes now share the upper apron at y=0.
    for (const side of [-1, 1]) {
      add(steel, P(b + side * 13, 0.06, z), 0.43, 0.12, 37.5)
      for (let j = -2; j <= 2; j++) add(warm, P(b + side * 13, 0.14, z + j * 8), 0.33, 0.08, 1.32)
    }
    railKey = crane.key
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        beam(oxide, P(b + side * 13, 0, z + end * 11), P(b + side * 8, 20, z + end * 6), 1.62)
        beam(oxide, P(b + side * 8, 20, z + end * 6), P(b - 4, 37, z + end * 2), 0.8)
        beam(wire, P(b - 4, 37, z + end * 2), P(b + 51, 25, z + end * 2), 0.245)
        beam(wire, P(b - 4, 37, z + end * 2), P(b - 27, 21, z + end * 2), 0.245)
      }
      const q = z + side * 2
      beam(oxide, P(b - 28, 21, q), P(b + 54, 24.5, q), 0.85)
      beam(oxide, P(b - 28, 18, q), P(b + 54, 21.5, q), 0.68)
      for (let j = 0; j < 24; j++) {
        const t = j * 3.4
        beam(
          oxide,
          P(b - 28 + t, 18 + 0.043 * t + (j % 2) * 3, q),
          P(b - 24.6 + t, 18.146 + 0.043 * t + ((j + 1) % 2) * 3, q),
          0.21,
        )
      }
      beam(wire, P(b + 34, 21, q), P(b + 34, 1, q), 0.103)
      for (const j of [-1, 1]) add(lit, P(b + 8 * j, 18, q), 1.06, 0.31, 1.09)
    }
    add(oxide, P(b + 34, 1, z), 3, 0.78, 5)
    add(oxide, P(b - 3, 37, z), 3.1, 1.2, 5)
    add(warning, P(b - 3, 38, z), 0.68, 0.72, 0.66)
    add(steel, P(b - 22, 19.55, z), 10, 5, 5)
    add(lit, P(b - 22, 20.31, z + 2.55), 7, 1.12, 0.18)
    lamp(P(b - 21, 17, z), 10, 0)
    lamp(P(b - 3, 38, z), 8, 0, '#ff493d')
    for (const j of [-18, 7, 26, 48]) {
      const y = 17.8 + (j + 28) * 0.043
      add(warm, P(b + j, y, z + 2.2), 1.42, 0.31, 0.42)
      lamp(P(b + j, y, z + 2.3), 4.3, 0)
    }
    railKey = 0
  }
  // Working harbour with stacked freight containers and gantry cranes.
  for (const z of [44, 135, -95, -220, -355, -490, -860]) {
    const dockWidth = z === -220 ? 150 : z === -490 ? 170 : 109
    add(stone, P(721, -15.64, z), dockWidth, 3.6, 62)
    for (let i = 0; i < 32; i++) {
      if (portBuildings.some((building) => building.z === z && 698 + Math.floor(i / 8) * 11 + 5.36 > building.x - building.w / 2 - 3)) continue
      const col = ['#364457', '#be4d29', '#207392', '#cec7ac'][i % 4]
      for (let k = 0; k < 1 + (i % 3); k++)
        add(
          steel,
          P(698 + Math.floor(i / 8) * 11, -12.52 + k * 2.7, z + ((i % 8) - 4) * 5.2),
          10.72,
          2.6,
          4.47,
          0,
          0,
          0,
          col,
        )
    }
    // The four occupied dock platforms have offices in the old crane footprints.
    if (portBuildings.some((building) => building.z === z)) continue
    for (const side of [-1, 1]) {
      const q = z + side * 17
      for (const sign of [-1, 1]) {
        beam(steel, P(744, -14, q + sign * 7), P(754, 14, q + sign * 2), 1.62)
        beam(steel, P(765, -14, q + sign * 7), P(754, 14, q + sign * 2), 1.62)
        beam(wire, P(754, 15, q + sign * 2), P(784, 12, q), 0.14)
      }
      beam(steel, P(735, 5, q), P(793, 14, q), 1.54)
      beam(wire, P(790, 13, q), P(790, -4, q), 0.137)
      lamp(P(754, 13, q), 7, 0)
      add(warning, P(754, 15, q), 0.77, 0.74, 0.74)
    }
  }
  // Tideway Quay used to have cranes and cargo stacks only. Put occupied
  // port buildings on those existing dock platforms so the approach has a
  // visible skyline and terminal frontage instead of an empty water edge.
  const portSigns = new Map(
    portBuildings.map((building) => {
      const ctx = canvas(512, 112)
      ctx.fillStyle = '#111c25'
      ctx.fillRect(0, 0, 512, 112)
      ctx.fillStyle = '#d7a46b'
      ctx.fillRect(0, 0, 10, 112)
      ctx.fillRect(18, 94, 476, 3)
      ctx.fillStyle = '#f1eee5'
      ctx.textBaseline = 'middle'
      ctx.font = '700 40px sans-serif'
      ctx.fillText(
        building.id === 'port:office'
          ? 'TIDEWAY PORT'
          : building.id === 'port:terminal'
            ? 'QUAY 07 · CARGO'
            : building.id === 'port:control'
              ? 'HARBOUR CONTROL'
              : 'CUSTOMS  /  FREIGHT',
        30,
        45,
        460,
      )
      ctx.fillStyle = '#a9c4c7'
      ctx.font = '600 15px sans-serif'
      ctx.fillText('EAST DOCKS  /  EST. 2088', 31, 78)
      const sign = new T.MeshBasicMaterial({ map: texture(ctx), toneMapped: false })
      return [building.id, sign] as const
    }),
  )
  const glazing = towersMap.clone()
  glazing.offset.set(0.338, 0.15)
  glazing.repeat.set(0.324, 0.67)
  const officeGlass = new T.MeshBasicMaterial({map: glazing})
  facade(officeGlass)
  for (const building of portBuildings) {
    const { x, z, w, d, h, floors, tint, site } = building
    const dock = -13.84,
      base = dock + 0.65,
      floorHeight = h / floors
    buildingKey = site.id
    add(stone, P(x, dock + 0.55, z), w + 6, 1.1, d + 6)
    add(oxide, P(x, base + 2, z), w + 2, 4, d + 2, 0, 0, 0, '#684a3d')
    const crown = site.id === 'port:control' ? 2.1 : site.id === 'port:office' ? 1 : 0.35
    const upper = base + h - floorHeight * 2
    add(officeGlass, P(x, base + 2 + h / 2, z), w, h - 4, d)
    for (let floor = 1; floor < floors; floor++) {
      const y = base + floor * floorHeight
      const rim = floor === floors - 2 ? crown : 0.32
      add(stone, P(x, y, z), w + 2 * rim, 0.34, d + 2 * rim, 0, 0, 0, tint)
      if (floor === floors - 2 || floor === 3)
        add(lit, P(x, y - 0.19, z), w + 0.39, 0.075, d + 0.39, 0, 0, 0, '#edb682')
    }
    // Vertical sun screens face the boulevard. The control room cantilevers
    // over the berth, with a separate strip of glazing below the roof.
    for (const side of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        const pz = z + i * (d - 1.2) / 8
        add(wire, P(x + side * (w / 2 + 0.15), base + h / 2 + 2, pz), 0.48, h - 4, 0.16)
        if (i % 3 === 0) add(lit, P(x + side * (w / 2 + 0.405), upper - 3, pz), 0.05, 5.35, 0.096)
      }
      for (const edge of [-1, 1])
        add(stone, P(x + side * (w/2 - 0.22), base + h / 2, z + edge * (d/2 - 0.22)), 1.18, h, 1.18, 0, 0, 0, tint)
      add(steel, P(x + side * (w/2 + 0.58), upper - 1.53, z), 0.22, 3.2, d * 0.7)
      add(portSigns.get(site.id)!, P(x + side * (w/2 + 0.74), upper - 1.53, z), d * 0.68, 2.73, 0.09, side * Math.PI/2)
    }
    if (crown > 1) {
      add(officeGlass, P(x, upper + floorHeight, z), w + 3, floorHeight * 2, d + 3)
      add(steel, P(x, base + h, z), w + 4.6, 0.63, d + 4.6)
    }
    const mast = x + w * 0.34
    add(wire, P(mast, base + h + 5.4, z - 6), 0.26, 11, 0.26)
    for(const y of [4.5, 7.3, 9.64])
      add(wire,P(mast, base + h + y, z - 6), 0.14, 0.14, 3.57)
    add(warning,P(mast, base + h + 11, z - 6), 0.39, 0.42, 0.39)
    // Give the terminal a row of roller doors; the other buildings get a
    // glazed public entrance and an individually named dock sign.
    if (site.id === 'port:terminal') {
      for (let bay = -1.5; bay <= 1.5; bay++) {
        const px = x + bay * 6.1
        add(steel, P(px, base + 1.78, z + d / 2 + 1.08), 3.75, 3.22, 0.19, 0, 0, 0, '#34424a')
        for (let slat = 0; slat < 7; slat++)
          add(stone, P(px, base + 0.39 + slat * 0.4, z + d / 2 + 1.2), 3.43, 0.065, 0.06, 0, 0, 0, '#9ba1a0')
        add(stone, P(px, base + 3.55, z + d / 2 + 1.15), 4.05, 0.24, 0.36, 0, 0, 0, '#c5a06f')
        add(warm, P(px, base + 3.78, z + d / 2 + 1.17), 1.75, 0.12, 0.12, 0, 0, 0, '#ffca81')
        add(stone, P(px, dock + 0.14, z + d / 2 + 3.12), 4.25, 0.28, 4.15, 0, 0, 0, '#72777a')
      }
    } else {
      add(steel, P(x, base + 2.2, z + d / 2 + 0.13), w * 0.47, 3.9, 0.18, 0, 0, 0, '#a8c8d1')
      add(steel, P(x, base + 4.42, z + d / 2 + 1.1), w * 0.62, 0.38, 2.5, 0, 0, 0, '#d0a270')
    }
    add(steel, P(x, base + 6.3, z + d / 2 + 0.23), w * 0.83, 2.12, 0.24, 0, 0, 0, '#29343b')
    add(portSigns.get(site.id)!, P(x, base + 6.3, z + d / 2 + 0.37), w * 0.79, 1.83, 0.09)
    for (let lamp = -1; lamp <= 1; lamp++)
      add(warm, P(x + lamp * w * 0.28, base + 4.13, z + d / 2 + 1.16), 0.32, 0.12, 0.23, 0, 0, 0, '#ffd39a')
    add(stone, P(x, dock + h + 0.74, z), w + 2.5, 0.7, d + 2.5)
    add(steel, P(x, dock + h + 1.35, z), w * 0.72, 0.54, d * 0.68, 0, 0, 0, '#53636c')
    for (const side of [-1, 1]) {
      add(warning, P(x + side * (w * 0.39), dock + h + 1.1, z), 0.52, 0.32, 0.52)
      add(steel, P(x + side * (w * 0.35), dock + h + 3.4, z), 0.28, 3.8, 0.28)
    }
    for (let i = -2; i <= 2; i++)
      add(steel, P(x + i * 4.8, base + 1, z + d / 2 + 1.3), 0.2, 2, 0.2)
    for (const side of [-1, 1]) {
      add(steel, P(x + side * (w / 2 + 0.58), base + 2, z + d / 2 - 1), 0.19, 4.2, 0.19, 0, 0, 0, '#6a7072')
      add(steel, P(x + side * (w / 2 + 0.58), base + 2, z - d / 2 + 1), 0.19, 4.2, 0.19, 0, 0, 0, '#6a7072')
    }
    if (site.id === 'port:office') {
      add(warning, P(x - 2.05, dock + h + 1.81, z), 0.34, 0.09, 5.1, 0, 0, 0, '#f4c47d')
      add(warning, P(x, dock + h + 1.81, z), 3.25, 0.09, 0.34, 0, 0, 0, '#f4c47d')
      add(warning, P(x + 2.05, dock + h + 1.81, z), 0.34, 0.09, 5.1, 0, 0, 0, '#f4c47d')
    }
  }
  buildingKey = ''
  // Add the small functional cues that make the freight platforms read as
  // working docks: marked truck lanes, scupper drains and reflective bollards.
  for (const z of [44, 135, -95, -220, -355, -490, -860]) {
    const width = z === -220 ? 150 : z === -490 ? 170 : 109,
      left = 721 - width / 2 + 1.2,
      right = 721 + width / 2 - 1.2
    for (const edge of [left, right]) {
      add(warm, P(edge, -13.78, z), 0.12, 0.05, 55, 0, 0, 0, '#d7b77f')
      for (let k = -2; k <= 2; k++) {
        const q = z + k * 11
        add(steel, P(edge, -13.25, q), 0.56, 1.18, 0.56, 0, 0, 0, '#48545a')
        add(warm, P(edge, -12.91, q), 0.59, 0.15, 0.59, 0, 0, 0, '#f3bd70')
        add(stone, P(edge, -13.79, q + 4.9), 0.72, 0.1, 1.85, 0, 0, 0, '#92908a')
        add(steel, P(edge, -13.76, q + 4.9), 0.09, 0.06, 1.55, 0, 0, 0, '#29383c')
      }
      for (const k of [-1, 1]) {
        const q = z + k * 22
        beam(steel, P(edge, -13.7, q), P(edge, -5.4, q), 0.15)
        add(slate, P(edge, -1.1, q), 0.72, 0.34, 0.72)
        lamp(P(edge, -0.83, q), 3.8, 0, '#ffcf8a')
      }
    }
    // A broken centre line guides container movers through the apron.
    for (let k = -2; k <= 2; k++)
      add(lit, P(740, -13.75, z + k * 8), 0.13, 0.055, 4.1, 0, 0, 0, '#d6d9d7')
  }
  for (let i = 0; i < 22; i++) {
    const x = 848 + random() * 67,
      z = 313 + random() * 270
    if (nearest(x, z).dist < 66) continue
    add(slate, P(x, -15.54, z), 4, 2.1, 12, 0.22)
    add(stone, P(x, -13.92, z), 3.52, 1.85, 4, 0.22)
    add(warm, P(x, -13.49, z), 3.65, 0.42, 4.18, 0.22)
    beam(steel, P(x, -14, z), P(x, -6, z), 0.143)
    lamp(P(x, -6, z), 3, 0)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 62; i++) {
      const z = sign * (680 + i * 19)
      const x = 698 + 24 * Math.sin(z * 0.008)
      const height = 11 + random() * 33
      add(rock, P(x, -15, z), 52, height, 38, random(), random() * 0.4)
      for (let j = 0; j < 9; j++) {
        const a = random() * 6.28,
          r = random() * 22
        add(
          rock,
          P(x + Math.cos(a) * r, -14 + height * 0.55, z + Math.sin(a) * r),
          16,
          height * 0.36,
          14,
          random() * 0.7,
        )
      }
    }
  }
  const updateBeacon = lighthouse(scene)
  let variant = 0
  const sectors: { mesh: T.InstancedMesh; center: T.Vector3; reach: number }[] = []
  for (const group of groups.values())
    for (const [m, list] of group) {
      const g =
        m === flare || m === tree || m === canopy
          ? quad
          : m === bush
            ? crown
            : m === rock
              ? granite[variant++ % 3]
              : m === leaves
                ? frond
                : cube
      const mesh = new T.InstancedMesh(g, m, list.length)
      list.forEach(({ mat, color, key }, i) => {
        if (key) {
          if (!sections.has(key)) sections.set(key, [])
          sections.get(key)!.push({ mesh, i, base: mat })
        }
        mesh.setMatrixAt(i, mat)
        mesh.setColorAt(i, color)
      })
      list.forEach(({ mat, site }, i) => {
        if (!site) return
        if (!buildingSections.has(site)) buildingSections.set(site, [])
        buildingSections.get(site)!.push({ mesh, i, base: mat })
      })
      if (m === steel || m === stone || m === wire || m === rock || m === bush) mesh.layers.enable(2)
      if (m !== canopy && m !== flare && m !== under && m !== bush && m !== rock) mesh.layers.enable(3)
      if (m === under) mesh.layers.set(1)
      if (m !== canopy && m !== flare && m !== tree && m !== leaves && m !== bush) mesh.layers.enable(4)
      if (mobile) {
        mesh.computeBoundingSphere()
        const bounds = mesh.boundingSphere!
        const range = m === bush || m === rock || m === leaves || m === tree ? 370 : 700
        sectors.push({ mesh, center: bounds.center, reach: (bounds.radius + range) ** 2 })
      }
      scene.add(mesh)
    }
  const missing = new Map<number, number>()
  const hinge = new T.Matrix4(),
    shift = new T.Matrix4(),
    fallen = new T.Matrix4()
  // Keep the reflector, post and lamp attached to each torn rail section.
  function scatter(key: number, age: number) {
    const side = Math.sign(key),
      i = 2 * (Math.abs(key) - 1) + 1
    const path = highway[i],
      center = at(i * unit, side * 10.24)
    if (!path) return
    const speed = 3.2 + 1.5 * Math.sin(i * 12.39)
    const axis = new T.Vector3(-path.dz, 0, path.dx)
    hinge
      .makeRotationAxis(axis, -side * age * speed * 0.64)
      .setPosition(
        center.x + path.dx * side * speed * age,
        age * (speed - 4.905 * age),
        center.z + path.dz * side * speed * age,
      )
      .multiply(shift.makeTranslation(-center.x, 0, -center.z))
    for (const { mesh, i, base } of sections.get(key) ?? []) {
      mesh.setMatrixAt(i, fallen.multiplyMatrices(hinge, base))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  const zero = new T.Matrix4().makeScale(0, 0, 0)
  function updateRail(key: number, removed: boolean) {
    for (const { mesh, i, base } of sections.get(key) ?? []) {
      mesh.setMatrixAt(i, removed ? zero : base)
      mesh.instanceMatrix.needsUpdate = true
    }
    if (removed) missing.set(key, -Infinity)
    else missing.delete(key)
  }
  const pose = new T.Matrix4(),
    axisShift = new T.Matrix4()
  const lastPose = new Map<number, number>()
  const portTransform = new T.Matrix4(),
    portPivot = new T.Matrix4(),
    portMove = new T.Matrix4(),
    portZero = new T.Matrix4().makeScale(0, 0, 0)
  const collapsedBuildings = new Set<string>()
  function movePortBuildings() {
    for (const building of portBuildings) {
      const id = building.site.id,
        parts = buildingSections.get(id)
      if (!parts) continue
      if (!ruins.has(id)) {
        if (!collapsedBuildings.delete(id)) continue
        for (const part of parts) {
          part.mesh.setMatrixAt(part.i, part.base)
          part.mesh.instanceMatrix.needsUpdate = true
        }
        continue
      }
      collapsedBuildings.add(id)
      const start = falling.get(id)
      if (start === undefined) {
        for (const part of parts) {
          part.mesh.setMatrixAt(part.i, portZero)
          part.mesh.instanceMatrix.needsUpdate = true
        }
        continue
      }
      const age = destruction.clock - start
      if (age < 0) continue
      const progress = T.MathUtils.smoothstep(age, 0, 2.4)
      portTransform
        .makeRotationZ((Math.sin(building.x + building.z) > 0 ? 1 : -1) * progress * 0.92)
        .setPosition(building.x, -13.19 - Math.min(10, age * age * 1.35), building.z)
      portTransform.multiply(portPivot.makeTranslation(-building.x, 13.19, -building.z))
      for (const part of parts) {
        part.mesh.setMatrixAt(part.i, portMove.multiplyMatrices(portTransform, part.base))
        part.mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  function moveCranes() {
    for (const crane of gantries) {
      const { z, key } = crane,
        age = Math.min(4, crane.age)
      if ((lastPose.get(key) ?? -1) === age) continue
      lastPose.set(key, age)
      // The seaward leg folds first. The long boom buckles as its tip strikes the water.
      const swing = Math.min(1, Math.max(0, age - 0.12) ** 2 / 6.2)
      const sink = T.MathUtils.smoothstep(age, 1.25, 4)
      const bounce = age > 2.61 ? Math.exp(-(age - 2.61) * 4) * Math.sin((age - 2.61) * 14) * 0.052 : 0
      for (const { mesh, i, base } of sections.get(key) ?? []) {
        const boom = base.elements[13] > 16
        const angle = -(swing * 0.93 + bounce) + (boom ? sink * 0.68 : 0)
        pose.makeRotationZ(angle).setPosition(707 + sink * 5, -27 * sink, z)
        pose.multiply(axisShift.makeTranslation(-707, 0, -z))
        mesh.setMatrixAt(i, age < 0 ? base : fallen.multiplyMatrices(pose, base))
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  return {
    reflection,
    geo,
    sea,
    update(t: number, camera: T.Camera) {
      movePortBuildings()
      for (const sector of sectors)
        sector.mesh.visible = sector.center.distanceToSquared(camera.position) < sector.reach
      moveCranes()
      moveDeck()
      oceanTime.value = t
      spray(camera)
      for (const key of brokenRail.keys()) if (!missing.has(key)) missing.set(key, t)
      for (const [key, birth] of missing) {
        if (!brokenRail.has(key)) updateRail(key, false)
        else if (t - birth < 2.86) scatter(key, t - birth)
        else if (Number.isFinite(birth)) updateRail(key, true)
      }
      canopy.color.setScalar(
        0.47 + 0.5 * climate.conditions.value.x + 0.32 * climate.conditions.value.y + climate.flash.value,
      )
      cruise(t)
      const sunlight = climate.conditions.value.x
      homes.color.setScalar(0.65 + 0.47 * sunlight + climate.flash.value)
      flare.opacity = 0.89 - 0.61 * sunlight
      updateBeacon(t, camera)
    },
  }
}
