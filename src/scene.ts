import { wear } from './road-wear'
import { live as rescueLive } from './outbreak-rules'
import { aerosols } from './aerosols'
import { roadLight } from './verges'
import { elevation, slope } from './grades.ts'
import { pavement } from './field'
import { ridge, onRidge, onPad, pad } from './metro-map'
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
import { localLight, shadowUniforms, shadeShader } from './lighting'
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
document.body.appendChild(renderer.domElement)
const finish = optics(renderer)
export const quality = {
  level: mobile ? 1 : 2,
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
  dome.position.copy(cam.position)
  scene.updateMatrixWorld()
}
cam.layers.enable(1)
const mirrorDir = new T.Vector3()
const mirror = new T.PerspectiveCamera(),
  target = new T.WebGLRenderTarget(1, 1)
export const player = kestrel()
scene.add(player.root)
player.root.traverse((o) => {
  if (o instanceof T.Mesh) o.layers.enable(2)
})
lacquer(player.paint)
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

const sun = new T.DirectionalLight('#ffe8db', 2.1),
  fill = new T.HemisphereLight('#dae6ff', '#a37795', 1.6)
sun.position.set(8, 14, 9)
scene.add(sun, fill)
realmSky.layers.enable(3)
realmSky.layers.enable(5)
for (const lamp of [sun, rim, fill]) lamp.layers.enable(5)
const fog = new T.FogExp2('#665582', 0.005)
scene.fog = fog
const day = { value: 0 },
  clock = { value: 0 },
  wet = climate.wetness
const coastMix = { value: 1 }
const dustVeil = { value: 0 }
const polar = { value: 0 }
const cinematic = { value: 1 }
const sakura = petals(scene)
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
 vec3 col=mix(oceanSky,sky,skyline*.88);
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
const road = new T.Mesh(
  new T.PlaneGeometry(2752, 4200),
  new T.ShaderMaterial({
    uniforms: {
      ...climate,
      ...shadowUniforms,wakes:{value:wakes},
      pavement: { value: pavement },
      wearMap: { value: wear },
      coastMix,
      mirror: { value: target.texture },
      grain: { value: grain },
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
 uniform vec4 wakes[8];uniform float flash,precipitation,waterLevel,reflections;uniform vec3 airColor;uniform vec4 conditions;uniform float coastMix;uniform sampler2D pavement,mirror,grain,wearMap; uniform vec3 car; uniform float yaw,wet,day,clock,boost,braking;
 ${shadeShader}
 float noise(vec2 v){return texture2D(grain,v).r-.5;}
 float band(float x,float w){float aa=max(.004,fwidth(x)*.65);return 1.-smoothstep(w-aa,w+aa,abs(x));}
 void main(){
 vec2 v=p.xz;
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
 float puddle=smoothstep(-.074,.14,basin+drainage*.09)*waterLevel*wet*reflections;
 float gloss=clamp(.33+puddle*.38+asphalt*.21,.16,.84);
 float rings=0.;
 if(dist<34. && precipitation>.1){
  vec2 cell=v*3.7;
  float r=fract(sin(dot(floor(cell),vec2(33.31,78.233)))*417.53);
  float age=fract(clock*(1.9+r)+r);
  float radius=length(fract(cell)-.29-.42*vec2(r,fract(r*17.)));
  rings=(1.-smoothstep(.006,.054,abs(radius-age*.27)))*(1.-age)*precipitation*puddle*step(.54,r)*(1.-smoothstep(4.,19.,dist))*.65;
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
 float rough=1.-smoothstep(.12,.95,puddle);
 uv.y+=n*(.004+.041*rough)+rings*.031;
 uv.x+=asphalt*(.002+.011*rough);
 vec2 smear=vec2(.001,.033)*(.08+.92*rough);
 uv=clamp(uv,smear,1.-smear);
 vec3 refl=texture2D(mirror,uv).rgb*.46;
 refl+=texture2D(mirror,uv+smear).rgb*.27;
 refl+=texture2D(mirror,uv-smear).rgb*.27;
 vec3 scars=texture2D(wearMap,(g.x<g.y?v:v.yx)*vec2(.035714,.017857)).rgb;
 float grainDetail=noise(v*.37);
 float radial=clamp(abs(cameraPosition.y-p.y)/max(.01,dist),0.,1.);
 float fresnel=.15+.85*pow(1.-radial,3.);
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
 if(max(abs(v.x),abs(v.y))<11.){
  // Parallel stripes across the two diagonals of the scramble.
  float along=(v.x+v.y)*.7071,across=(v.x-v.y)*.7071;
  float diagonal=max(band(along,1.22)*band(mod(across,1.22)-.61,.36),band(across,1.22)*band(mod(along,1.22)-.61,.36));
  marks+=vec3(.62,.63,.59)*diagonal;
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
   col=mix(col,metal,fade*(1.-smoothstep(.45,.475,r)));
   col*=1.-.55*band(r-.48,.027)*fade;
   gloss=mix(gloss,.28,fade*(1.-smoothstep(.39,.48,r)));
  }
 }
 float seam=band(mod(z,16.)-8.,.019);
 col*=1.-seam*.56;
 float stripe=abs(mod(x,5.)-2.5);
 col*=.84+.16*smoothstep(.24,.57,abs(stripe-1.));
 float wear=smoothstep(-.47,.015,asphalt*.32+pool*.29+.105+grainDetail*.24);
 col+=marks*max(.06,.45+asphalt*.36+pool*.17)*(.4+.6*wear);
 #ifndef HIGHWAY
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
 col*=roadSun(p);
 refl*=mix(vec3(.88,.93,1.),vec3(1.,.95,.86),coastMix*.4);
 float clearance=abs(car.y-p.y);
 col+=reflections*refl*gloss*(.045+wet*(.11+fresnel*(.63+.35*puddle)))*(1.-smoothstep(2.,20.,clearance));
 vec2 delta=v-car.xz;
 vec2 q=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*delta;
 float contact=length(max(abs(q)-vec2(.83,1.92),vec2(0.)));
 col*=1.-.90*exp(-2.95*contact*contact-clearance);
 float tireShadow=length(max(abs(abs(q)-vec2(.96,1.5))-vec2(.18,.18),vec2(0.)));
 col*=1.-.83*exp(-18.*tireShadow*tireShadow-2.*clearance);
 col+=vec3(.5,.72,1.)*(1.-.79*day)*exp(-(abs(q.x)-1.1)*(abs(q.x)-1.1)*.194-.022*(q.y+7.)*(q.y+7.))*.22*exp(-.28*clearance);
 float a=(abs(q.x)-.75+asphalt*.052)*3.76,b=(q.y-2.77)*.83;
 float streak=exp(-a*a-abs(q.y-2.7)*1.25)*smoothstep(2.25,2.65,q.y);
 col+=vec3(.62,.019,.003)*streak*wet*(.24+.13*grainDetail)*(1.+2.*braking)*exp(-clearance);
 col+=mix(vec3(.94,.012,.019),vec3(.01,.61,1.),boost)*exp(-a*a-b*b-clearance)*(.24+asphalt*.21)*(1.+braking*1.7)*(.39+.65*wet);
 col+=vec3(.11,.145,.2)*flash;
 col=mix(col,airColor,smoothstep(46.,mix(565.+coastMix*850.,230.,conditions.w),dist));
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
const updateCity = city(downtown)
const festival = mirage(downtown)
const station = kasumi(downtown)
const neighborhoods = streetscape(downtown)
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
  const mirrorScale = mobile ? Math.min(0.41, ratio * 0.34) : 0.55
  target.setSize(Math.max(1, Math.round(w * mirrorScale)), Math.max(1, Math.round(h * mirrorScale)))
}
resize()
window.addEventListener('resize', resize)
// Prepare the coast and impact shaders behind the loading overlay. Without
// this, entering the bay or triggering the first collapse can stall a frame.
export async function prepareMobile() {
  if (!mobile) return
  await surfacesReady
  updateCity(player.root.position.x, player.root.position.z)
  await renderer.compileAsync(scene, cam)
  const seen = new Set<T.Texture>()
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const map = obj.material?.map
    if (map instanceof T.Texture && map.image && !map.isRenderTargetTexture && !seen.has(map)) {
      seen.add(map)
      renderer.initTexture(map)
    }
  })
}
export function render(
  dt: number,
  hour: number,
  raining: boolean,
  nitro: boolean,
  braking: boolean,
  cockpit: boolean,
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
  cinematic.value = +quality.film
  sakura.visible =
    !trip.map && quality.film && Math.abs(x) < 48 && Math.abs(z) < 138 && player.root.position.y < 26
  const away = !!trip.map
  haze(player.root.position, trip.map, clock.value, quality.level)
  roadLight.strength.value = 0
  park.visible = away
  downtown.visible = !away
  if (!away) {
    neighborhoods(clock.value, hour, player.root.position)
    showRoute(player.root.position)
    updateCity(x, z)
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
  if (!away && (onRidge(x, z) || onPad(x, z))) {
    const hill = onRidge(x, z)
    const ground = hill ? ridge(z).y : pad.y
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
  if (away) pavingShadow.rotateOnWorldAxis(uphill, Math.atan(slope(trip.map, x)))
  if (!away) festival(x, z, clock.value)
  coastMix.value = away ? 1 : T.MathUtils.smoothstep(x, 315, 638)
  waterfront.visible = !mobile || x > 280 || (player.root.position.y > 26 && x > -300)
  if (!away && waterfront.visible) harbour.update(clock.value, cam)
  if (!away) station(clock.value, hour, player.root.position)
  scene.environment = !mobile && coastMix.value > 0.5 ? panorama : reflectionMap
  panorama.mapping = T.EquirectangularReflectionMapping
  clock.value += dt
  const { x: light, y: dusk, z: storm, w: mist } = climate.conditions.value,
    flash = climate.flash.value
  day.value = light
  scene.environmentIntensity = (1.11 + light * 0.67 + dusk * 0.69) * (1 - storm * 0.47) + flash
  rim.color.set('#82acdf').lerp(new T.Color('#ffb264'), dusk * (0.35 + 0.65 * coastMix.value))
  rim.intensity = 1.1 + 1.25 * dusk + flash * 3
  sun.position.set(14 * Math.cos(((hour - 6) * Math.PI) / 12), 4 + light * 15, -9)
  sun.color.set('#e3efff').lerp(new T.Color('#ffcb99'), dusk)
  sun.intensity = (0.26 + light * 2.53 + dusk * 1.31) * (1 - storm * 0.71) + flash * 3.7
  fill.intensity = 0.76 + light * 1.02 + dusk * 0.49 + flash
  fog.color.copy(climate.airColor.value)
  fog.density =
    T.MathUtils.lerp(
      (raining ? 0.0043 : 0.0033) * Math.max(0.45, 1 - player.root.position.y / 170),
      0.00104,
      coastMix.value,
    ) +
    mist * 0.007 +
    storm * 0.0016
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
      quality.level === 3,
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
    roadLight.head.value.copy(player.root.position)
    roadLight.heading.value = player.root.rotation.y
    roadLight.headStrength.value =
      ((theme && theme.hour > 19) || [2, 4].includes(trip.map) ? 0.78 : 0.08) *
      Math.exp(-Math.max(0, player.root.position.y - pavementHeight) * 0.45)
    if (
      detailRange.level > 0 &&
      [2, 3, 4, 7, 8, 12, 14].includes(trip.map) &&
      player.root.position.y - pavementHeight < 18
    ) {
      mirror.copy(cam)
      mirror.layers.set(5)
      mirror.position.y = pavementHeight * 2 - cam.position.y
      cam.getWorldDirection(mirrorDir)
      mirrorDir.y *= -1
      mirror.lookAt(mirrorDir.add(mirror.position))
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      roadLight.reflection.value = target.texture
      roadLight.strength.value = trip.map === 14 || trip.map === 8 || trip.map === 4 ? 0.93 : 0.47
    }
    finish(scene, cam, quality.film, light, nitro)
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
    quality.level === 3 || (!mobile && quality.film),
    cockpit,
    detailRange.level > 0 ? undefined : 0,
    0,
  )
  harbour.reflection.capture(renderer, scene, cam, x, quality.film && !mobile)
  mirror.copy(cam)
  mirror.layers.set(mobile ? 5 : 0)
  mirror.position.y = -cam.position.y
  const dir = cam.getWorldDirection(mirrorDir)
  dir.y *= -1
  mirror.lookAt(dir.add(mirror.position))
  harbour.sea.visible = deck.visible = road.visible = false
  if (player.root.position.y >= 0 && player.root.position.y < 20) {
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
  }
  harbour.sea.visible = deck.visible = road.visible = true
  finish(
    scene,
    cam,
    quality.film,
    light,
    nitro || stunt.duration > 0,
    rescueLive() && detailRange.level === 0 ? undefined : player.root,
  )
}
