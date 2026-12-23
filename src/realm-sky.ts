import * as T from 'three'
import { themeFor } from './realms'

// One shared atmosphere. The far bodies stay at infinity as the car climbs.
const u = {
  world: { value: 0 },
  zenith: { value: new T.Color() },
  haze: { value: new T.Color() },
  clock: { value: 0 },
}
export const realmSky = new T.Mesh(
  new T.SphereGeometry(2800, 34, 22),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: u,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec3 v;uniform vec3 zenith,haze;uniform float clock,world;
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float y=max(0.,d.y);
 vec3 col=mix(haze,zenith,smoothstep(.0,.59,y));
 vec2 q=d.xz/(y+.22);
 float t=clock*.042;
 vec2 c=q*2.2+vec2(t,-t*.58)+cameraPosition.xz*.0015;
 float mist=noise(c)*.55+noise(2.5*c)*.3+noise(6.*c)*.15;
 vec2 b=vec2(d.x+.33, d.y-.207);
 float r=length(b);
 bool outer=world==9.||world==11.||world==14.;
 if(outer||world==7.){
   if(world==9.)col=vec3(.003,.004,.01)+.018*exp(-y*9.);
   vec2 xy=d.xy*236.+d.z*117.;
   float star=step(.984,hash(floor(xy)))*(1.-smoothstep(.04,.27,length(fract(xy)-.5)));
   col+=vec3(star)*smoothstep(.09,.45,y);
 }
 if(!outer){
   float vapor=mist+.085*noise(16.*c+t*.75)+.034*noise(49.*c);
   float cover=smoothstep(.48,.7,vapor+(world==4.||world==8.?.085:0.))*smoothstep(.018,.125,y);
   vec3 core=mix(haze,zenith,.67)*mix(.31,1.18,smoothstep(.49,.8,vapor));
   vec3 rim=vec3(1.,.62,.38)*exp(-abs(vapor-.545)*24.)*exp(-r*3.8)*step(d.z,0.);
   col=mix(col,core+rim,cover*.87);
   if(world==10.){
     float dust=exp(-y*8.)*(.55+.45*mist);
     col=mix(vec3(.49,.253,.153),vec3(.108,.119,.17),smoothstep(0.,.74,y));
     col=mix(col,vec3(.93,.58,.31),dust*.77);
     col+=vec3(.06,.032,.025)*(mist-.42);
     if(d.z<0.)col+=vec3(1.,.74,.42)*(.71*exp(-r*10.)+1.-smoothstep(.011,.014,r));
   }else if(world==12.){
     float caustic=sin(q.x*5.+t*5.)+cos(q.y*6.+t*4.);
     col+=vec3(.02,.45,.48)*(smoothstep(.32,.93,y)+.14*caustic);
     col+=vec3(.06,.26,.32)*pow(noise(vec2(d.x*13.+d.y*6.+t,2.)),3.);
   }else if(world==7.){
     float band=y-.36-.095*sin(d.x*7.+clock*.18+d.z*2.);
     col+=mix(vec3(.05,.95,.64),vec3(.2,.07,.54),smoothstep(-.1,.18,band))*exp(-abs(band)*10.)*noise(c*vec2(11.,.08));
   }else if(world==8.){
     float phase=fract(clock*.17);
     float bolt=abs(d.x+.35+.15*y+.04*noise(vec2(floor(clock*.17),y*49.)));
     col+=vec3(.27,.43,.62)*smoothstep(.9,1.,phase)*exp(-bolt*98.);
   }else if(d.z<0.){
     col+=vec3(1.,.63,.29)*(.26*exp(-r*5.)+1.1*(1.-smoothstep(.033,.035,r)))*(1.-.84*cover);
   }
 }else if(d.z<0.){
   vec3 sun=world==14.?mix(vec3(1.,.03,.23),vec3(1.,.72,.13),smoothstep(-.18,.15,b.y)):vec3(.41,.67,1.);
   float sz=world==14.?.165:.141;
   col+=sun*.33*exp(-abs(r-sz)*14.);
   if(r<sz){
     vec3 n=vec3(b/sz,sqrt(max(0.,1.-r*r/(sz*sz))));
     float diffuse=max(.04,dot(n,normalize(vec3(-.8,.55,.25))));
     if(world==9.){
       float continent=noise(n.xy*4.+t*.22)+.31*noise(n.xy*17.)+.13*noise(n.xy*56.)+.065*noise(n.xy*126.);
       sun=mix(vec3(.025,.19,.62),vec3(.16,.46,.27),smoothstep(.57,.61,continent));
       sun=mix(sun,vec3(.93),smoothstep(.61,.82,.57*noise(n.xy*7.+t)+.33*noise(n.xy*33.+t)+.31*noise(n.xy*82.)));
     }
     if(world==11.)sun=mix(vec3(.3,.15,.75),vec3(1.,.42,.56),.5+.5*sin(n.y*26.+n.x*8.+2.*noise(n.xy*6.)));
     if(world==14.){if(b.y>.005||fract(b.y*41.)>.34)col=sun;}
     else col=sun*diffuse+vec3(.12,.21,.51)*pow(1.-n.z,2.);
   }
   if(world==11.){
     vec2 s=mat2(.94,-.342,.342,.94)*b;
     float k=length(s*vec2(1.,4.7));
     if(k>.215&&k<.36&&(s.y<0.||r>sz))col=mix(col,vec3(.93,.57,.97),.55+.29*sin(310.*k));
   }
 }
 gl_FragColor=vec4(max(vec3(0.),col),1.);
 #include <colorspace_fragment>
 }`,
  }),
)
realmSky.visible = false
export function skyStep(id: number, cam: T.Camera, time: number) {
  const theme = themeFor(id)
  realmSky.visible = !!theme
  if (!theme) return
  realmSky.position.copy(cam.position)
  u.clock.value = time
  if (u.world.value !== id) {
    u.world.value = id
    u.zenith.value.set(theme.sky)
    u.haze.value.set(theme.horizon)
  }
}
