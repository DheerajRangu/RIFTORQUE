import { ruins } from './demolition'
import { lensSettings } from './photo-settings'
import { lampHealth } from './street-response'
import { climate } from './climate'
import { shadowUniforms } from './lighting'
import { compactBody, lens } from './road-lens'
import { live as rescue } from './outbreak-rules'
import { rescueLight, rescueShader } from './rescue-light'
import { blackout, live, patrols, entrance, strikes } from './blackout-rules'
import { expedition } from './league'
import { mobile } from './mobile'
import { director } from './action-camera'
import * as T from 'three'

// Quarter-scale bright pass plus two radii of light scatter, composited in linear space.
export function optics(renderer: T.WebGLRenderer, keyLight: () => T.DirectionalLight) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const hdrSupported = !mobile && renderer.extensions.has('EXT_color_buffer_float')
  const color = new T.WebGLRenderTarget(1, 1, { samples: mobile ? 0 : 2 })
  color.texture.colorSpace = T.SRGBColorSpace
  color.depthTexture = new T.DepthTexture(1, 1)
  color.depthTexture.type = T.UnsignedIntType
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const quad = new T.PlaneGeometry(2, 2),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const lamp = rescueLight()
  const uniforms = {
    viewScale: { value: new T.Vector2() },
    bounceGain: { value: 0 },
    lensSettings: { value: lensSettings },
    shopLights:{value:new T.Vector4()},
    adaptation:{value:1},
    twilight:{value:0},
    cityNight:{value:0},
    ...lamp.uniforms,
    ...shadowUniforms,
    pier: {value:0},
    shaftAmount: { value: 0 },
    headlampBase: { value: new T.Vector3() },
    forwardAxis: { value: new T.Vector3() },
    upAxis: { value: new T.Vector3() },
    rightAxis: { value: new T.Vector3() },
    eyeWorld: { value: new T.Vector3() },
    keyAxis: { value: new T.Vector3() },
    keyRadiance: { value: new T.Color() },
    airTint: { value: new T.Color() },
    lampHealth: { value: lampHealth },
    lampPower: { value: 0 },
    image: { value: color.texture },
    depthMap: { value: color.depthTexture },
    invVP: { value: new T.Matrix4() },
    carPose: { value: new T.Vector4() },
    beams: { value: patrols.map(() => new T.Vector2()) },
    gate: { value: entrance },
    strike: {value:new T.Vector3()},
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
        fragmentShader: `uniform vec4 shopLights; uniform float adaptation,cityNight,twilight; uniform vec3 lensSettings; uniform mat4 invVP; uniform vec2 lampHealth; uniform vec4 carPose; uniform vec2 beams[3]; uniform vec3 strike; uniform float gate; uniform sampler2D image,bright,depthMap;uniform float time,heat;uniform vec2 pixel;uniform float strength,rush,action;varying vec2 st;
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
  const compact = pass(compactBody, lens)
  const finishBody = `
  float z=.09/max(.0000277,1.-texture2D(depthMap,st).r);
  vec2 warped=st+heat*.0014*vec2(sin(st.y*121.+time*6.+st.x*72.),cos(st.x*134.+time*4.))*smoothstep(9.,30.,z);
  vec3 col=texture2D(image,warped).rgb;
  if(lensSettings.z>.01){
    float blur=lensSettings.z*smoothstep(.24,1.08,abs(1.-lensSettings.y/max(.05,z)));
    if(blur>.18){
      vec3 total=col;
      float weights=1.;
      for(int i=0;i<12;i++){
        float a=float(i)*2.4;
        vec2 tap=st+pixel*blur*sqrt((float(i)+1.)/12.)*vec2(cos(a),sin(a));
        float d=.09/max(.0000277,1.-texture2D(depthMap,tap).r);
        float weight=smoothstep(.13,.37,abs(1.-lensSettings.y/d));
        total+=weight*texture2D(image,tap).rgb;
        weights+=weight;
      }
      col=total/weights;
    }
  }
  col=contactLight(col,surfaceDepth(st));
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
  col=printFilm(col+action*streak*vec3(.024,.041,.076));
  col*=1.052-(.45+.54*action)*dot(st-.5,st-.5);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  `
  const composite = pass(finishBody.replace('vec3 col=texture2D(image,warped).rgb;',
    'vec3 col=atmosphere(resolveEdge(warped,texture2D(image,warped).rgb),z);'), lens)
  const nightFilm = pass(
    finishBody.replace('vec3 col=texture2D(image,warped).rgb;', 'vec3 col=nightResolve();'),
    lens + rescueShader,
  )
  // Reconstruct the visible surface, keeping the beam footprints aligned with detection.
  const outage = pass(`
  vec4 world=invVP*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
  vec3 p=world.xyz/world.w;
  vec2 d=p.xz-carPose.xy;
  float f=dot(d,carPose.zw);
  float sideDistance=dot(d,vec2(-carPose.w,carPose.z));
  float lateral=abs(sideDistance);
  float lamp=smoothstep(0.,4.,f)*(1.-smoothstep(21.,66.,f))*
    (1.-smoothstep(1.+.1*f,2.+.28*f,lateral))*(1.-smoothstep(1.,5.,abs(p.y)));
  vec3 c=texture2D(image,st).rgb;
  float nearCar=1.-smoothstep(2.8,5.,length(d));
  vec3 result=c*mix(vec3(.026,.05,.105),vec3(.96),nearCar);
  lamp*=mix(lampHealth.x,lampHealth.y,smoothstep(-1.,1.,sideDistance));
  result+=(c*.9+vec3(.115,.133,.14))*lamp;
  float curb=abs(abs(p.x)-10.7);
  float postZ=20.*floor(p.z/20.+.5);
  float fixture=step(119.,postZ)*step(postZ,841.)*step(16.,abs(postZ-160.*floor(postZ/160.+.5)));
  vec2 fromPost=vec2(curb,p.z-postZ);
  float marker=fixture*(1.-smoothstep(.12,.28,length(fromPost)))*(1.-smoothstep(.13,.2,abs(p.y-1.09)));
  float spill=fixture*(1.-smoothstep(0.,1.,length(fromPost*vec2(.32,.15))))*(1.-smoothstep(.15,1.4,abs(p.y)));
  result+=vec3(1.,.38,.045)*(marker+spill*(.14+.14*c.r));
  // Preserve bright emergency lamps without bringing the storefronts back on.
  float beacon=step(abs(p.x),10.)*step(p.y,2.5)*step(.79,max(c.r,c.b));
  result+=beacon*c*.72;
  float arc=1.-smoothstep(4.,54.,distance(p.xz,strike.xy));
  result+=strike.z*(c*vec3(.32,.5,.82)+arc*(vec3(.09,.15,.27)+c*.64));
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
  return (scene: T.Scene, camera: T.Camera, level: number, day: number, fast: boolean, speed: number, dt: number, vehicle: T.Group, car?: T.Group, cinema=false) => {
    const on = level >= 2
    const dark = live() && !blackout.below && car
    const nightDrive = rescue() && car
    if (!level && !dark && !nightDrive) {
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      return
    }
    // Keep desktop HDR opt-in. Avoid half-float MSAA on drivers which only
    // expose renderable, single-sample float buffers. The resolve still uses FXAA.
    const hdr = hdrSupported && cinema && on && !nightDrive && !dark
    if (hdr !== (color.texture.type === T.HalfFloatType)) {
      color.dispose()
      color.texture.type = hdr ? T.HalfFloatType : T.UnsignedByteType
      color.texture.colorSpace = hdr ? T.LinearSRGBColorSpace : T.SRGBColorSpace
      color.samples = hdr || mobile ? 0 : 2
    }
    renderer.getDrawingBufferSize(size)
    const { x: w, y: h } = size
    if (w !== color.width || h !== color.height) {
      color.setSize(w, h)
      light.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      uniforms.pixel.value.set(1 / w, 1 / h)
    }
    const projection = camera.projectionMatrix.elements
    uniforms.viewScale.value.set(1 / projection[0], 1 / projection[5])
    uniforms.bounceGain.value = !mobile && level >= 3 ? 1 : 0
    uniforms.action.value = director.strength
    const rush = reduce.matches ? 0 : fast ? 1 : .56 * T.MathUtils.smoothstep(Math.abs(speed), 16, 65)
    uniforms.rush.value = T.MathUtils.damp(uniforms.rush.value, rush, 8, dt)
    const p=vehicle.position
    const local = !expedition.map && on && Math.abs(p.x)<140 && Math.abs(p.z)<190 && p.y<70
    const lights = uniforms.shopLights.value
    if(local) lights.set(+!ruins.has('-38:-38'),+!ruins.has('38:-38'),+!ruins.has('-38:38'),+!ruins.has('38:38')).multiplyScalar(1-day)
    else lights.setScalar(0)
    uniforms.twilight.value=expedition.map?0:climate.conditions.value.y*(1-.78*climate.conditions.value.z)*(1-climate.conditions.value.w)
    uniforms.cityNight.value = expedition.map ? 0 : (1-day)*(1-.55*climate.conditions.value.y)
    const targetExposure = on ? 1 + .24*(1-day) - .31*climate.flash.value : 1
    uniforms.adaptation.value = T.MathUtils.damp(uniforms.adaptation.value,targetExposure,2.4,dt)
    uniforms.pier.value=expedition.map || dark || nightDrive ? 0 :
      (1-T.MathUtils.smoothstep(Math.abs(p.x-650),32,110))*(1-T.MathUtils.smoothstep(Math.abs(p.z+183),139,220))
    uniforms.strength.value = 0.245 - day * 0.13 + uniforms.pier.value*(1-day)*.075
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
      const site=strikes[blackout.count-1]
      uniforms.strike.value.set(site?.x??0,site?.z??0,reduce.matches?0:blackout.flash)
      patrols.forEach((p, i) => uniforms.beams.value[i].set(p.jammed ? 5000 : p.x, p.z))
      renderer.setRenderTarget(null)
      renderer.render(outage, cam)
      return
    }
    renderer.setRenderTarget(light)
    renderer.render(down, cam)
    renderer.setRenderTarget(null)
    uniforms.invVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    const frame = vehicle.matrixWorld
    uniforms.headlampBase.value.set(0, .71, 0).applyMatrix4(frame)
    uniforms.forwardAxis.value.setFromMatrixColumn(frame, 2).negate().normalize()
    uniforms.upAxis.value.setFromMatrixColumn(frame, 1).normalize()
    uniforms.rightAxis.value.setFromMatrixColumn(frame, 0).normalize()
    const c = climate.conditions.value
    uniforms.lampPower.value = .11 + .84 * (1 - day)
    uniforms.shaftAmount.value = on && !expedition.map ?
      shadowUniforms.sunStrength.value*(.52 + .48*c.y + c.w) : 0
    const sun = keyLight()
    uniforms.eyeWorld.value.setFromMatrixPosition(camera.matrixWorld)
    uniforms.keyAxis.value.subVectors(sun.position, sun.target.position).normalize()
    // Airless scenes keep a hard solar disc without a haze halo.
    const density = [9, 11].includes(expedition.map) ? 0 : expedition.map === 10 ? .63 : 1
    uniforms.keyRadiance.value.copy(sun.color).multiplyScalar(density * Math.min(4, sun.intensity))
    if (scene.fog) uniforms.airTint.value.copy(scene.fog.color)
    renderer.render(on ? composite : compact, cam)
  }
}
