import * as T from 'three'
import { climate } from './climate'

// A single light-space depth pass serves vehicles, pedestrians and terrain.
// A receiver above a bridge can now remain lit while the street below is dark.
const size = 768
const depth = new T.DepthTexture(size,size,T.UnsignedIntType)
depth.compareFunction = T.LessEqualCompare
depth.minFilter = depth.magFilter = T.LinearFilter
const mask = new T.WebGLRenderTarget(size,size,{depthTexture:depth})
// A cold night or Low preset can skip every shadow pass. WebGL still validates
// the comparison sampler even when roadSun exits without sampling it.
export function prepareShadowMap(renderer:T.WebGLRenderer) {
  renderer.initRenderTarget(mask)
}
const lightView = new T.OrthographicCamera(-57, 57, 57, -57, 1, 510)
lightView.layers.set(2)
export const treeMask = { value: null as T.Texture | null }
const silhouette = new T.ShaderMaterial({
  uniforms: { treeMask, windTime: climate.windTime, conditions: climate.conditions },
  side: T.DoubleSide,
  colorWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: 1.6,
  polygonOffsetUnits: 2,
  vertexShader: `varying float h;
 attribute vec2 leafUV; varying vec2 twig;
 uniform float windTime; uniform vec4 conditions;
 void main(){
 vec4 p=vec4(position,1.);
 twig=leafUV;
 #ifdef USE_INSTANCING
 if(leafUV.x>0.){
  float phase=dot(instanceMatrix[3].xz,vec2(.263,.144));
  float bend=pow(clamp(position.y+.5,0.,1.),2.);
  p.x+=bend*(.014+.031*conditions.z)*(sin(windTime*1.34+phase)+.32*sin(3.57*windTime+position.y*9.));
 }
 p=instanceMatrix*p;
 #endif
 p=modelMatrix*p;h=p.y;
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
  fragmentShader: `varying float h;varying vec2 twig;uniform sampler2D treeMask;
 void main(){
   if(h<.045)discard;
   if(twig.x>0. && texture2D(treeMask,twig).a<.37)discard;
   gl_FragColor=vec4(1.);
 }`,
})
// Solid geometry has no leaf coordinates and must always write depth.
Object.assign(silhouette.defaultAttributeValues, { leafUV: [0, 0] })
export const shadowUniforms = {
  shadeMap: { value: depth },
  shadeProjection: { value: new T.Matrix4() },
  sunStrength: { value: 0 },
}
export const shadeShader = `
uniform highp sampler2DShadow shadeMap;
uniform mat4 shadeProjection;
uniform float sunStrength;
float roadSun(vec3 p){
 if(sunStrength<.001)return 1.;
 vec3 q=(shadeProjection*vec4(p,1.)).xyz;
 float r=max(abs(q.x),abs(q.y));
 if(r>=1. || abs(q.z)>=1.)return 1.;
 vec3 st=.5+.5*q;
 st.z-=.00017;
 vec3 dx=vec3(.00068,.00032,0.);
 vec3 dy=vec3(-dx.y,dx.x,0.);
 float visibility=.25*(texture(shadeMap,st+dx)+texture(shadeMap,st-dx)
                      +texture(shadeMap,st+dy)+texture(shadeMap,st-dy));
 return 1.-(1.-visibility)*sunStrength*(1.-smoothstep(.73,1.,r));
}
`

// Shade direct illumination separately to retain sky fill and reflections.
export function receivesSun(m:T.MeshStandardMaterial){
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shadowUniforms)
    shader.fragmentShader=shadeShader+shader.fragmentShader.replace(
      '#include <lights_fragment_end>',`#include <lights_fragment_end>
      vec3 receiver=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float exposureAtPoint=roadSun(receiver);
      reflectedLight.directDiffuse*=exposureAtPoint;
      reflectedLight.directSpecular*=exposureAtPoint;`)
  }
}

const probe = new T.WebGLCubeRenderTarget(96, { generateMipmaps: false, minFilter: T.LinearFilter })
export const localPaint = { probeOrigin:{value:new T.Vector3()}, streetMap: { value: probe.texture }, streetGloss: { value: 0 } }
const eye = new T.CubeCamera(0.44, 3000, probe)
eye.layers.set(3)
const axisX = new T.Vector3(), axisY = new T.Vector3(), axisZ = new T.Vector3()
const last = new T.Vector3(0, -1000, 0),
  center = new T.Vector3()
const sides = [4, 5, 0, 1, 2, 3]
let tick = 0, next = 0,
  lastWorld = -1
export function resetProbe() {
  tick = next = 0
  last.y = -1000
  localPaint.streetGloss.value = 0
}
export function localLight(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  p: T.Vector3,
  sun: T.DirectionalLight,
  level: number,
  cockpit: boolean,
  force?: number,
  world = 0,
) {
  const c = climate.conditions.value
  const shade = force ?? (0.72 * c.x + 0.48 * c.y) * (1 - 0.88 * c.z) * (1 - c.w)
    * T.MathUtils.smoothstep(sun.position.y, -.1, 3.8)
  if (world !== lastWorld) {
    lastWorld = world
    last.y = -1000
  }
  shadowUniforms.sunStrength.value = shade
  if (shade > 0.001) {
    // Snap the projection in light space, so sub-metre camera travel
    // does not drag the depth texels over a stationary shadow.
    axisZ.copy(sun.position).normalize()
    axisX.crossVectors(lightView.up,axisZ).normalize()
    axisY.crossVectors(axisZ,axisX)
    const texel = (lightView.right-lightView.left)/size
    const u=p.dot(axisX), v=p.dot(axisY)
    center.copy(p)
      .addScaledVector(axisX,Math.round(u/texel)*texel-u)
      .addScaledVector(axisY,Math.round(v/texel)*texel-v)
    lightView.position.copy(center).addScaledVector(axisZ,320)
    lightView.lookAt(center)
    lightView.updateMatrixWorld()
    shadowUniforms.shadeProjection.value.multiplyMatrices(
      lightView.projectionMatrix,
      lightView.matrixWorldInverse,
    )
    const previous = renderer.getRenderTarget()
    scene.overrideMaterial = silhouette
    renderer.setRenderTarget(mask)
    renderer.render(scene, lightView)
    scene.overrideMaterial = null
    renderer.setRenderTarget(previous)
  }
  // Populate one face at a time even after fast travel. Never sample an
  // incomplete cubemap, and leave the previous framebuffer intact.
  if (!level || cockpit) {
    localPaint.streetGloss.value = 0
    last.y = -1000
    return
  }
  if (last.distanceToSquared(p) > 2500) {
    tick = next = 0
    localPaint.streetGloss.value = 0
  }
  if (next >= 6) {
    localPaint.streetGloss.value = Math.min(1, localPaint.streetGloss.value + .125)
    if (level === 1 && ++tick % 3 !== 0) return
  }
  if (eye.coordinateSystem !== renderer.coordinateSystem) {
    eye.coordinateSystem = renderer.coordinateSystem
    eye.updateCoordinateSystem()
  }
  eye.position.copy(p)
  eye.position.y += 1.24
  localPaint.probeOrigin.value.copy(eye.position)
  eye.updateMatrixWorld()
  const side = sides[next++ % 6]
  const previous = renderer.getRenderTarget()
  renderer.setRenderTarget(probe, side)
  renderer.render(scene, eye.children[side] as T.PerspectiveCamera)
  renderer.setRenderTarget(previous)
  last.copy(p)
}
