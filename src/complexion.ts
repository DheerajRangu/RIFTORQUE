import * as T from 'three'
import facesUrl from './complexions.webp?inline'
import { receivesSun } from './lighting'

// Landmark coordinates in each 512px atlas cell. Register each face to the
// eye sockets, alar crease and lip seam of the mesh, independently of pose.
export const people = [
  { x: 262, eyes: 153, span: 106, nose: 311, lips: 405, skin: 0xd8a68a, jaw: -0.08, hair: 0x382423 },
  { x: 260, eyes: 141, span: 106, nose: 296, lips: 394, skin: 0xcd9878, jaw: 0.085, hair: 0x291f1d },
  { x: 261, eyes: 146, span: 104, nose: 306, lips: 405, skin: 0xcea083, jaw: -0.01, hair: 0x635454 },
  { x: 265, eyes: 140, span: 111, nose: 279, lips: 378, skin: 0xb98465, jaw: 0.05, hair: 0x30211c },
  { x: 258, eyes: 156, span: 114, nose: 281, lips: 388, skin: 0x87513b, jaw: -0.04, hair: 0x291c1b },
  { x: 262, eyes: 140, span: 113, nose: 285, lips: 387, skin: 0xd6a08b, jaw: 0.11, hair: 0xa59b93 },
]
export const skinAtlas = new T.TextureLoader().load(facesUrl)
skinAtlas.colorSpace = T.SRGBColorSpace
skinAtlas.anisotropy = 4

export function portraitBatch(geometry: T.BufferGeometry, capacity: number) {
  const landmarks = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  const expression = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  geometry.setAttribute('landmarks', landmarks)
  geometry.setAttribute('expression', expression)
  const mat = new T.MeshStandardMaterial({ roughness: 0.72, vertexColors: true })
  receivesSun(mat)
  const sun = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    sun.call(mat, s, r)
    s.uniforms.skinAtlas = { value: skinAtlas }
    s.vertexShader =
      `
 attribute vec4 landmarks;
 attribute vec4 expression;
 varying vec4 skinUV;
 varying vec4 eyelids;
 ` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 vec3 mm=position*1000.;
 float jaw=1.-smoothstep(-95.,-19.,mm.y);
 transformed.x*=1.+jaw*expression.z;
 float index=expression.x;
 float x=mm.x;
 float y=mm.y;
 float nose=landmarks.w;
 float lid=landmarks.y;
 float u=landmarks.x+x*landmarks.z/32.;
 u-=sign(x)*max(0.,abs(x)-46.)*.63;
 float v=lid+(7.-y)*(nose-lid)/44.;
 if(y< -37.)v=nose+(-37.-y)*(expression.y-nose)/26.;
 if(y< -63.)v=expression.y+(-63.-y)*2.46;
 // Blend into ear/temple skin before the atlas border. The jawline
 // narrows towards the chin so no background texels cross the silhouette.
 float rim=abs(x)+max(0.,-y-48.)*.31;
 float blend=smoothstep(19.,47.,mm.z)*(1.-smoothstep(52.,70.,rim));
 blend*=smoothstep(-108.,-92.,y)*(1.-smoothstep(34.,55.,y));
 skinUV=vec4(clamp(vec2(u,v),vec2(30.,11.),vec2(482.,499.)),blend,index);
 eyelids=vec4(x,y-7.,expression.w,lid);
 `,
      )
    s.fragmentShader =
      `
 uniform sampler2D skinAtlas;
 varying vec4 skinUV;
 varying vec4 eyelids;
 ` +
      s.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 float id=skinUV.w;
 vec2 atlas=vec2(mod(floor(id+.5),3.),floor((id+.5)/3.));
 vec2 px=skinUV.xy;
 vec2 eye=vec2(abs(eyelids.x)-32.,eyelids.y);
 float mask=(1.-smoothstep(.74,1.2,length(eye/vec2(17.,8.))))*skinUV.z;
 float blink=eyelids.z*mask;
 // Sample the upper eyelid above the lashes during a blink.
 vec2 lidPx=vec2(px.x,eyelids.w-29.-eye.y*.42);
 vec2 st=(atlas+px/512.)/vec2(3.,2.);
 vec3 albedo=texture2D(skinAtlas,vec2(st.x,1.-st.y)).rgb;
 if(blink>.002){
   vec2 lt=(atlas+lidPx/512.)/vec2(3.,2.);
   vec3 closed=texture2D(skinAtlas,vec2(lt.x,1.-lt.y)).rgb;
   closed*=1.-.63*exp(-pow(abs(eye.y+2.-eye.x*eye.x*.011),2.));
   albedo=mix(albedo,closed,blink);
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,albedo*vec3(1.03,1.,.98),skinUV.z);
 `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 roughnessFactor-=.125*mask*(1.-blink)*skinUV.z;`,
        )
  }
  const mesh = new T.InstancedMesh(geometry, mat, capacity)
  function assign(slot: number, index: number, blink: number) {
    const p = people[index]
    landmarks.setXYZW(slot, p.x, p.eyes, p.span, p.nose)
    expression.setXYZW(slot, index, p.lips, p.jaw, blink)
  }
  function upload() {
    if (!mesh.count) return
    for (const stream of [landmarks, expression]) {
      stream.clearUpdateRanges()
      stream.addUpdateRange(0, mesh.count * 4)
      stream.needsUpdate = true
    }
  }
  return { mesh, assign, upload }
}
