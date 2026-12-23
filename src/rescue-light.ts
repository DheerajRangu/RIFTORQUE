import * as T from 'three'
import { run } from './outbreak-rules'

// The high beams share a single depth atlas from the nose of the vehicle.
// Only opaque actors and wrecks participate. The road receives light in screen space.
export function rescueLight() {
  const eye = new T.PerspectiveCamera(54, 2, 0.42, 68)
  eye.layers.set(7)
  const atlas = new T.WebGLRenderTarget(512, 256, { depthTexture: new T.DepthTexture(512, 256) })
  const depth = new T.MeshDepthMaterial({ colorWrite: false, side: T.DoubleSide })
  const uniforms = {
    lampMatrix: { value: new T.Matrix4() },
    lampDepth: { value: atlas.depthTexture },
    lampOrigin: { value: new T.Vector3() },
    eyeOrigin: { value: new T.Vector3() },
    strike: { value: new T.Vector4() },
  }
  const direction = new T.Vector3()
  function capture(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, car: T.Group) {
    const m = car.matrixWorld.elements
    direction.set(-m[8], 0, -m[10]).normalize()
    eye.position.copy(car.position).addScaledVector(direction, 2.09)
    eye.position.y += 0.85
    eye.lookAt(eye.position.x + direction.x, eye.position.y + 0.032, eye.position.z + direction.z)
    eye.updateMatrixWorld()
    uniforms.lampMatrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    uniforms.lampOrigin.value.copy(eye.position)
    uniforms.eyeOrigin.value.copy(camera.position)
    uniforms.strike.value.set(run.hitX, run.hitY, run.hitZ, run.flash * 5)
    const saved = scene.overrideMaterial
    scene.overrideMaterial = depth
    renderer.setRenderTarget(atlas)
    renderer.render(scene, eye)
    scene.overrideMaterial = saved
  }
  return { uniforms, capture }
}

export const rescueShader = /* glsl */ `
#ifndef HAZE_STEPS
#define HAZE_STEPS 7
#endif
uniform mat4 lampMatrix;
uniform sampler2D lampDepth;
uniform vec3 lampOrigin,eyeOrigin;
uniform vec4 strike;
float shaft(vec3 p){
 vec4 q=lampMatrix*vec4(p,1.);
 if(q.w<.45||q.w>65.)return 0.;
 vec3 uv=q.xyz/q.w*.5+.5;
 vec2 cone=(uv.xy-.5)*vec2(2.15,3.1);
 cone.x=abs(cone.x)-.82/q.w;
 cone.y*=cone.y>0.?1.55:1.;
 float energy=(1.-smoothstep(.08,.95,length(cone)))*(1.-smoothstep(22.,65.,q.w));
 if(energy<=0.||uv.x<0.||uv.x>1.)return 0.;
 float depth=texture2D(lampDepth,uv.xy).r;
 return energy*smoothstep(-.00036,.00004,depth-uv.z+.018/(q.w*q.w));
}
vec3 nightResolve(){
 vec4 world=invVP*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
 vec3 p=world.xyz/world.w;
 vec3 ray=p-eyeOrigin;
 float dist=length(ray);
 vec3 c=texture2D(image,st).rgb;
 // Filter high contrast edges without softening the road grain.
 vec3 n=texture2D(image,st+vec2(0.,pixel.y)).rgb;
 vec3 s=texture2D(image,st-vec2(0.,pixel.y)).rgb;
 vec3 e=texture2D(image,st+vec2(pixel.x,0.)).rgb;
 vec3 w=texture2D(image,st-vec2(pixel.x,0.)).rgb;
 vec3 l=vec3(.25,.6,.15);
 vec2 grad=vec2(dot(e-w,l),dot(n-s,l));
 float edge=length(grad);
 if(edge>.06){
  vec2 tap=vec2(grad.y,-grad.x)/edge*pixel*.77;
  c=mix(c,.5*(texture2D(image,st+tap).rgb+texture2D(image,st-tap).rgb),.67);
 }
 vec3 spill= max(vec3(0.),(n+s+e+w)*.25-.35);
 float r=length(p-lampOrigin);
 vec3 white=vec3(.81,.91,1.);
 float direct=shaft(p);
 c+=white*direct*(c*1.55+.027)/(1.+.0016*r*r);
 float mist=0.;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec3 stepRay=ray/max(dist,.01)*min(dist,44.)/float(HAZE_STEPS);
 for(int i=0;i<HAZE_STEPS;i++){
  vec3 at=eyeOrigin+stepRay*(float(i)+jitter);
  mist+=shaft(at)*exp(-.28*abs(at.y-1.1));
 }
 c+=white*mist*length(stepRay)*.0024;
 float fall=length(p-strike.xyz);
 c+=strike.w*vec3(1.,.61,.25)*(c+.14)*exp(-.29*fall);
 // Extinction in low-lying spray. Leave the upper skyline clear.
 float fog=(1.-exp(-max(0.,dist-9.)*.009))*exp(-max(0.,p.y-3.)*.075);
 c=mix(c,vec3(.096,.136,.181),fog*.79);
 c+=spill*.21;
 c*=vec3(.99,1.02,1.04);
 c*=1.12-.66*dot(st-.5,st-.5);
 return c/(1.+max(c-.58,0.)*.65);
}
`
