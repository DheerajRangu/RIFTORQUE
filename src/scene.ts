import {trafficLighting,fleetShader} from './traffic-lighting'
import { stage, yieldStartup } from './startup'
import { showcase } from './kasumi-showcase'
import { fallenPetals, rainSurface } from './rain-surface'
import { lampHealth, strobes } from './street-response'
import { deckAt, linkSlope } from './sky-link'
import { cityExtinction, solarDirection } from './solar'
import { stationCut } from './kasumi-station'
import { crowd } from './crowd'
import { rearView } from './rear-view'
import { wear } from './road-wear'
import { live as rescueLive } from './outbreak-rules'
import { aerosols } from './aerosols'
import { roadLight } from './verges'
import { elevation, slope } from './grades.ts'
import { pavement, strata } from './field'
import { skinAtlas } from './complexion'
import { ridge, onRidge, onPad, onRunway, pad } from './metro-map'
import { roadGuide } from './road-guide'
import { streetscape } from './streetscape'
import { vaultView } from './vault-view'
import { basin, basinView } from './ember'
import { landmarks } from './landmarks'
import { realmSky, skyStep } from './realm-sky'
import { themeFor } from './realms'
import { expedition as trip } from './league'
import { park, updateGate, detailRange } from './outlands'
import { mobile, pixelBudget } from './mobile'
import { mirage } from './mirage'
import { pivot, stunt } from './stunts'
import { prepareShadowMap, localLight, shadowUniforms, shadeShader } from './lighting'
import { cloudShader, cloudVolume } from './atmosphere'
import { petals } from './greenery'
import { kasumi } from './kasumi'
import { optics } from './optics'
import { lacquer } from './finishes'
import { bay, panorama } from './bay'
import { climate, skyShader } from './climate'
import { precipitation } from './rain'
import * as T from 'three'
import { canvas, car, texture } from './car'
import { kestrel, batch } from './vehicle'
import skyUrl from './skyline.webp?inline'
import { towersMap, surfacesReady } from './surfaces'
import { city } from './city'
export const renderer = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' })
prepareShadowMap(renderer)
renderer.domElement.addEventListener("webglcontextrestored", () => prepareShadowMap(renderer))
document.body.appendChild(renderer.domElement)
const finish = optics(renderer, () => sun)
export const quality = {
  level: mobile ? 1 : 2,
  cinema: false,
  get film() {
    return this.level >= 2
  },
  set film(v: boolean) {
    this.level = v ? 2 : 1
  },
}

export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 0.09, 3250)
// All city passes use the same transforms. Update once after animation,
// before shadow, reflection and main views share this frame.
scene.matrixWorldAutoUpdate = false
function prepareViews() {
  pedestrians.portraits(cam.position)
  dome.position.copy(cam.position)
  scene.updateMatrixWorld()
}
cam.layers.enable(1)
const mirror = new T.PerspectiveCamera(),
  target = new T.WebGLRenderTarget(1, 1)
const reflectionHDR = !mobile && renderer.extensions.has('EXT_color_buffer_float')
const filteredMirror = { value: 0 }
function reflectPavement(height: number, layer: number) {
  // Copy the projection only. Cloning the whole camera hierarchy every
  // frame would also duplicate anything attached to the cockpit.
  mirror.projectionMatrix.copy(cam.projectionMatrix)
  mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
  mirror.near = cam.near
  mirror.far = cam.far
  mirror.layers.set(layer)
  mirror.position.copy(cam.position)
  mirror.position.y = 2 * height - cam.position.y
  // Reflect the view and local Y together to keep the banking angle
  // after the shader flips the vertical coordinate.
  const q = cam.quaternion
  mirror.quaternion.set(-q.x, q.y, -q.z, q.w)
  renderer.setRenderTarget(target)
  renderer.render(scene, mirror)
  renderer.setRenderTarget(null)
}
export const player = kestrel()
scene.add(player.root)
player.root.traverse((o) => {
  if (o instanceof T.Mesh) o.layers.enable(2)
})
lacquer(player.paint)
lacquer(player.wingPaint)
lacquer(player.windowMat, true)
const reflectionMap = towersMap.clone()
reflectionMap.colorSpace = T.SRGBColorSpace
reflectionMap.mapping = T.EquirectangularReflectionMapping
scene.environment = reflectionMap
// Use the active scene probe on the player, including the coastal panorama.
player.paint.envMap = null
scene.environmentIntensity = 2.6
const pano = new T.TextureLoader().load(skyUrl)
pano.colorSpace = T.SRGBColorSpace
const rim = new T.DirectionalLight('#7ae7ff', 3.1)
rim.position.set(-5, 3, -4)
const rear = new T.PointLight('#ff0526', 2.35, 4)
rear.position.set(0, 0.46, 2.65)
player.root.add(rear)
const chassis = new T.Group()
chassis.add(...player.root.children.slice())
chassis.position.y = -0.68
pivot.position.y = 0.68
pivot.add(chassis)
player.root.add(pivot)
scene.add(rim)
// The asphalt shader stops at the curb. A small contact patch follows the
// wheels onto raised paving, including the recessed shop floor.
const patch = canvas(96, 160)
patch.filter = 'blur(6px)'
patch.fillStyle = '#000'
patch.beginPath()
patch.roundRect(17, 17, 62, 126, 15)
patch.fill()
patch.filter = 'none'
for (const x of [20, 76])
  for (const y of [38, 122]) {
    const contact = patch.createRadialGradient(x, y, 1, x, y, 11)
    contact.addColorStop(0, '#000')
    contact.addColorStop(1, '#0000')
    patch.fillStyle = contact
    patch.fillRect(x - 11, y - 11, 22, 22)
  }
const uphill = new T.Vector3(0, 0, 1)
const pavingShadow = new T.Mesh(
  new T.PlaneGeometry(3.25, 5.65),
  new T.MeshBasicMaterial({
    map: texture(patch),
    transparent: true,
    depthWrite: false,
    color: '#080a14',
  }),
)
pavingShadow.rotation.order = 'YXZ'
pavingShadow.rotation.x = -Math.PI / 2
scene.add(pavingShadow)

const amber = new T.Color('#ffb264'), eveningSun = new T.Color('#ffbc80')
const overcast = new T.Color('#bed1e5')
const sun = new T.DirectionalLight('#ffe8db', 2.1),
  fill = new T.HemisphereLight('#dae6ff', '#a37795', 1.6)
sun.position.set(8, 14, 9)
scene.add(sun, fill)
realmSky.layers.enable(3)
realmSky.layers.enable(5)
for (const lamp of [sun, rim, fill]) lamp.layers.enable(5)
const fog = new T.FogExp2('#665582', 0.005)
scene.fog = fog
const day = { value: 0 }
export const worldTime = { value: 0 }
const clock = worldTime,
  wet = climate.wetness
const coastMix = { value: 1 }
const dustVeil = { value: 0 }
const polar = { value: 0 }
const cinematic = { value: 1 }
const sakura = petals(scene)
const litter = fallenPetals(scene)
const haze = aerosols(scene)
const dome = new T.Mesh(
  new T.SphereGeometry(2920, 32, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      volumeNoise: { value: cloudVolume() },
      cinematic,
      polar,
      dustVeil,
      ...climate,
      day,
      pano: { value: pano },
      coastMix,
      skyBay: { value: panorama },
    },
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;uniform float day,polar,dustVeil;uniform sampler2D pano,skyBay;uniform float coastMix;
 ${skyShader}
 ${cloudShader}
 void main(){
 vec3 d=normalize(dir);
 float u=skyStrip(skyPhase(d,.54,1./2.7));
 vec3 sky=texture2D(pano,vec2(u,.118+asin(clamp(d.y,-1.,1.))*.94)).rgb;
 vec3 oceanSky=weatherSky(d,baySky(skyBay,d));
 float skyline=(1.-coastMix)*(1.-smoothstep(.03,.21,d.y))*(1.-conditions.x*.87)*(1.-conditions.w);
 vec3 col=mix(oceanSky,sky,skyline*(.88-.57*conditions.y));
 float horizon=(1.-smoothstep(.005,.18+.58*conditions.w+.19*conditions.z,d.y))*smoothstep(.0014,.0046,cityDensity);
 col=mix(col,airColor,horizon);
 if(polar>.5){
   float a=d.x+.52*d.z;
   float ribbon=d.y-.205-.05*sin(a*7.+windTime*.21)-.037*cos(d.z*12.+a*9.-windTime*.3);
   float folds=.45+.55*vapour(vec3(a*83.+windTime,1.8*d.y,windTime*.19));
   vec3 aurora=mix(vec3(.02,.76,.47),vec3(.25,.13,.54),smoothstep(.0,.19,ribbon));
   col*=vec3(.23,.37,.62);
   col+=aurora*folds*exp(-abs(ribbon)*7.)*smoothstep(-.03,.02,ribbon);
 }
 col=mix(col,vec3(.86,.47,.23),dustVeil*(1.-smoothstep(.0,.76,d.y)));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  }),
)
scene.add(dome, realmSky)
for (const o of [dome, rim, fill, sun]) o.layers.enable(3)
const c = canvas(512, 512),
  pixels = c.createImageData(512, 512)
for (let i = 0; i < pixels.data.length; i += 4) {
  pixels.data[i] = Math.random() * 255
  pixels.data[i + 3] = 255
}
c.putImageData(pixels, 0, 0)
const grain = new T.CanvasTexture(c.canvas)
grain.wrapS = grain.wrapT = T.RepeatWrapping
grain.anisotropy = 4
const wakes=Array.from({length:8},()=>new T.Vector4(0,0,-1,0))
let wakeIndex=0,wakeTime=0
const kasumiAssets = showcase(scene)
const road = new T.Mesh(
  new T.PlaneGeometry(2752, 4200),
  new T.ShaderMaterial({
    uniforms: {
      ...climate,
      cinematic, ...trafficLighting, ...shadowUniforms,wakes:{value:wakes},
      ...kasumiAssets.uniforms,
      rainTile: { value: rainSurface() },
      pavement: { value: pavement },
      wearMap: { value: wear },
      coastMix,
      mirror: { value: target.texture }, filteredMirror,
      grain: { value: grain },
      lampHealth: { value: lampHealth },
      strobes: { value: strobes },
      car: { value: player.root.position },
      yaw: { value: 0 },
      wet,
      day,
      clock,
      boost: { value: 0 },
      braking: { value: 0 },
    },
    vertexShader: `varying vec2 coord; varying vec3 p;varying vec4 screen;
 void main(){coord=uv;p=(modelMatrix*vec4(position,1.)).xyz;screen=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=screen;}`,
    fragmentShader: `varying vec2 coord; varying vec3 p; varying vec4 screen;
 uniform vec3 solarAxis;uniform float cityDensity,cinematic,filteredMirror;
 ${fleetShader}
 uniform sampler2D scan,scanNormal;uniform float scanned;uniform vec4 wakes[8];uniform float flash,precipitation,waterLevel,reflections;uniform vec3 airColor;uniform vec4 conditions;uniform float coastMix;uniform sampler2D rainTile,pavement,mirror,grain,wearMap; uniform vec2 lampHealth; uniform vec4 strobes[2]; uniform vec3 car; uniform float yaw,wet,day,clock,boost,braking;
 ${shadeShader}
 ${stationCut}
 float noise(vec2 v){return texture2D(grain,v).r-.5;}
 float band(float x,float w){float aa=max(.004,fwidth(x)*.65);return 1.-smoothstep(w-aa,w+aa,abs(x));}
 void main(){
 vec2 v=p.xz;
 #ifndef HIGHWAY
 if(stairwell(v))discard;
 #endif
 vec2 g=abs(mod(v+80.,160.)-80.);
 float x=min(g.x,g.y),z=max(g.x,g.y);
 #ifdef HIGHWAY
 x=abs(coord.x);z=coord.y;
 #endif
 float dist=distance(cameraPosition,p);
 float asphalt=noise(v*.092)+noise(v*.24)*.5;
 vec3 gravel=texture2D(pavement,v*.0625).rgb;
 float pool=noise(v*.003)+.55*noise(v*.009);
 float basin=pool+.31*noise(v*.00062)-.24*(gravel.r-.5)+.115*asphalt;
 float drainage=clamp(.42+.38*sin(p.x*.72+p.z*.14)+.32*sin(p.z*.71-p.x*.26),0.,1.);
 vec4 aggregate=texture2D(rainTile,v*.25);
 #ifndef HIGHWAY
 // Fade the three metre scan with distance while retaining procedural
 // drainage, lane paint, tyre wear and dynamic planar reflection.
 if(scanned>.5){
   float weight=1.-smoothstep(24.,64.,dist);
   vec2 st=v/3.;
   vec3 sampleRoad=texture2D(scan,st).rgb;
   vec2 tangent=texture2D(scanNormal,st).rg-.5;
   // Blend the scan with a wider aggregate pattern to break up repetition.
   gravel=mix(gravel,vec3(sampleRoad.r*1.4)*(.86+.28*gravel.r),weight*.89);
   aggregate=mix(aggregate,vec4(.5+tangent*1.85,sampleRoad.g*.79,sampleRoad.b),weight);
 }
 #endif
 float pores=aggregate.b-.42;
 float puddle=smoothstep(.013,.237,basin+drainage*.052-.09*pores)*waterLevel*wet*reflections;
 // Water runs along the gutter towards the nearest 18 m drain. The
 // raised crown and polished wheel tracks interrupt the puddle boundary.
 float runoff=0.,flow=0.,channel=0.;
 #ifndef HIGHWAY
 float closeRoad=1.-smoothstep(26.,63.,dist);
 float approach=smoothstep(14.,16.,z)*closeRoad;
 float scoured=band(abs(mod(x,5.)-2.5)-.895,.182);
 float gutterEdge=10.24+.085*asphalt+.12*pool;
 channel=smoothstep(10.13,10.19,x)*approach;
 float toGrate=abs(mod(z-17.,18.)-9.);
 runoff=smoothstep(gutterEdge-.06,gutterEdge+.17,x)*approach*wet*reflections;
 if(runoff>.01){
   flow=sin(19.*toGrate+clock*4.7+asphalt*3.5+pool*2.)*precipitation*runoff;
 }
 puddle=max(puddle*(1.-.38*scoured*approach),runoff*(.29+.67*waterLevel+.065*flow));
 #endif
 float gloss=clamp(.245+puddle*.55+asphalt*.18-pores*.19,.12,.87);
 float rings=0.;
 vec2 waveNormal=vec2(0.);
 if(dist<22. && precipitation>.06){
   // A short impact crown followed by two travelling wave fronts. Derive
   // the reflected ray offset from their signed radial slope.
   vec2 cell=mat2(.93,.37,-.37,.93)*v*3.15;
   vec3 hash=fract(floor(cell).xyx*vec3(.1031,.103,.0973));
   hash+=dot(hash,hash.yzx+33.33);
   vec3 randomDrop=fract((hash.xxy+hash.yzz)*hash.zyx);
   float age=fract(clock*(1.4+randomDrop.z)+randomDrop.x);
   vec2 offset=fract(cell)-.32-.36*randomDrop.xy;
   float radius=length(offset);
   float edge=radius-age*.29;
   float energy=(1.-age)*precipitation*(.15*wet+.85*puddle)
     *step(.82-.61*precipitation,randomDrop.z)*(1.-smoothstep(6.,22.,dist));
   float ring=(1.-smoothstep(.005,.044,abs(edge)))+.46*(1.-smoothstep(.0,.038,abs(edge+.078)));
   rings=energy*(.7*ring+1.35*(1.-smoothstep(.0,.07,radius))*(1.-smoothstep(.0,.14,age)));
   waveNormal=energy*ring*offset/max(.018,radius)*clamp(edge*50.,-1.,1.);
 }
 if(dist<19.&&puddle>.03){
   for(int i=0;i<8;i++){
    vec4 wake=wakes[i];
    float age=clock-wake.z;
    if(age>=0.&&age<.56)rings+=wake.w*puddle*(1.-smoothstep(.01,.11,abs(length(v-wake.xy)-age*2.7)))*(1.-age/.56);
   }
 }
 vec2 uv=screen.xy/screen.w*.5+.5;
 uv.y=1.-uv.y;
 float n=noise(v*vec2(.11,.023))*.55+noise(v*.01)*.6+asphalt*.9;
 // Rough aggregate spreads highlights vertically. Standing water resolves
 // the mirrored image except for expanding raindrop rings.
 float rough=1.-smoothstep(.08,.81,puddle);
 // Tyres push water out of the wheel paths, leaving an uneven clear film.
 float trackWater=1.-smoothstep(.19,.44,abs(abs(mod(x,5.)-2.5)-.87));
 rough=clamp(rough*(1.-wet*.16*trackWater)+pores*.42,.015,1.);
 float scanWeight=0.;
 #ifndef HIGHWAY
 scanWeight=scanned*(1.-smoothstep(24.,64.,dist));
 #endif
 vec2 slope=(aggregate.rg-.5)*rough*(1.-.39*scanWeight);
 n*=1.-.36*scanWeight;
 uv+=slope*vec2(.024,.127)*wet*(1.-.68*puddle)*(1.-smoothstep(9.,45.,dist));
 gloss*=.84+.28*aggregate.a;
 uv+=waveNormal*vec2(.014,.042);
 uv.y+=n*(.003+.029*rough)+rings*.008+.003*flow;
 uv.x+=asphalt*(.002+.011*rough);
 vec2 smear=vec2(.001,.033)*(.08+.92*rough);
 uv=clamp(uv,smear,1.-smear);
 // Sample the reflected scene along the rough surface's elongated
 // specular lobe. Keep bright signs sharp in deeper pools.
 // Filter in linear light; grazing views stretch the specular footprint
 // along the surface. Increase the cone width with distance and roughness.
 vec3 refl=vec3(0.);
 if(reflections>.0 && abs(car.y-p.y)<20.){
   if(filteredMirror>.5){
     float lod=rough*(0.68+1.42*smoothstep(3.,43.,dist));
     vec2 axis=smear*(.64+.41*wet);
     vec3 core=textureLod(mirror,uv,lod).rgb;
     vec3 mid=textureLod(mirror,uv+axis,lod+.56).rgb+textureLod(mirror,uv-axis,lod+.56).rgb;
     vec3 farLobe=textureLod(mirror,uv+axis*2.4,lod+1.3).rgb+textureLod(mirror,uv-axis*2.4,lod+1.3).rgb;
     refl=mix(core,.34*core+.23*mid+.10*farLobe,.31+.69*rough);
     // Prevent small emissive signs from producing single-pixel fireflies.
     refl/=1.+max(refl.r,max(refl.g,refl.b))*.14;
   }else{
     vec3 core=texture2D(mirror,uv).rgb;
     vec3 pair=texture2D(mirror,uv+smear).rgb+texture2D(mirror,uv-smear).rgb;
     refl=mix(core,.5*pair,.17+.45*rough);
     refl+=max(pair-.55,vec3(0.))*.19*rough*wet;
   }
 }
 vec3 scars=texture2D(wearMap,(g.x<g.y?v:v.yx)*vec2(.035714,.017857)).rgb;
 float grainDetail=noise(v*.37);
 float radial=clamp(abs(cameraPosition.y-p.y)/max(.01,dist),0.,1.);
 float fresnel=.035+.965*pow(1.-radial,4.);
 float grainWeight=1.-smoothstep(6.,28.,dist);
 vec3 col=vec3(.014,.018,.023)*(1.+asphalt*.61+day*1.6+grainDetail*.42*grainWeight);
 col+=vec3(.07,.09,.115)*day*(1.-conditions.z*.65);
 col*=1.-.39*puddle;
 col*=1.-.21*wet*(1.-smoothstep(.0,.04,abs(basin+.03)))*grainWeight;
 col*=(.53+.86*gravel.r+.17*gravel.b)*(.42+.68*gravel.g);
 col*=mix(.8,1.,smoothstep(.12,.39,abs(abs(mod(x,5.)-2.5)-.87)));
 col*=mix(1.,(.18+1.16*scars.r)*(1.-scars.g*.55),1.-smoothstep(22.,62.,dist));
 gloss*=1.-scars.b*.35;
 col+=vec3(.19,.24,.31)*rings;
 float line=band(x-10.,.09)+band(x-5.,.09)*step(4.,mod(z,8.));
 vec3 marks=vec3(.48,.53,.56)*line+vec3(.93,.48,.07)*band(x-.17,.066);
 marks*=smoothstep(13.8,14.,z);
 marks+=vec3(.43,.46,.48)*(band(z-14.,.18)+band(z-12.,1.1)*band(mod(x+.5,1.)-.5,.31))*step(x,10.);
 #ifdef HIGHWAY
 float edge=band(x-9.42,.108);
 marks=vec3(.84,.83,.74)*(edge+band(x-4.34,.071)*step(4.4,mod(z,8.)))+vec3(.99,.63,.21)*band(x-.14,.052);
 float dx=x-2.18, arrow=mod(z,110.)-25.;
 marks+=vec3(.78)*max(band(dx,.165)*band(arrow,1.28),band(abs(dx)+.55*arrow-.96,.18)*band(arrow-.81,.98));
 #endif
 #ifndef HIGHWAY
 // Approaches to the scramble. Paint before the wear and reflection passes,
 // so standing water, wheel paths and the headlamps affect every marking.
 if(max(abs(v.x),abs(v.y))<65. && x<10. && z>14.){
   vec2 street=g.x<g.y?v:vec2(-v.y,v.x);
   float lateral=street.x*sign(street.y);
   if(lateral>0.){
     float u=mod(lateral,5.)-2.5, a=z-30.;
     float shaft=band(u,.172)*band(a,2.05);
     float tip=band(abs(u)-.44*(a+2.7),.214)*band(a+1.72,1.01);
     float turn=band(u-.51+.56*a,.2)*band(a,.85)*step(5.,lateral);
     float diamond=band(abs(u)+.38*abs(z-48.)-1.02,.1);
     float scuff=smoothstep(-.25,.06,.13+grainDetail*.45+asphalt*.52);
     marks+=vec3(.59,.58,.51)*max(diamond,max(shaft,max(tip,turn)))*(.46+.54*scuff);
     float lane=band(lateral-9.33,.52)*smoothstep(15.,18.,z)*(1.-smoothstep(54.,59.,z));
     marks+=vec3(.027,.245,.257)*lane*scuff;
     marks+=vec3(.48)*band(lateral-8.78,.065)*lane*step(1.,mod(z,2.));
   }
   // Fine paired tread lines brake towards the stop bar, fading in
   // strength rather than drawing a continuous line down the whole road.
   float lateralTrack=mod(lateral,5.)-2.5;
   float brake=abs(lateralTrack+.14*sin(.36*z)+.025*asphalt)-.89;
   float trail=band(brake,.139)*smoothstep(14.5,16.,z)*(1.-smoothstep(21.,34.,z));
   float grooves=.48+.52*band(mod(brake+.03,.06)-.03,.02);
   col*=1.-.4*trail*grooves;
   marks*=1.-.34*trail*grooves;
   gloss*=1.-.26*trail;
   float turnTrack=length(vec2(x-11.,z-14.));
   col*=1.-.19*band(abs(turnTrack-8.5)-.93,.18);
 }
 if(max(abs(v.x),abs(v.y))<15.){
  // One paint layer for all six routes. The four edge crossings follow
  // the pedestrian lanes, with a separate stop line on the inbound side.
  float lateral=g.x<g.y?v.x*sign(v.y):-v.y*sign(v.x);
  float zebra=band(z-11.85,1.76)*band(mod(x+.52,1.04)-.52,.325)*step(x,10.86);
  float stopBar=band(z-14.66,.19)*step(.12,lateral)*step(lateral,10.);
  float along=(z+x)*.707107,across=(z-x)*.707107;
  float diagonal=band(across,1.52)*band(mod(along+.56,1.12)-.56,.339)*step(z,10.06);
  float scuff=mix(.64,1.,smoothstep(-.22,.17,grainDetail+asphalt*.56));
  float track=1.-.19*band(abs(mod(x,5.)-2.5)-.88,.185);
  marks=marks*smoothstep(14.89,15.,z)+vec3(.59,.62,.59)*scuff*track*max(stopBar,max(zebra,diagonal));
 }
 if((abs(v.x+240.)<10. && abs(v.y-880.)<80.)||(abs(v.x+320.)<10. && abs(v.y+800.)<160.))marks=vec3(0.);
 #endif
 if(dist<58.){
  // Utility covers, keyed steel rings, radial cracks and saw-cut repairs.
  vec2 street=g.x<g.y?v:v.yx;
  vec2 cell=vec2(mod(street.x+80.,160.)-80.,mod(street.y,32.)-16.);
  float segment=floor(street.y/32.);
  float side=mod(segment,2.)*2.-1.;
  vec2 delta=cell-vec2(side*3.65,3.5);
  float r=length(delta);
  float fade=1.-smoothstep(18.,56.,dist);
  float mottled=noise(v*.043)+.63*asphalt;
  vec2 tile=abs(cell-vec2(-side*5.,-5.))-vec2(1.44,2.37);
  float cut=max(tile.x,tile.y)+mottled*.11;
  col*=1.-fade*(.32*(1.-smoothstep(-.04,.025,cut))+.26*band(cut,.047));
  float split=cell.x+side*2.75+sin(cell.y*2.1)*.13+mottled*.27+cell.y*.37;
  col*=1.-.6*fade*band(split,.021)*band(cell.y+5.,3.4);
  float pit=length((cell-vec2(side*6.35,-10.))*vec2(1.26,.93))+mottled*.15;
  col*=1.-.64*fade*(1.-smoothstep(.24,.37,pit));
  if(r<.66){
   float tread=band(mod(delta.x+delta.y,.096)-.048,.017)*band(mod(delta.x-delta.y,.096)-.048,.023);
   vec3 metal=vec3(.045,.048,.051)*(.54+day+.68*tread+asphalt);
   metal+=vec3(.14)*band(r-.426,.012)+.05*band(r-.32,.008);
   #ifndef HIGHWAY
   if(max(abs(p.x),abs(p.z))<80.){
     // Kasumi's five-petal foundry mark is set into the cast iron.
     float angle=atan(delta.y,delta.x+.00001);
     float flower=.175-.067*cos(5.*angle);
     float key=band(r-.371,.023)*band(sin(6.*angle),.21);
     metal*=1.-.72*key;
     metal+=vec3(.21,.118,.041)*(band(r-flower,.012)+band(r-.058,.012));
     metal+=vec3(.15)*band(r-.278,.009);
   }
   #endif
   col=mix(col,metal,fade*(1.-smoothstep(.45,.475,r)));
   col*=1.-.55*band(r-.48,.027)*fade;
   gloss=mix(gloss,.28,fade*(1.-smoothstep(.39,.48,r)));
  }
 }
 #ifndef HIGHWAY
 // Poured apron, mitred concrete joints and a tar seal against the asphalt.
 float gap=band(x-10.153+.019*asphalt,.025);
 float joint=band(mod(z+.8,1.6)-.8,.012);
 float lineWet=band(x-gutterEdge-.09,.023)*runoff;
 vec3 apron=vec3(.106,.104,.098)*(.53+day+.39*asphalt+.3*grainDetail);
 apron*=1.-.72*joint-.52*runoff;
 col=mix(col,apron,channel*.79);
 col*=1.-.66*gap*approach;
 col+=vec3(.071,.08,.095)*lineWet;
 col*=1.-channel*.78*smoothstep(10.44,10.89,x);
 gloss=mix(gloss,.22+.71*runoff,channel);
 // Blend worn paint into sealed repairs, then pick up the rough edge
 // of the chipped aggregate in both diffuse light and reflected sky.
 float seal=clamp((.65-scars.r)*2.7,0.,1.)*closeRoad;
 float fleck=smoothstep(.06,.46,grainDetail+.47*asphalt);
 float chips=smoothstep(.23,.48,grainDetail+.44*pool+asphalt*.39);
 marks*=1.-(.68*chips+.33*scoured+.26*seal)*.78*closeRoad;
 col*=1.-.37*seal;
 col+=vec3(.026,.025,.023)*fleck*grainWeight*(.57+day);
 gloss*=1.-.44*seal-.35*chips*grainWeight;
 #endif
 float seam=band(mod(z,16.)-8.,.019);
 col*=1.-seam*.56;
 float stripe=abs(mod(x,5.)-2.5);
 col*=.84+.16*smoothstep(.24,.57,abs(stripe-1.));
 float wear=smoothstep(-.47,.015,asphalt*.32+pool*.29+.105+grainDetail*.24);
 col+=marks*max(.06,.45+asphalt*.36+pool*.17)*(.4+.6*wear);
 #ifndef HIGHWAY
 // Recessed amber road studs between the paired centre lines.
 float studZ=mod(z,8.)-4.;
 float pad=band(x,.078)*band(studZ,.093)*approach;
 col=mix(col,vec3(.029,.024,.017),pad);
 col+=vec3(1.,.46,.055)*pad*band(studZ-.048,.026)*(1.75-day);
 gloss*=1.-pad*.86;
 // Tideway freight lane: worn amber chevrons and inset curb reflectors.
 if(p.x>629. && p.x<652.){
  float rail=abs(p.x-650.5);
  float hatch=band(mod(p.z+p.x*.84,2.)-1.,.28)*step(649.75,p.x);
  float dash=band(mod(p.z+2.,6.)-3.,.115)*band(rail-.88,.08);
  col+=vec3(.71,.35,.046)*wear*(.39*hatch+.66*band(rail,.056));
  col+=vec3(1.,.59,.17)*dash;
 }
 #endif
 float lamp=abs(mod(z+17.4,34.8)-17.4);
 #ifdef HIGHWAY
 lamp=abs(mod(z+14.,28.)-14.);
 col+=vec3(.31,.145,.031)*exp(-.085*(x-8.)*(x-8.)-.032*lamp*lamp)*(.79+asphalt);
 col*=1.-.34*smoothstep(9.,10.3,x);
 #endif
 if(p.x>623.){
    float lampZ=abs(mod(p.z+18.,36.)-18.);
    float spread=abs(p.x-648.6);
    col+=vec3(.29,.12,.028)*exp(-.062*spread*spread-.023*lampZ*lampZ)*(.68+asphalt*.42)*(1.-day*.82);
    float wallLight=abs(mod(p.z+12.,24.)-12.);
    col+=vec3(.6,.25,.02)*exp(-1.3*abs(p.x-651.4)-.7*wallLight)*wet;
 }
 col+=vec3(.01,.043,.067)*exp(-.12*(x-9.)*(x-9.)-.035*lamp*lamp);
 col*=1.-.31*smoothstep(8.5,11.,x);
 float transmitted=roadSun(p);
 float directLight=(1.-conditions.z)*(1.-conditions.w)*transmitted;
 float sunlight=day+.7*conditions.y;
 vec3 sunTint=mix(vec3(1.,.92,.79),vec3(1.,.49,.19),conditions.y);
 vec3 daylightTint=mix(vec3(.85,.90,1.),sunTint,transmitted);
 // Only the direct component is shadowed. Keep blue skylight under cover.
 vec3 indirect=mix(vec3(1.),vec3(.66,.80,1.),sunlight);
 col*=mix(indirect,daylightTint,transmitted)*(.26+.82*transmitted);
 col*=1.+day*.36*directLight*transmitted;
 vec3 ray=normalize(p-cameraPosition);
 float glint=clamp(dot(reflect(ray,vec3(0.,1.,0.)),solarAxis),0.,1.);
 col+=sunTint*directLight*sunlight*pow(glint,28.+puddle*104.)*(.036+.44*wet*gloss);
 refl*=mix(vec3(.88,.93,1.),vec3(1.,.95,.86),coastMix*.4);
 float clearance=abs(car.y-p.y);
 float wharf=smoothstep(619.,632.,p.x)*(1.-smoothstep(649.,653.,p.x))*(1.-smoothstep(139.,176.,abs(p.z+182.)));
 gloss=mix(gloss,.87,wharf*wet*(.32+.57*puddle));
 float nightRain=wet*(1.-day)*(1.-conditions.y);
 float source=max(refl.r,max(refl.g,refl.b));
 col*=1.-nightRain*.31;
 refl*=mix(1.,.51+1.42*smoothstep(.088,.57,source),nightRain);
 col*=mix(.67+.42*aggregate.a,1.,puddle);
 // Polished wheel paths and puddles are smoother than exposed aggregate.
 float film=clamp(.31+.54*puddle+.16*trackWater+.13*aggregate.a,.0,1.);
 // A thin water film still carries sky colour after the rain has passed.
 float twilightFilm=conditions.y*(1.-conditions.z*.79);
 float horizonLight=smoothstep(.25,.98,dot(ray,solarAxis));
 col+=vec3(1.,.38,.11)*twilightFilm*horizonLight*(.016+.081*wet*film)*fresnel;
 refl*=mix(vec3(1.),vec3(1.24,.99,.83),twilightFilm*film);
 // Conserve the dark asphalt between specular pools. The strongest
 // reflections are confined to water and surfaces seen at grazing angles.
 float waterSpec=mix(.68,1.36,smoothstep(.14,.86,film));
 float coat=wet*(.11+fresnel*(.59+.68*film+.32*nightRain))*waterSpec;
 gloss=mix(gloss,.24+.68*film,wet*.74);
 col*=1.-.39*film*wet;
 refl*=1.+nightRain*.38*smoothstep(.11,.62,source);
 refl*=1.-.39*rough*(1.-smoothstep(.045,.42,source));
 col+=reflections*refl*gloss*(.027+coat*(.86+.48*film))*(1.-smoothstep(2.,20.,clearance));
 vec2 delta=v-car.xz;
 vec2 q=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*delta;
 if(abs(p.y)<.55 && dist<112.)col=trafficOnRoad(col,v,day,wet*reflections*film,asphalt+aggregate.r-.5);
 float contact=length(max(abs(q)-vec2(.91,2.09),vec2(0.)));
 // Broad chassis occlusion fades as the vehicle lifts away from the road.
 col*=1.-.45*exp(-.73*contact*contact-1.8*clearance);
 col*=1.-.96*exp(-2.15*contact*contact-clearance);
 float tireShadow=length(max(abs(abs(q)-vec2(.96,1.5))-vec2(.18,.18),vec2(0.)));
 col*=1.-.83*exp(-18.*tireShadow*tireShadow-2.*clearance);
 if(strobes[0].w!=0.){
   for(int i=0;i<2;i++){
     vec4 light=strobes[i];
     vec2 offset=v-light.xz;
     float fade=max(0.,1.-dot(offset,offset)/110.);
     vec3 tint=light.w>0.?vec3(1.,.023,.008):vec3(.012,.17,1.);
     col+=tint*abs(light.w)*fade*fade*(.085+.29*wet)*(.94-.72*day)*(.65+asphalt);
   }
 }
 float working=mix(lampHealth.x,lampHealth.y,smoothstep(-1.2,1.2,q.x));
 col+=working*vec3(.5,.72,1.)*(1.-.79*day)*exp(-(abs(q.x)-1.1)*(abs(q.x)-1.1)*.194-.022*(q.y+7.)*(q.y+7.))*.22*exp(-.28*clearance);
 // Project each rear lamp through its virtual image below the road.
 // Both highlights slide across the road as the player orbits the car.
 if(clearance<4. && dot(q,q)<225.){
   vec2 eyeLocal=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*(cameraPosition.xz-car.xz);
   float h=max(.1,cameraPosition.y-p.y);
   float height=.71+clearance;
   vec2 imagePoint=q+(q-eyeLocal)*height/h;
   vec2 jitter=(aggregate.rg-.5)*rough+vec2(asphalt,grainDetail)*.22;
   vec2 lens=vec2(abs(imagePoint.x)-.78,imagePoint.y-2.30);
   lens+=jitter*vec2(.46,1.32);
   float width=.14+.11*rough;
   float stretch=.18+.54*rough+.14*abs(eyeLocal.y)/h;
   vec2 blur=lens/vec2(width,stretch);
   float image=exp(-dot(blur,blur))*smoothstep(2.3,3.7,eyeLocal.y);
   float strut=abs(q.x)-.79;
   float spill=exp(-strut*strut*3.1-abs(q.y-2.48)*1.79);
   vec3 tail=mix(vec3(1.,.009,.003),vec3(.018,.47,1.),boost);
   float signal=(.57+braking*1.45)*(1.-.65*day);
   col+=tail*signal*(.19*spill+image*wet*reflections*(.48+.61*film)*(.26+.81*aggregate.a)*clamp(.92+asphalt+grainDetail,.18,1.52))*exp(-clearance);
 }
 // Block headlamp spill, reflected signs and road paint under the car.
 // A short, soft penumbra extends behind the rear diffuser.
 if(clearance<3. && dot(q,q)<27.){
   vec2 under=max(abs(q-vec2(0.,.18))-vec2(.98,2.23),vec2(0.));
   float shade=exp(-dot(under,under)*2.8-2.2*clearance);
   col*=1.-.94*shade;
 }
 col+=vec3(.11,.145,.2)*flash;
 float opticalDepth=cityDensity*max(0.,screen.w);
 col=mix(col,airColor,1.-exp(-opticalDepth*opticalDepth));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  }),
)
road.position.x = -724
road.rotation.x = -Math.PI / 2
scene.add(road)
// Keep distant island, sea, ferry and harbour draws off inland streets.
const coastStart = scene.children.length
const harbour = bay(scene, grain, clock, day)
const deck = new T.Mesh(
  harbour.geo,
  new T.ShaderMaterial({
    uniforms: road.material.uniforms,
    vertexShader: road.material.vertexShader,
    fragmentShader: road.material.fragmentShader,
    defines: { HIGHWAY: 1 },
    side: T.DoubleSide,
  }),
)
scene.add(deck)
const waterfront = new T.Group()
waterfront.add(...scene.children.slice(coastStart))
scene.add(waterfront)
if (mobile) {
  // Only static, luminous surfaces contribute to the low-resolution mirror.
  // Keep a single environment map resident to avoid filtering a new one in flight.
  dome.layers.enable(5)
  waterfront.traverse((o) => {
    if (
      o instanceof T.InstancedMesh &&
      o.material instanceof T.MeshBasicMaterial &&
      !o.material.transparent
    )
      o.layers.enable(5)
  })
}
const downtown = new T.Scene()
scene.add(downtown, park)
const animateSites = landmarks(scene)
const drawVault = vaultView(scene)
downtown.add(road, waterfront)
export const pedestrians = crowd(scene)
const updateCity = city(downtown)
const festival = mirage(downtown)
let station: ReturnType<typeof kasumi>
let neighborhoods: Awaited<ReturnType<typeof streetscape>>
// Streets register walls during construction. Finish before Rapier reads them.
export async function prepareDistricts() {
  stage(1, 'Building Kasumi')
  await yieldStartup()
  station = kasumi(downtown)
  stage(2, 'Building districts')
  await yieldStartup()
  neighborhoods = await streetscape(downtown, yieldStartup)
  stage(3, 'Preparing physics')
  await yieldStartup()
}
const showRoute = roadGuide(downtown)
const weatherFX = precipitation(scene, cam)
export const flying = Array.from({ length: 8 }, (_, i) => {
  const craft = car('#345683')
  batch(craft.body)
  const f = craft.root
  f.scale.setScalar(1.15)
  f.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2
  scene.add(f)
  return f
})
export function resize() {
  // At the adaptive floor spend the remaining budget on motion. Restore
  // the shadow pass and the longer prop range with the next resolution step.
  detailRange.level = mobile && quality.level === 1 && pixelBudget() <= 266000 ? 0 : quality.level
  const w = innerWidth,
    h = innerHeight
  const budget = mobile
    ? [266000, pixelBudget(), 750000, 1250000][quality.level]
    : [650000, 1280000, 2150000, 4147200][quality.level]
  const ratio = Math.min(devicePixelRatio, Math.sqrt(budget / Math.max(1, w * h)))
  renderer.setDrawingBufferSize(w, h, ratio)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
  const mirrorScale = mobile ? Math.min(0.41, ratio * 0.34) : quality.cinema ? 1 : quality.level === 3 ? .75 : .55
  // Keep the full radiance of shop signs until the asphalt BRDF is applied.
  // Only desktop High/Ultra builds a roughness mip chain.
  const filtered = reflectionHDR && quality.film
  if (filtered !== target.texture.generateMipmaps) {
    target.dispose()
    target.texture.type = filtered ? T.HalfFloatType : T.UnsignedByteType
    target.texture.generateMipmaps = filtered
    target.texture.minFilter = filtered ? T.LinearMipmapLinearFilter : T.LinearFilter
  }
  filteredMirror.value = +filtered
  target.setSize(Math.max(1, Math.round(w * mirrorScale)), Math.max(1, Math.round(h * mirrorScale)))
}
resize()
window.addEventListener('resize', resize)
// Prepare the coast and impact shaders behind the loading overlay. Without
// this, entering the bay or triggering the first collapse can stall a frame.
export async function prepareFirstView() {
  const { x, z } = player.root.position
  // Finish every slice under the overlay so no empty lots reach the driver.
  while (updateCity(x, z, true)) await yieldStartup()
  stage(5, 'Preparing shaders')
  await surfacesReady
  await yieldStartup()
  // Medium and above draw to a linear target before tone mapping. Compiling
  // against the screen instead would miss the variants used while driving.
  const previous = renderer.getRenderTarget()
  const pending: Promise<unknown>[] = []
  try {
    if (detailRange.level > 0) renderer.setRenderTarget(target)
    if (mobile) pending.push(renderer.compileAsync(scene, cam))
    else {
      pending.push(renderer.compileAsync(road, cam, scene))
      pending.push(renderer.compileAsync(player.root, cam, scene))
    }
    // Borough meshes appear together at the streaming boundary. Warm one
    // representative per material for each reflection pass's light count.
    renderer.setRenderTarget(target)
    const materials = new Set<T.Material>()
    const view = new T.PerspectiveCamera()
    if (mobile) downtown.traverse((obj) => {
      if (!(obj instanceof T.InstancedMesh) || !obj.userData.field) return
      const mat = obj.material
      if (!(mat instanceof T.MeshStandardMaterial) || materials.has(mat)) return
      materials.add(mat)
      for (const layer of [5, 3]) {
        view.layers.set(layer)
        pending.push(renderer.compileAsync(obj, view, scene))
      }
    })
  } finally {
    renderer.setRenderTarget(previous)
  }
  stage(6, 'Uploading textures')
  const seen = new Set<T.Texture>()
  // These are custom shader uniforms, so the material.map walk misses them.
  for (const map of [skinAtlas, strata, pavement]) {
    if (map.image) {
      renderer.initTexture(map)
      seen.add(map)
    }
  }
  const uploads: T.Texture[] = []
  scene.traverse((obj) => {
    // Desktop has thousands of signs outside the first view. Decode those
    // on demand, warming only the shared block batches and the car here.
    if (!mobile && obj.parent !== downtown && obj.parent !== player.shell) return
    if (!(obj instanceof T.Mesh)) return
    const map = obj.material?.map
    if (map instanceof T.Texture && map.image && !map.isRenderTargetTexture && !seen.has(map)) {
      seen.add(map)
      uploads.push(map)
    }
  })
  let deadline = performance.now() + 10
  for (const texture of uploads) {
    renderer.initTexture(texture)
    if (performance.now() > deadline) {
      await yieldStartup()
      deadline = performance.now() + 10
    }
  }
  await Promise.all(pending)
  stage(7, 'Drawing first frame')
  await yieldStartup()
}
export function render(
  dt: number,
  hour: number,
  _raining: boolean,
  nitro: boolean,
  braking: boolean,
  cockpit: boolean,
  speed = 0,
) {
  const { x, z } = player.root.position
  if(!trip.map&&quality.level>0&&climate.waterLevel.value>.06&&Math.abs(player.root.position.y)<.12&&!stunt.duration&&(wakeTime-=dt)<=0){
    wakeTime=.105
    const sn=Math.sin(player.root.rotation.y),cs=Math.cos(player.root.rotation.y)
    const rearX=x+sn*1.57,rearZ=z+cs*1.57
    const last=wakes[(wakeIndex+6)%8]
    if(Math.hypot(rearX-last.x,rearZ-last.y)>1.3){
      for(const d of [-1,1])wakes[wakeIndex++%8].set(rearX+d*cs*.96,rearZ-d*sn*.96,clock.value,.75)
    }
  }
  cinematic.value = quality.cinema ? 2 : +quality.film
  sakura.visible =
    !trip.map && quality.film && Math.abs(x) < 48 && Math.abs(z) < 138 && player.root.position.y < 26
  const away = !!trip.map
  litter.visible = sakura.visible
  haze(player.root.position, trip.map, clock.value, quality.level)
  roadLight.strength.value = 0
  park.visible = away
  downtown.visible = !away
  if (!away) {
    // Advance the budgeted block generator even when the car is stationary.
    // Startup only populates the initial neighbourhood.
    updateCity(x, z)
    neighborhoods(clock.value, hour, player.root.position)
    showRoute(player.root.position)
  }
  updateGate(scene, clock.value)
  const pavementHeight = elevation(trip.map, x)
  pavingShadow.visible = away
    ? player.root.position.y - pavementHeight < 4
    : pivot.position.y > 0.69 && player.root.position.y < 0.1
  if (pavingShadow.visible) {
    pavingShadow.position.set(x, away ? pavementHeight + 0.057 : 0.263, z)
    pavingShadow.rotation.y = player.root.rotation.y
    pavingShadow.material.opacity = away
      ? 0.88 * (1 - (player.root.position.y - pavementHeight) / 4)
      : Math.min(0.8, (pivot.position.y - 0.68) * 3.5)
  }
  const link = away ? 0 : deckAt(x, player.root.position.y, z)
  if (!away && (link || onRidge(x, z) || onPad(x, z) || onRunway(x,z))) {
    const hill = onRidge(x, z)
    const ground = hill ? ridge(z).y : link || pad.y
    const clearance = Math.abs(player.root.position.y - ground)
    pavingShadow.visible = clearance < 4
    pavingShadow.material.opacity = 0.84 * (1 - clearance / 4)
    pavingShadow.position.set(x, ground + 0.17, z)
    pavingShadow.rotation.set(
      -Math.PI / 2 + (hill ? Math.atan((ridge(z - 1).y - ridge(z + 1).y) * 0.5) : 0),
      0,
      player.root.rotation.y,
      'XYZ',
    )
  } else pavingShadow.rotation.set(-Math.PI / 2, player.root.rotation.y, 0, 'YXZ')
  if (link) pavingShadow.rotateOnWorldAxis(uphill, Math.atan(linkSlope(x)))
  if (away) pavingShadow.rotateOnWorldAxis(uphill, Math.atan(slope(trip.map, x)))
  if (!away) festival(x, z, clock.value)
  coastMix.value = away ? 1 : T.MathUtils.smoothstep(x, 315, 638)
  waterfront.visible = !mobile || x > 280 || (player.root.position.y > 26 && x > -300)
  if (!away && waterfront.visible) harbour.update(clock.value, cam)
  if (!away) station(clock.value, hour, player.root.position, detailRange.level)
  scene.environment = !mobile && coastMix.value > 0.5 ? panorama : reflectionMap
  panorama.mapping = T.EquirectangularReflectionMapping
  clock.value += dt
  const { x: light, y: dusk, z: storm, w: mist } = climate.conditions.value,
    flash = climate.flash.value
  const nightSky=kasumiAssets.update(player.root.position,away,quality.level,wet.value,light+dusk)
  if(nightSky) scene.environment=nightSky
  day.value = light
  scene.environmentIntensity = (1.11 + light * 0.67 + dusk * 0.69) * (1 - storm * 0.47) + flash
  rim.color.set('#82acdf').lerp(amber, dusk * (0.35 + 0.65 * coastMix.value))
  rim.intensity = 1.1 + 1.25 * dusk + flash * 3
  const solar = solarDirection(hour, climate.solarAxis.value)
  sun.position.copy(solar).multiplyScalar(20)
  fog.color.copy(climate.airColor.value)
  climate.cityDensity.value = away ? 0 :
    cityExtinction(player.root.position.y, coastMix.value, climate.precipitation.value, storm, mist)
  if (!away) climate.cityDensity.value *= 1 - .24*(1-light-dusk)*(1-mist)
  fog.density = climate.cityDensity.value
  if (!away) {
    const beam = (1 - .91 * storm) * (1 - .86 * mist)
    const twilight = dusk * beam
    const elevation = T.MathUtils.smoothstep(solar.y, -.08, .23)
    // The sky remains a fill source when a tower or cloud blocks the sun.
    sun.intensity = .13 + (3.65 * light + 2.36 * dusk) * beam * elevation + flash * 3.7
    sun.color.set('#fff3db').lerp(eveningSun, dusk).lerp(overcast, storm)
    rim.intensity = .58 + .72 * twilight + flash * 2
    // Cool open-sky fill and indirect light from shop windows at street level.
    const street = (1 - coastMix.value) * (1 - T.MathUtils.smoothstep(player.root.position.y, 6, 60))
    const night = Math.max(0, 1-light-dusk)
    fill.color.set('#c7ddff').lerp(overcast,storm*.64)
    fill.groundColor.set('#796153').lerp(eveningSun,street*(.52*night+.29*dusk))
    fill.intensity = .40 + 1.06 * light + .54 * dusk + flash
    rim.intensity += street*night*.45
    rim.color.lerp(amber,twilight*.85)
    rim.intensity+=twilight*.72
    fill.color.lerp(overcast,dusk*.24)
    sun.intensity+=1.12*twilight*elevation
    scene.environmentIntensity *= (.71 + .17 * light) * (nightSky ? .029 : 1)
  }
  const theme = themeFor(trip.map)
  drawVault(player.root, player.body, clock.value, cockpit)
  animateSites(clock.value, player.root.position)
  dustVeil.value = basin.dust
  polar.value = +(trip.map === 2)
  skyStep(trip.map, cam, clock.value)
  dome.visible = !theme
  weatherFX(
    dt,
    cockpit,
    trip.map === 2,
    quality.level,
  )
  if (away) {
    const snow = trip.map === 2
    fog.color.set(snow ? '#6281a9' : '#e9a16e')
    fog.density = snow ? 0.00137 : 0.00118
    fill.color.set('#dae6ff')
    fill.groundColor.set('#a37795')
    fill.intensity = snow ? 1.52 : 1.24
    rim.intensity = 1.65
    rear.intensity = braking ? 2.3 : 0.13
    sun.intensity = snow ? 1.3 : 2.25
    sun.color.set(snow ? '#bed8ff' : '#ffdda2')
    sun.position.set(-8, 9, 3)
    if (trip.map === 1) {
      basinView(cam)
      sun.position.set(-11, 9, -4)
      sun.intensity = 3.25 - basin.dust * 2.38
      sun.color.set('#ffe1b4')
      rim.color.set('#ffc58b')
      rim.intensity = 0.68
      fill.intensity = 1.07
      fog.color.set('#e3c6ad').lerp(new T.Color('#bc6b38'), basin.dust)
      fog.density = 0.00144 + 0.021 * basin.dust
      scene.environmentIntensity = 1.1
    }
    if (theme) {
      fog.color.set(theme.horizon)
      fog.density = trip.map === 5 || trip.map === 12 ? 0.00385 : trip.map === 10 ? 0.0027 : 0.00165
      sun.color.set(theme.hour > 19 ? theme.ink : '#fff1d8')
      sun.intensity = theme.hour > 19 ? 1.42 : 2.58
      rim.color.set(theme.ink)
      scene.environmentIntensity = theme.hour > 19 ? 1.06 : 1.91
    }
    if (trip.map === 10) {
      fog.color.set('#d9a27a')
      fog.density = 0.00265
      sun.position.set(-13, 6, -5)
      sun.intensity = 3.35
      sun.color.set('#ffe0b7')
      rim.intensity = 0.39
      fill.intensity = 0.68
      scene.environmentIntensity = 0.83
    } else if (trip.map === 9) {
      fog.color.set('#171927')
      fog.density = 0.00079
      sun.position.set(12, 7, -7)
      sun.color.set('#f0f4ff')
      sun.intensity = 4.1
      fill.intensity = 0.28
      rim.intensity = 0.27
      scene.environmentIntensity = 0.43
    }
    if (trip.map === 14 || trip.map === 8) {
      sun.color.set('#9ebbd3')
      rim.color.set('#ffb886')
      rim.intensity = 0.69
      fog.color.set(trip.map === 14 ? '#595272' : '#455666')
    }
    fog.density+=climate.precipitation.value*.0018
    sun.intensity*=1-.44*climate.precipitation.value
    prepareViews()
    localLight(
      renderer,
      scene,
      player.root.position,
      sun,
      detailRange.level,
      cockpit,
      detailRange.level > 0
        ? trip.map === 9
          ? 0.85
          : trip.map === 10
            ? 0.66
            : theme && theme.hour > 19
              ? 0.29
              : 0.52
        : 0,
      trip.map,
    )
    road.visible = deck.visible = false
    for (const f of flying) f.visible = false
    roadLight.roadQuality.value = +(!mobile && detailRange.level >= 2)
    roadLight.head.value.copy(player.root.position)
    roadLight.stopLamp.value = braking ? 1 : .14
    roadLight.heading.value = player.root.rotation.y
    roadLight.headStrength.value =
      ((theme && theme.hour > 19) || [2, 4].includes(trip.map) ? 0.78 : 0.08) *
      Math.exp(-Math.max(0, player.root.position.y - pavementHeight) * 0.45)
    if (
      detailRange.level > 0 &&
      [2, 3, 4, 7, 8, 12, 14].includes(trip.map) &&
      player.root.position.y - pavementHeight < 18
    ) {
      reflectPavement(pavementHeight, 5)
      roadLight.reflection.value = target.texture
      roadLight.strength.value = trip.map === 14 || trip.map === 8 || trip.map === 4 ? 0.93 : 0.47
    }
    rearView(renderer,scene,cam,cockpit,quality.level,dt,trip.map)
    finish(scene, cam, detailRange.level, light, nitro, speed, dt, player.root, undefined, quality.cinema)
    return
  }
  road.visible = deck.visible = true
  road.material.uniforms.yaw.value = player.root.rotation.y
  road.material.uniforms.boost.value = +nitro
  road.material.uniforms.braking.value = +braking
  rear.intensity = braking ? 1.9 : 0.095
  flying.forEach((f, i) => {
    const offset = (i * 47 + clock.value * (i % 2 ? -22 : 19) + 90000) % 340
    const cross = Math.round(z / 160) * 160 + ((i % 3) - 1) * 160
    f.userData.hit = Math.max(0, (f.userData.hit || 0) - dt)
    f.visible = !f.userData.hit && x < 640 && f.position.x < 640 && (!mobile || i < 4)
    if (x > 740 && Math.abs(z + 72) < 305 && i < 3) {
      const phase = (clock.value * 0.029 + i * 0.333) % 1
      f.position.set(852 + phase * 325, 89 + 10 * Math.cos(phase * Math.PI * 2), -155 - 35 * i)
      f.rotation.y = -Math.PI / 2
      f.visible = !f.userData.hit
      return
    }
    f.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2
    f.position.set(x + ((offset - (x % 340) + 340) % 340) - 170, 24 + i * 9, cross + (i % 2 ? -4 : 4))
  })
  prepareViews()
  localLight(
    renderer,
    scene,
    player.root.position,
    sun,
    detailRange.level,
    cockpit,
    detailRange.level > 0 ? undefined : 0,
    0,
  )
  harbour.reflection.capture(renderer, scene, cam, x, quality.film && !mobile)
  if (climate.reflections.value > 0 && player.root.position.y >= 0 && player.root.position.y < 20) {
    harbour.sea.visible = deck.visible = road.visible = false
    reflectPavement(0, mobile ? 5 : 0)
    harbour.sea.visible = deck.visible = road.visible = true
  }
  rearView(renderer,scene,cam,cockpit,quality.level,dt,0)
  finish(
    scene,
    cam,
    detailRange.level,
    light,
    nitro || stunt.duration > 0,
    speed, dt, player.root,
    rescueLive() && detailRange.level === 0 ? undefined : player.root,
    quality.cinema,
  )
}
