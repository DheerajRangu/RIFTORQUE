import * as T from 'three'
import { climate } from './climate'

// The street and bridge share y=0. Project the silhouettes from the light onto
// this plane without adding a shadow lookup to every glass tower and lamp.
const mask = new T.WebGLRenderTarget(768, 768, { depthBuffer: false })
const lightView = new T.OrthographicCamera(-57, 57, 57, -57, 1, 510)
lightView.layers.set(2)
const silhouette = new T.ShaderMaterial({
  side: T.DoubleSide,
  depthTest: false,
  depthWrite: false,
  vertexShader: `varying float h;
 void main(){
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 #endif
 p=modelMatrix*p;h=p.y;
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
  fragmentShader: `varying float h;void main(){if(h<.045)discard;gl_FragColor=vec4(1.);}`,
})
export const shadowUniforms = {
  shadeMap: { value: mask.texture },
  shadeProjection: { value: new T.Matrix4() },
  sunStrength: { value: 0 },
}
export const shadeShader = `
uniform sampler2D shadeMap;uniform mat4 shadeProjection;uniform float sunStrength;
float roadSun(vec3 p){
 if(sunStrength<.001)return 1.;
 vec2 q=(shadeProjection*vec4(p,1.)).xy;
 float r=max(abs(q.x),abs(q.y));
 if(r>=1.)return 1.;
 vec2 st=.5+.5*q;
 vec2 dx=vec2(.00105,0.);
 float shadow=texture2D(shadeMap,st).r*.32+
  (texture2D(shadeMap,st+dx).r+texture2D(shadeMap,st-dx).r+
   texture2D(shadeMap,st+dx.yx).r+texture2D(shadeMap,st-dx.yx).r)*.17;
 return 1.-shadow*sunStrength*(1.-smoothstep(.73,1.,r));
}`

const probe = new T.WebGLCubeRenderTarget(96, { generateMipmaps: false, minFilter: T.LinearFilter })
export const localPaint = { streetMap: { value: probe.texture }, streetGloss: { value: 0 } }
const eye = new T.CubeCamera(0.44, 3000, probe)
eye.layers.set(3)
const last = new T.Vector3(0, -1000, 0),
  center = new T.Vector3()
let next = 0,
  lastWorld = -1
export function localLight(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  p: T.Vector3,
  sun: T.DirectionalLight,
  film: boolean,
  cockpit: boolean,
  force?: number,
  world = 0,
) {
  const c = climate.conditions.value
  const shade = force ?? (0.64 * c.x + 0.38 * c.y) * (1 - 0.81 * c.z) * (1 - c.w)
  if (world !== lastWorld) {
    lastWorld = world
    last.y = -1000
  }
  shadowUniforms.sunStrength.value = shade
  if (shade > 0.001) {
    center.set(Math.round(p.x), 0, Math.round(p.z))
    lightView.position.copy(sun.position).normalize().multiplyScalar(320).add(center)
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
  // The car is excluded from layer 3. Refresh one face a frame while travelling,
  // and all faces after a teleport so the previous district never shows through.
  localPaint.streetGloss.value = film && !cockpit ? 1 : 0
  if (!film || cockpit) {
    last.y = -1000
    return
  }
  eye.position.copy(p)
  eye.position.y += 1.24
  if (last.distanceToSquared(p) > 50 ** 2) {
    eye.update(renderer, scene)
    next = 0
  } else {
    eye.updateMatrixWorld()
    const side = [0, 1, 4, 5, 2, 3][next]
    renderer.setRenderTarget(probe, side)
    renderer.render(scene, eye.children[side] as T.PerspectiveCamera)
    next = (next + 1) % 6
  }
  last.copy(p)
}
