import { live as rescue } from './outbreak-rules'
import { rescueLight, rescueShader } from './rescue-light'
import { blackout, live, patrols, entrance } from './blackout-rules'
import { expedition } from './league'
import { mobile } from './mobile'
import { director } from './action-camera'
import * as T from 'three'

// Quarter-scale bright pass plus two radii of light scatter, composited in linear space.
export function optics(renderer: T.WebGLRenderer) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const color = new T.WebGLRenderTarget(1, 1, { samples: mobile ? 0 : 2 })
  color.texture.colorSpace = T.SRGBColorSpace
  color.depthTexture = new T.DepthTexture(1, 1)
  color.depthTexture.type = T.UnsignedIntType
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const quad = new T.PlaneGeometry(2, 2),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const lamp = rescueLight()
  const uniforms = {
    ...lamp.uniforms,
    image: { value: color.texture },
    depthMap: { value: color.depthTexture },
    invVP: { value: new T.Matrix4() },
    carPose: { value: new T.Vector4() },
    beams: { value: patrols.map(() => new T.Vector2()) },
    gate: { value: entrance },
    heat: { value: 0 },
    time: { value: 0 },
    bright: { value: light.texture },
    pixel: { value: new T.Vector2() },
    rush: { value: 0 },
    action: { value: 0 },
    strength: { value: 0.37 },
  }
  function pass(body: string, helpers = '') {
    return new T.Mesh(
      quad,
      new T.ShaderMaterial({
        uniforms,
        depthWrite: false,
        depthTest: false,
        vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `uniform mat4 invVP; uniform vec4 carPose; uniform vec2 beams[3]; uniform float gate; uniform sampler2D image,bright,depthMap;uniform float time,heat;uniform vec2 pixel;uniform float strength,rush,action;varying vec2 st;
   vec3 sampleGlow(vec2 uv){
     vec3 c=texture2D(image,uv).rgb;
     return c*smoothstep(.49,.98,max(c.r,max(c.g,c.b)));
   }
   ${helpers}
   void main(){${body}}`,
      }),
    )
  }
  const down = pass(`vec2 q=pixel*1.03;
  gl_FragColor=vec4(.25*(sampleGlow(st+q)+sampleGlow(st-q)+sampleGlow(st+vec2(-q.x,q.y))+sampleGlow(st+vec2(q.x,-q.y))),1.);`)
  const finishBody = `
  float z=.09/max(.0000277,1.-texture2D(depthMap,st).r);
  vec2 warped=st+heat*.0014*vec2(sin(st.y*121.+time*6.+st.x*72.),cos(st.x*134.+time*4.))*smoothstep(9.,30.,z);
  vec3 col=texture2D(image,warped).rgb;
  if(z<90.){
    float occlusion=0.;
    for(int j=0;j<8;j++){
      float a=float(j)*2.4;
      vec2 delta=vec2(cos(a),sin(a))*pixel*(1.8+float(j)*1.17);
      float d=.09/max(.0000277,1.-texture2D(depthMap,st+delta).r);
      float range=(z-d)/(.17+.056*z);
      occlusion+=smoothstep(.05,.48,range)*(1.-smoothstep(.75,1.65,range));
    }
    col*=1.-.053*occlusion;
  }
  vec3 halation=texture2D(bright,st).rgb;
  for(int i=0;i<8;i++){
   float a=float(i)*2.4;
   halation+=texture2D(bright,st+vec2(cos(a),sin(a))*pixel*(3.+float(i)*1.32)).rgb;
  }
  vec2 edge=st-vec2(.5,.54);
  float r=dot(edge,edge);
  if(rush>.01) {
    vec2 ray=edge*r*rush*.052;
    col=mix(col,(texture2D(image,st-ray).rgb+texture2D(image,st-2.*ray).rgb)*.5,smoothstep(.045,.42,r)*.66);
  }
  vec2 flare=vec2(pixel.x*17.,0.);
  vec3 streak=texture2D(bright,st+flare).rgb+texture2D(bright,st-flare).rgb;
  streak+=.44*(texture2D(bright,st+flare*2.6).rgb+texture2D(bright,st-flare*2.6).rgb);
  col+=strength*(halation/9.+streak*vec3(.056,.079,.107));
  float lum=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(lum),col,.945);
  col*=mix(vec3(.94,.985,1.055),vec3(1.06,1.,.96),smoothstep(.04,.67,lum));
  col-=.65*max(col-.82,0.);
  col*=1.052-(.45+.54*action)*dot(st-.5,st-.5);
  col+=action*streak*vec3(.024,.041,.076);
  col=mix(col,(col-.16)*1.08+.16,action);
  col=col*vec3(1.027,1.,.976)+vec3(.001,.002,.004);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  `
  const composite = pass(finishBody)
  const nightFilm = pass(
    finishBody.replace('vec3 col=texture2D(image,warped).rgb;', 'vec3 col=nightResolve();'),
    rescueShader,
  )
  // Reconstruct the visible surface, keeping the beam footprints aligned with detection.
  const outage = pass(`
  vec4 world=invVP*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
  vec3 p=world.xyz/world.w;
  vec2 d=p.xz-carPose.xy;
  float f=dot(d,carPose.zw);
  float lateral=abs(dot(d,vec2(-carPose.w,carPose.z)));
  float lamp=smoothstep(0.,4.,f)*(1.-smoothstep(21.,66.,f))*
    (1.-smoothstep(1.+.1*f,2.+.28*f,lateral))*(1.-smoothstep(1.,5.,abs(p.y)));
  vec3 c=texture2D(image,st).rgb;
  float nearCar=1.-smoothstep(2.8,5.,length(d));
  vec3 result=c*mix(vec3(.026,.05,.105),vec3(.96),nearCar);
  result+=(c*.9+vec3(.115,.133,.14))*lamp;
  if(abs(p.z-gate)<1.&&abs(p.x)<9.)result+=c;
  for(int i=0;i<3;i++){
    float r=distance(p.xz,beams[i]);
    float pool=(1.-smoothstep(10.3,11.,r))*(1.-smoothstep(1.,3.,p.y));
    result+=pool*(c+vec3(.15,.32,.55)) + c*1.45*(1.-smoothstep(10.,12.,r))*step(2.,p.y);
  }
  gl_FragColor=vec4(result,1.);
  #include <colorspace_fragment>
  `)
  const night = pass(
    `gl_FragColor=vec4(nightResolve(),1.);
    #include <colorspace_fragment>
  `,
    '#define HAZE_STEPS 4\n' + rescueShader,
  )
  const size = new T.Vector2()
  return (scene: T.Scene, camera: T.Camera, on: boolean, day: number, fast: boolean, car?: T.Group) => {
    const dark = live() && !blackout.below && car
    const nightDrive = rescue() && car
    if (!on && !dark && !nightDrive) {
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    const { x: w, y: h } = size
    if (w !== color.width || h !== color.height) {
      color.setSize(w, h)
      light.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      uniforms.pixel.value.set(1 / w, 1 / h)
    }
    uniforms.action.value = director.strength
    uniforms.rush.value += ((fast && !reduce.matches ? 1 : 0) - uniforms.rush.value) * 0.18
    uniforms.strength.value = 0.245 - day * 0.13
    uniforms.heat.value = +(expedition.map === 6)
    uniforms.time.value = performance.now() * 0.001
    renderer.setRenderTarget(color)
    renderer.render(scene, camera)
    if (nightDrive) {
      uniforms.invVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      lamp.capture(renderer, scene, camera, nightDrive)
      if (on) {
        renderer.setRenderTarget(light)
        renderer.render(down, cam)
      }
      renderer.setRenderTarget(null)
      renderer.render(on ? nightFilm : night, cam)
      return
    }
    if (dark) {
      uniforms.invVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      const e = dark.matrixWorld.elements
      uniforms.carPose.value.set(e[12], e[14], -e[8], -e[10])
      patrols.forEach((p, i) => uniforms.beams.value[i].set(p.jammed ? 5000 : p.x, p.z))
      renderer.setRenderTarget(null)
      renderer.render(outage, cam)
      return
    }
    renderer.setRenderTarget(light)
    renderer.render(down, cam)
    renderer.setRenderTarget(null)
    renderer.render(composite, cam)
  }
}
