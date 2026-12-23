import { mobile } from './mobile'
import * as T from 'three'
import { basic, canvas, glow, texture } from './car'
import { climate } from './climate'
import { beacon, islandHeight } from './geography'
import { batch } from './vehicle'

// Continuous displacement keeps seams closed across the faces of each outcrop.
export function crag(phase: number) {
  const g = new T.IcosahedronGeometry(1, mobile ? 1 : 3),
    v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const cleft =
      0.12 * Math.sin(4 * x + phase + z * 3.1) +
      0.09 * Math.sin(6 * y + 3 * z + phase) +
      0.044 * Math.sin(11 * x - 7 * z + 8 * y)
    const taper = 1 - 0.16 * y + cleft
    const corner = (a: number) => Math.sign(a) * Math.abs(a) ** 0.8
    v.setXYZ(
      i,
      (corner(x) * taper + 0.21 * y) * 0.92,
      corner(y) * (0.9 + cleft) + 0.14 * x + 0.056 * Math.sin(14 * y + 4 * x),
      corner(z) * taper + 0.12 * x,
    )
  }
  g.computeVertexNormals()
  return g
}
export function coastalMaterial(noise: T.Texture, terrain = false) {
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    vertexColors: terrain,
    side: terrain ? T.DoubleSide : T.FrontSide,
  })
  mat.customProgramCacheKey = () => (terrain ? 'coastal-ground' : 'tidal-granite')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.strata = { value: noise }
    shader.vertexShader =
      'varying vec3 coastP;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec4 local=vec4(position,1.);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      coastP=(modelMatrix*local).xyz;`,
      )
    shader.fragmentShader =
      `varying vec3 coastP;
      uniform sampler2D strata;
      float detail(vec2 p){return texture2D(strata,p/512.).r;}
      ` +
      shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      vec3 s=coastP;
      vec2 p=vec2(s.x+.68*s.z,s.y-.33*s.z+.17*s.x);
      float band=detail(p*.31)+.46*detail(p*1.32)+.25*detail(p*4.5);
      float fine=detail(p*28.);
      float vein=sin((s.y+s.x*.24+s.z*.13)*6.+band*3.8);
      float wet=1.-smoothstep(-16.1,-12.9,s.y+band*.74);
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float moss=smoothstep(.49,.95,wn.y)*smoothstep(-12.,-6.,s.y)*smoothstep(.48,1.12,band);
      ${
        terrain
          ? `
      float relief=detail(s.xz*.48)+.58*detail(s.xz*1.75)+.3*detail(s.xz*8.2);
      float scree=smoothstep(.12,.54,1.-wn.y+.21*(relief-.5));
      vec3 granite=mix(vec3(.035,.032,.03),vec3(.15,.135,.117),smoothstep(.54,1.12,band));
      diffuseColor.rgb=mix(diffuseColor.rgb,granite,scree*smoothstep(-13.,-7.,s.y));
      diffuseColor.rgb*=.31+relief*.49+fine*.28+.32*band;
      diffuseColor.rgb*=.68+.46*smoothstep(.47,1.21,relief);
      diffuseColor.rgb*=1.-wet*.46;`
          : `
      vec3 basalt=mix(vec3(.043,.050,.061),vec3(.225,.195,.163),smoothstep(.34,1.24,band));
      basalt*=.73+.56*fine-.28*smoothstep(.74,1.,vein);
      diffuseColor.rgb*=mix(basalt,vec3(.032,.084,.039),moss);
      diffuseColor.rgb*=1.-wet*.66;
      diffuseColor.rgb+=vec3(.14,.15,.136)*smoothstep(.93,1.,vein)*wet;
      roughnessFactor=mix(.92,.26,wet);`
      }
      normal=normalize(normal+vec3(fine-.5,detail(p*11.)-.5,band-.91)*.19);`,
      )
  }
  return mat
}
// Paint a reusable canopy of overlapping leaf clusters with gaps around the edges.
export function scrub() {
  const ctx = canvas(256, 256)
  let r = 239
  const rand = () => (r = Math.imul(48271, r) >>> 0) / 4294967296
  for (let i = 0; i < 220; i++) {
    const a = rand() * 6.28,
      rad = Math.sqrt(rand()) * 97
    const x = 128 + Math.sin(a) * rad,
      y = 131 + Math.cos(a) * rad
    const brightness = (1 - y / 290) * 31 + rand() * 14
    for (let l = 0; l < 58; l++) {
      const u = rand() * 6.28,
        d = rand() * 25
      ctx.fillStyle =
        'hsl(' +
        (83 + rand() * 42) +
        ', ' +
        (21 + rand() * 26) +
        '%, ' +
        Math.max(6, brightness - Math.cos(u) * 7 + rand() * 8 - 10) +
        '%)'
      ctx.beginPath()
      ctx.ellipse(
        x + d * Math.sin(u),
        y + d * Math.cos(u),
        2 + rand() * 6,
        1.5 + rand() * 3,
        u,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  }
  return new T.MeshBasicMaterial({ map: texture(ctx), alphaTest: 0.43, side: T.DoubleSide })
}

export function lighthouse(scene: T.Scene) {
  const group = new T.Group()
  group.position.set(beacon.x, islandHeight(beacon.x, beacon.z) - 1.6, beacon.z)
  scene.add(group)
  const masonry = new T.MeshStandardMaterial({ color: '#e6decc', roughness: 0.82 })
  // Sun-faded bands, narrow mortar grooves and streaks under the gallery.
  masonry.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 towerP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n towerP=position;')
    s.fragmentShader =
      `varying vec3 towerP;
      float hash(vec2 p){return fract(sin(dot(p,vec2(91.8,73.64)))*43758.54);}
      ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float y=towerP.y;float u=atan(towerP.x,towerP.z)*6.36;
        float row=floor(y*3.08);
        float join=min(fract(y*3.08),fract(u+mod(row,2.)*.5));
        float brick=hash(vec2(floor(u+mod(row,2.)*.5),row));
        float grain=hash(floor(vec2(u,y)*94.));
        if((y>10.&&y<15.4)||(y>22.&&y<27.4))diffuseColor.rgb=vec3(.55,.036,.017);
        diffuseColor.rgb*=.69+.13*brick+.24*grain+.1*smoothstep(0.,.065,join);
        diffuseColor.rgb*=1.-.32*hash(vec2(floor(17.*u),1.))*smoothstep(23.,32.,y);
        diffuseColor.rgb*=.54+.46*smoothstep(2.,5.,y);`,
      )
  }
  const iron = new T.MeshStandardMaterial({ color: '#242d35', metalness: 0.63, roughness: 0.36 })
  const stone = new T.MeshStandardMaterial({ color: '#625d58', roughness: 0.9 })
  const roof = new T.MeshStandardMaterial({ color: '#964027', metalness: 0.48, roughness: 0.43 })
  const brass = new T.MeshStandardMaterial({ color: '#bd8c4d', metalness: 0.62, roughness: 0.29 })
  const window = basic('#ffd293'),
    lens = basic('#fffac3'),
    trim = basic('#fff3de')
  const cube = new T.BoxGeometry()
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    const o = new T.Mesh(cube, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.y = angle
    group.add(o)
    return o
  }
  function ring(y: number, top: number, bottom: number, h: number, m: T.Material) {
    const o = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 56), m)
    o.position.y = y
    group.add(o)
    return o
  }
  function rail(y: number, r: number, m: T.Material) {
    const o = new T.Mesh(new T.TorusGeometry(r, 0.065, 5, 56), m)
    o.rotation.x = Math.PI / 2
    o.position.y = y
    group.add(o)
  }
  function radial(m: T.Material, a: number, y: number, r: number, w: number, h: number, d: number) {
    return box(m, Math.sin(a) * r, y, Math.cos(a) * r, w, h, d, a)
  }
  ring(-0.5, 14, 17, 6, stone)
  ring(2.63, 14.25, 14.25, 0.34, iron)
  ring(3.1, 7.2, 8.2, 0.9, stone)
  ring(17.3, 3.43, 6.91, 28, masonry)
  for (const h of [3.9, 5, 29.6, 30.9]) ring(h, 7.32 - h * 0.124, 7.46 - h * 0.124, 0.27, stone)
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 4; k++) {
      const y = 7.1 + i * 5.17,
        a = (k * Math.PI) / 2 + 0.41 + (i % 2) * 0.26,
        r = 7.33 - 0.124 * y
      radial(iron, a, y, r, 1.12, 2.12, 0.32)
      radial(i === 1 || k === 2 ? stone : window, a, y, r + 0.17, 0.72, 1.65, 0.06)
      radial(iron, a, y, r + 0.22, 0.09, 1.7, 0.045)
      radial(iron, a, y, r + 0.22, 0.76, 0.085, 0.06)
      radial(trim, a, y - 1.14, r + 0.1, 1.4, 0.17, 0.85)
    }
  for (let j = 0; j < 10; j++) radial(stone, 0.38, 2.82 + j * 0.085, 9.1 - j * 0.24, 2.5, 0.22, 0.32)
  radial(iron, 0.38, 5.22, 6.92, 2.13, 3.4, 0.64)
  radial(window, 0.38, 6.3, 7.26, 1.38, 0.66, 0.05)
  ring(31.4, 5.05, 3.56, 1.25, stone)
  ring(32.2, 5.32, 5.32, 0.46, iron)
  ring(32.57, 4.96, 4.96, 0.25, brass)
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    radial(iron, a, 33.27, 5.08, 0.1, 1.84, 0.1)
    if (i % 2 === 0) radial(iron, a, 31.19, 4.17, 0.21, 1.93, 0.22).rotateX(0.83)
  }
  for (const y of [33, 33.54, 34.1]) rail(y, 5.08, iron)
  ring(33.05, 3.07, 3.25, 1.28, iron)
  ring(35.3, 1.72, 1.72, 3.47, lens)
  for (let j = 0; j < 15; j++) ring(33.65 + j * 0.232, 1.88, 1.88, 0.058, brass)
  for (let i = 0; i < 12; i++) radial(iron, (i * Math.PI) / 6, 35.5, 2.94, 0.18, 4, 0.19)
  for (const h of [33.66, 35.57, 37.23]) rail(h, 2.98, iron)
  ring(37.48, 3.57, 3.57, 0.46, iron)
  ring(38.17, 2.65, 3.66, 1.06, roof)
  ring(39.12, 0.47, 2.65, 0.89, roof)
  ring(40.08, 0.27, 0.48, 1.15, iron)
  ring(41.17, 0.04, 0.12, 2.26, brass)
  ring(42.31, 0.12, 0.12, 0.3, basic('#ff3021'))
  // Keeper's quarters and a perimeter fence.
  box(stone, -8, 4.83, -1, 5.1, 4.1, 8)
  for (const side of [-1, 1])
    box(roof, -8 + side * 1.46, 7.36, -1, 3.39, 0.3, 8.75).rotation.z = -side * 0.43
  for (let i = -1; i <= 1; i++) box(window, -10.57, 5, -1 + 2.4 * i, 0.1, 1.7, 1.28)
  box(window, -8, 5, 3.04, 2, 1.7, 0.14)
  for (let i = 0; i < 52; i++) {
    const a = (i * Math.PI) / 26
    radial(iron, a, 3.6, 13.66, 0.085, 1.62, 0.085)
    if (i % 7 === 0) radial(window, a, 4.43, 13.66, 0.21, 0.31, 0.21)
  }
  rail(4.22, 13.66, iron)
  rail(3.57, 13.66, iron)
  batch(group)
  group.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.layers.enable(4)
      o.layers.enable(3)
    }
  })
  const lamp = new T.Group()
  lamp.position.y = 35.46
  group.add(lamp)
  const shaft = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { ...climate },
      vertexShader: `varying vec2 coord;
      void main(){
        coord=uv;
        vec3 path=vec3(uv.x*286.,-.017*uv.x*286.,0.);
        vec3 view=(modelViewMatrix*vec4(path,1.)).xyz;
        vec3 axis=normalize(modelViewMatrix[0].xyz);
        vec3 ortho=cross(axis,normalize(view));
        view+=ortho*(uv.y-.5)*(4.+uv.x*54.);
        gl_Position=projectionMatrix*vec4(view,1.);
      }`,
      fragmentShader: `varying vec2 coord;uniform vec4 conditions;
      void main(){
        float d=abs(2.*coord.y-1.);
        float glow=exp(-d*d*4.6)*.29+exp(-d*d*39.)*.17;
        glow*=pow(1.-coord.x,1.7)*(.91-.72*conditions.x+.62*conditions.w);
        gl_FragColor=vec4(1.,.82,.52,glow);
      }`,
    }),
  )
  shaft.frustumCulled = false
  lamp.add(shaft)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffca69',
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  halo.position.set(3, 0, 0)
  lamp.add(halo)
  const toward = new T.Vector3()
  return (time: number, camera: T.Camera) => {
    lamp.rotation.y = time * 0.49
    toward.subVectors(camera.position, group.position).normalize()
    const alignment = Math.max(
      0,
      toward.x * Math.cos(lamp.rotation.y) - toward.z * Math.sin(lamp.rotation.y),
    )
    halo.scale.setScalar(17 + 48 * alignment ** 14)
    halo.material.opacity = (0.73 - 0.4 * climate.conditions.value.x) * (0.67 + alignment ** 8)
    group.visible = camera.position.distanceToSquared(group.position) < 2200 ** 2
  }
}
