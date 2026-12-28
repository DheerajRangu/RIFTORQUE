import { roadClimate } from './climate-detail'
import { wear } from './road-wear'
export const roadLight = {
  roadQuality: { value: 0 },
  reflection: { value: null as T.Texture | null },
  strength: { value: 0 },
  head: { value: new T.Vector3() },
  stopLamp: { value: 0 },
  heading: { value: 0 },
  headStrength: { value: 0 },
}
import { pavement, strata } from './field'
import { shadeShader, shadowUniforms } from './lighting'
import { nearLane } from './basin-map'
import * as T from 'three'
import { themeFor } from './realms'
import type { Mat, Put } from './scenery'
import { canvas, texture } from './car'
import { mobile } from './mobile'

// Detail uses an independent seed so decoration never moves a collision body.
export function verge(
  id: number,
  path: T.Vector3[],
  put: Put,
  mat: Mat,
  ground: CanvasRenderingContext2D,
) {
  let seed = 5714 + id
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const m = themeFor(id)
  const flora = [3, 4, 5, 12].includes(id)
  const forest = id === 3 || id === 5
  const industrial = [8, 9, 10, 11, 14].includes(id)
  const rough = new T.DodecahedronGeometry(1, 0)
  const v = rough.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const r = 1 + 0.23 * Math.sin(4 * x + 9 * y + 6 * z)
    v.setXYZ(i, x * r, y * r, z * r)
  }
  rough.computeVertexNormals()
  const tone = [
    '',
    '#b56638',
    '#aabad5',
    '#5d5f49',
    '#907a52',
    '#6d573e',
    '#352735',
    '#694491',
    '#394659',
    '#6b7083',
    '#9c4c30',
    '#514178',
    '#407693',
    '#fff1e4',
    '#352558',
  ][id]
  mat('boulder', tone, rough)
  mat(
    'bright',
    id === 2
      ? '#fafdff'
      : id === 3
        ? '#eb8a91'
        : id === 5
          ? '#526927'
          : id === 4
            ? '#2e6e42'
            : id === 12
              ? '#46cdab'
              : (m?.leaf ?? '#d7965a'),
    rough,
  )
  mat('blade', '#ffffff', new T.PlaneGeometry(1, 1))
  mat('trunk', '#523b35', new T.CylinderGeometry(0.66, 1, 1, 8))
  mat('alloy', id === 9 ? '#8b94ae' : '#303348')
  mat('solar', id === 10 ? '#202a56' : '#0e2048')
  mat(
    'hot',
    id === 14
      ? '#ff40ab'
      : id === 11
        ? '#5ce6ff'
        : id === 8
          ? '#ed6827'
          : id === 9
            ? '#dae9ff'
            : '#ffc067',
    undefined,
    true,
  )
  const shadow = canvas(128, 128)
  const grad = shadow.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#0d10239a')
  grad.addColorStop(0.45, '#070f1b61')
  grad.addColorStop(1, '#0b0f1900')
  shadow.fillStyle = grad
  shadow.fillRect(0, 0, 128, 128)
  ground.save()
  ground.translate(768, 768)
  for (let k = 0; k < 360; k++) {
    const p = path[k],
      b = path[k + 1],
      a = Math.atan2(b.x - p.x, b.z - p.z)
    const dx = Math.cos(a),
      dz = -Math.sin(a)
    for (const s of [-1, 1]) {
      const d = s * (16 + rnd() * 6),
        x = p.x + dx * d,
        z = p.z + dz * d
      if (id === 1 && nearLane(x, z, 12)) continue
      const at = (
        key: string,
        r: number,
        y: number,
        f: number,
        w: number,
        h: number,
        l: number,
        tilt = 0,
      ) => put(key, x + dx * r - dz * f, y, z + dz * r + dx * f, w, h, l, a, tilt)
      const size = 0.32 + rnd() ** 2 * 1.75
      ground.drawImage(shadow.canvas, x - 4 * size, z - 3 * size, size * 8, size * 6)
      if (!industrial || id === 9 || id === 10) {
        at('boulder', 0, 0.1, 0, size, size * 0.64, size * 0.8)
        for (let j = 0; j < (mobile ? 2 : 4); j++) {
          const r = rnd() * 0.58 + 0.2
          at(
            flora || id === 13 ? 'bright' : 'boulder',
            rnd() * 4 - 2,
            r * 0.21,
            rnd() * 6 - 3,
            r,
            r * 0.85,
            r,
          )
        }
      }
      if (flora) {
        const lush = id === 12 ? 3 : forest ? 1.24 : 1.04
        for (let j = 0; j < (mobile ? 5 : 9); j++) {
          const r = 0.2 + rnd() * 0.48,
            h = (0.63 + rnd() ** 2 * 2) * lush
          put(
            'blade',
            x + rnd() * 5 - 2.5,
            h * 0.44,
            z + rnd() * 5 - 2.5,
            1.5 + r * 2,
            h,
            1,
            rnd() * Math.PI,
            rnd() * 0.3 - 0.15,
          )
        }
        if (forest && k % 3 === 0) {
          const y = (id === 5 ? 24 : 6) + rnd() * 9,
            r = y * 0.04
          at('trunk', s * 6, y * 0.5, 0, r, y, r)
          for (let j = 0; j < 6; j++) {
            const radius = (id === 5 ? 5 : 3) + rnd() * 1.9
            at(
              j % 3 ? 'canopy' : id === 5 ? 'bright' : 'blush',
              s * 6 + Math.sin(j * 2.4) * 3,
              y * (0.8 + j * 0.055),
              Math.cos(j * 2.4) * 3,
              radius,
              radius * 0.85,
              radius,
            )
          }
          ground.drawImage(shadow.canvas, x + dx * 6 * s - 10, z + dz * 6 * s - 10, 20, 20)
        }
      }
      if ((id === 9 || id === 10) && k % 9 < 4) {
        at('alloy', s * 6, 1.62, 0, 0.48, 3.24, 0.48)
        at('solar', s * 6, 3.3, 0, 6, 0.21, 5, s * 0.34)
        for (let j = -2; j < 3; j++)
          at('alloy', s * 6 + j * 1.12, 3.46 + j * 0.396 * s, 0, 0.084, 0.11, 5, s * 0.34)
      }
      if ((id === 8 || id === 11 || id === 14) && k % 7 < 4) {
        const y = id === 8 ? 1.7 : 0.5
        at('alloy', 0, y * 0.45, 0, 1.4, y, 5.7)
        at('hot', 0, y, 0, 1.43, 0.14, 5.6)
        if (id === 8) for (let j = -1; j <= 1; j++) at('rail', 0, 1, j * 1.7, 1.5, 2, 0.28)
      }
      if (id === 7 && k % 2 === 0) at('crystal', 0, 1, 0, 0.9, 1 + rnd() * 5, 0.9, s * 0.31)
      if (id === 6 && k % 3 === 0) at('bulb', 0, 0.15, 0, 2, 0.2, 1)
      if (id === 13) {
        for (let j = 0; j < 3; j++) at(j === 1 ? 'bright' : 'canopy', j - 1, 0.4, j - 1, 0.81, 1.08, 0.81)
      }
    }
  }
  ground.restore()
}

// Fine gravel, broad mineral layers, seams and broken wet highlights.
// Shared tileable noise avoids procedural loops per screen pixel.
function grain() {
  const size = 256,
    n = new Uint8Array(size * size * 4)
  let seed = 231
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < n.length; i += 4) {
    n[i] = random() * 255
    n[i + 3] = 255
  }
  for (const [channel, f] of [
    [1, 32],
    [2, 7],
  ]) {
    const knots = Array.from({ length: f * f }, random)
    const at = (x: number, y: number) => knots[(x % f) + (y % f) * f]
    for (let j = 0; j < size * size; j++) {
      const u = ((j % size) * f) / size,
        w = (Math.floor(j / size) * f) / size
      const x = Math.floor(u),
        y = Math.floor(w)
      const row = (b: number) => at(x, b) * (1 - u + x) + at(x + 1, b) * (u - x)
      n[j * 4 + channel] = 255 * (row(y) * (1 - w + y) + row(y + 1) * (w - y))
    }
  }
  const tex = new T.DataTexture(n, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
const fine = grain()
export const surfaceTime = { value: 0 }
export function surface(m: T.MeshStandardMaterial, id: number, kind: 'road' | 'floor' | 'ice' | 'rock') {
  const wet = [2, 3, 4, 7, 8, 12, 14].includes(id)
  m.customProgramCacheKey = () => kind + '-' + id
  m.onBeforeCompile = (shader) => {
    if (kind === 'road') Object.assign(shader.uniforms, roadLight)
    Object.assign(shader.uniforms, shadowUniforms, {
      pavement: { value: pavement },
      rockFace: { value: strata },
    })
    shader.uniforms.wearMap = { value: wear }
    shader.uniforms.fine = { value: fine }
    shader.uniforms.tide = surfaceTime
    shader.vertexShader =
      'varying vec3 landPos;varying vec4 roadClip;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 local=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      local=instanceMatrix*local;
      #endif
      landPos=(modelMatrix*local).xyz;
      #include <project_vertex>
      roadClip=gl_Position;`,
      )
    // Thin the haze above the valley while retaining low visibility at road level.
    if (kind === 'rock') {
      const clarity = id === 9 ? 0.18 : id === 5 || id === 12 ? 0.71 : id === 10 ? 0.63 : 0.49
      shader.vertexShader = shader.vertexShader.replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth *= 1. - ${clarity} * smoothstep(16.,135.,landPos.y);
        #endif`,
      )
    }
    shader.fragmentShader =
      shadeShader +
      'uniform vec3 head;uniform float roadQuality,stopLamp,heading,headStrength,strength;uniform sampler2D reflection;varying vec4 roadClip;uniform sampler2D pavement,rockFace,fine,wearMap;uniform float tide;varying vec3 landPos;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 tile=landPos.xz+landPos.y*vec2(.62,1.27);
      vec3 grit=texture2D(fine,tile*.137).rgb-.5;
      vec3 grain=texture2D(fine,tile*.016).rgb-.5;
      float relief=grit.r*.48+grit.g*.27+grain.g*.4+grain.b*.44;
      float pools=smoothstep(-.11,.25,grain.g+.4*grain.b+.2*grit.b);
      diffuseColor.rgb*=1.+relief;
      ${kind === 'floor' || kind === 'rock' ? `
        // World-space bedding crosses adjoining meshes without UV seams.
        vec3 pStone=landPos*.052;
        vec3 faceWeight=abs(cross(dFdx(landPos),dFdy(landPos)));
        faceWeight/=max(.00000001,max(faceWeight.x,max(faceWeight.y,faceWeight.z)));
        faceWeight*=faceWeight;
        faceWeight*=faceWeight;
        faceWeight/=max(.00001,dot(faceWeight,vec3(1.)));
        vec3 stone=texture2D(rockFace,pStone.xz).rgb*faceWeight.y
                  +texture2D(rockFace,pStone.zy).rgb*faceWeight.x
                  +texture2D(rockFace,pStone.xy).rgb*faceWeight.z;
        float macro=texture2D(fine,mat2(.8,.6,-.6,.8)*tile*.0031).g-.5;
        float reliefFace=dot(stone,vec3(.53,.34,.13));
        float vein=sin(landPos.y*2.7+macro*11.+grain.b*5.+grit.r*.8);
        float rockSeam=1.-smoothstep(.025,.23+fwidth(vein),abs(vein));
        reliefFace+=macro*.52-rockSeam*.14*(1.-faceWeight.y);
        diffuseColor.rgb*=clamp(.31+1.45*reliefFace,.35,1.6);
        ${kind === 'rock' ? 'diffuseColor.rgb*=.65+.35*smoothstep(0.,11.,landPos.y);' : ''}
        ${id===2 ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.88,.94),.73*smoothstep(.23,.9,faceWeight.y+grain.r));' : ''}
        ${id===10 || id===1 ? 'diffuseColor.rgb*=mix(vec3(.73,.59,.53),vec3(1.24,1.18,1.05),smoothstep(-.17,.19,macro+grain.r+faceWeight.y*.12));' : ''}
        ${id===6 ? 'diffuseColor.rgb+=vec3(1.,.105,.007)*rockSeam*smoothstep(.07,.27,grain.g+macro)*(.85+.15*sin(tide*1.7+landPos.y));' : ''}
      ` : ''}
      ${
        kind === 'road'
          ? `
        float across=abs(${id === 1 ? 'vMapUv.x*2.-1.' : 'vMapUv.x'});
        vec3 roadGrain=texture2D(pavement,vec2(vMapUv.x*.876,vMapUv.y*.814)).rgb;
        diffuseColor.rgb*=(.47+.94*roadGrain.r+.16*roadGrain.b)*(.21+.89*roadGrain.g);
        vec2 roadMetres=vec2(${id === 1 ? 'vMapUv.x' : 'vMapUv.x*.5+.5'},vMapUv.y*${id === 1 ? '0.5' : '0.232143'});
        vec3 scars=texture2D(wearMap,roadMetres).rgb;
        float closeUp=1.-smoothstep(15.,63.,length(vViewPosition));
        diffuseColor.rgb*=mix(1.,(.14+1.22*scars.r)*(1.-.61*scars.g),closeUp);
        float rimDust=smoothstep(.61,1.,across+grain.g*.36+grit.b*.27);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${new T.Color(themeFor(id)?.land ?? (id === 1 ? '#ae653f' : '#bdcee2')).toArray().join(',')})*(.72+relief),rimDust*.66);
        float tyre=abs(fract(across*3.+.5)-.5);
        diffuseColor.rgb*=.78+.26*smoothstep(.08,.27,tyre);
        diffuseColor.rgb*=1.-.37*smoothstep(.79,.99,across);
        diffuseColor.rgb*=.68+.32*smoothstep(.001,.009,abs(fract(vMapUv.y*.58)-.5));
        ${[1, 9, 10].includes(id) ? 'diffuseColor.rgb=mix(diffuseColor.rgb,' + (id === 9 ? 'vec3(.27,.28,.31)' : 'vec3(.39,.13,.053)') + '*(.58+roadGrain.r+relief),.83*smoothstep(.48,1.,across+grain.g*.39));' : ''}
        ${id === 11 || id === 14 ? 'diffuseColor.rgb+=vec3(.03,.42,.58)*smoothstep(.963,.996,cos(across*7.1))*(.6+.4*sin(vMapUv.y*4.+tide*6.));' : ''}
        ${roadClimate(id)}
        ${id === 5 || id === 3 ? 'diffuseColor.rgb*=.8+.23*sin(landPos.z*.36+landPos.x*.18+grain.g*3.+tide*.16);' : ''}
      `
          : ''
      }
      ${kind === 'ice' ? 'diffuseColor.rgb+=vec3(.29,.48,.59)*(1.-smoothstep(.0,.014,abs(grain.g+.13*grit.b)));' : ''}
      ${id === 12 ? 'diffuseColor.rgb+=vec3(.01,.16,.17)*pow(.5+.5*sin(12.*grain.g+7.*grit.b+tide*1.3),9.);' : ''}
      ${id === 6 && kind === 'floor' ? 'diffuseColor.rgb+=vec3(1.,.15,.012)*(1.-smoothstep(.0,.046,abs(grain.b+.16*grain.g+.024*sin(tide+4.*grit.b))));' : ''}
      ${
        id === 6 && kind === 'rock'
          ? `
        float flow=texture2D(fine,tile*.028+vec2(0.,tide*.023)).g;
        float seam=abs(grain.b+.18*grit.g+.07*(flow-.5));
        diffuseColor.rgb+=vec3(2.8,.31,.017)*(.31+flow)*(1.-smoothstep(.004,.055,seam));
      `
          : ''
      }
      ${id === 4 ? 'diffuseColor.rgb+=vec3(.015,.087,.12)*pools*(.72+.26*sin(tide*2.+landPos.z*5.+grit.b*4.));' : ''}
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          [
            kind === 'rock' ? 'outgoingLight*=mix(1.,roadSun(landPos),.73);' : 'outgoingLight*=roadSun(landPos);',
            kind === 'road'
              ? `
         if(strength>.01){
           vec2 screen=.5+.5*roadClip.xy/roadClip.w;screen.y=1.-screen.y;
           screen+=grit.gr*vec2(.019,.092)*(1.-.8*pools)+grain.gb*.023;
           float grazing=pow(1.-clamp(abs(normalize(vViewPosition).z*.04+dot(normal,normalize(vViewPosition))),0.,1.),3.);
           // Broaden reflections across exposed stone, retaining the sharp
           // reflected skyline in smooth pools. Avoid smearing the buffer edge.
           float coverage=clamp(pools,0.,1.);
           vec2 blur=vec2(.001,.014)*(1.-.89*coverage)*(.52+.48*grazing);
           screen=clamp(screen,blur,1.-blur);
           vec3 reflected=texture2D(reflection,screen).rgb;
           if(roadQuality>.5){
             vec3 lobe=texture2D(reflection,screen+blur).rgb+texture2D(reflection,screen-blur).rgb;
             reflected=mix(reflected,.5*lobe,.53-.41*coverage);
           }
           float fresnel=.035+.965*grazing;
           outgoingLight=mix(outgoingLight,reflected,strength*(.085+.58*coverage)*fresnel);
         }
         vec2 delta=landPos.xz-head.xz;
         vec2 beam=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*delta;
         float gap=abs(head.y-landPos.y);
         vec2 offset=max(abs(beam-vec2(0.,.13))-vec2(.96,2.21),0.);
         vec2 tread=max(abs(abs(beam)-vec2(.96,1.5))-vec2(.2,.28),0.);
         outgoingLight*=1.-.95*exp(-2.45*dot(offset,offset)-1.8*gap);
         outgoingLight*=1.-.8*exp(-12.*dot(tread,tread)-3.*gap);
         float rear=abs(beam.x)-.81+.07*grit.g;
         float flare=exp(-rear*rear*7.-abs(beam.y-2.59)*1.72-gap*2.);
         outgoingLight+=vec3(.69,.021,.004)*stopLamp*flare*(.23+.6*pools)*(.54+roadGrain.r);
         float side=abs(beam.x)-1.;
         float brightness=exp(-side*side*.158-.012*(beam.y+9.)*(beam.y+9.))*smoothstep(2.,4.,-beam.y);
         outgoingLight+=headStrength*vec3(.39,.44,.48)*brightness*(.46+roadGrain.r);
         `
              : '',
            '#include <opaque_fragment>',
          ].join('\n'),
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          float reliefHeight=relief*.035${kind === 'road' ? '+(scars.r*.021+roadGrain.g*.043)*closeUp' : kind === 'rock' ? '+reliefFace*.23' : kind === 'floor' ? '+reliefFace*.095' : ''};
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 tx=cross(dy,normal),ty=cross(normal,dx);
          float area=dot(dx,tx);
          vec3 grad=(tx*dFdx(reliefHeight)+ty*dFdy(reliefHeight))*sign(area);
          normal=normalize(normal-grad/max(.00001,abs(area))*.55);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      ${kind === 'road' ? 'roughnessFactor=clamp(roughnessFactor+.23*scars.b-.26*scars.g+.14*grit.g,.16,1.);' : ''}
      ${wet ? 'roughnessFactor=mix(roughnessFactor,.17,pools*.8);' : ''}
    `,
        )
  }
}

// Crossed, cut-out fans give the verge an irregular silhouette at wheel height.
export function leaves(m: T.MeshStandardMaterial, id: number) {
  const ctx = canvas(192, 192)
  const hues = id === 12 ? ['#2d7684', '#65ebc0', '#c178e1'] : ['#192e28', '#406338', '#839c49']
  for (let j = 0; j < 93; j++) {
    const x = 95 + 64 * Math.sin(j * 92),
      y = 176 - 156 * Math.abs(Math.sin(j * 253.4)),
      bend = Math.cos(j * 18) * 31
    ctx.fillStyle = hues[j % 3]
    ctx.beginPath()
    ctx.moveTo(x, 192)
    ctx.quadraticCurveTo(x + bend * 0.18 - 7, 96 + y * 0.5, x + bend, y)
    ctx.quadraticCurveTo(x + bend * 0.35 + 6, 96 + y * 0.5, x + 6, 192)
    ctx.fill()
  }
  m.map = texture(ctx)
  m.alphaTest = 0.41
  m.side = T.DoubleSide
  m.roughness = 1
}

export function facade(m: T.MeshStandardMaterial, id: number) {
  const image = canvas(256, 512)
  image.fillStyle = id === 14 ? '#181733' : '#393344'
  image.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 48; j++) {
      const on = Math.sin(i * 513.2 + j * 185 + 0.53 * j * i)
      image.fillStyle = on > 0.72 ? (j % 4 ? '#7ad8ff' : '#ffd5a6') : on < -0.46 ? '#332e57' : '#262445'
      image.fillRect(i * 16 + 2, j * 10.67 + 1, 12, 7)
    }
  m.color.set(0xffffff)
  m.map = texture(image)
  m.emissiveMap = m.map
  m.emissive.setHex(0xa6bed3)
}
