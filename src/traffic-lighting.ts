import * as T from 'three'

// Fixed uniform budget. Signed half-length encodes braking without a separate array.
const slots=4
const lamps=Array.from({length:slots},()=>new T.Vector4())
const ranges=new Float32Array(slots)
export const trafficLighting={fleetLights:{value:lamps},litCars:{value:0}}
export function collectLights(fleet:readonly {root:T.Group}[],eye:T.Vector3,limit:number){
  limit=Math.min(slots,limit)
  ranges.fill(85*85)
  let count=0
  for(const {root} of fleet){
    const p=root.position
    if(!root.visible || Math.abs(p.y)>.4 || Math.abs(root.rotation.z)>.15)continue
    const d=p.distanceToSquared(eye)
    if(d>=ranges[limit-1])continue
    let i=limit-1
    while(i>0 && d<ranges[i-1]){
      lamps[i].copy(lamps[i-1])
      ranges[i]=ranges[i-1]
      i--
    }
    ranges[i]=d
    lamps[i].set(p.x,p.z,root.rotation.y,(root.userData.length??2.35)*(root.userData.braking?-1:1))
    count=Math.min(limit,count+1)
  }
  trafficLighting.litCars.value=count
}

export const fleetShader=`
uniform vec4 fleetLights[4];
uniform int litCars;
vec3 trafficOnRoad(vec3 base,vec2 point,float daylight,float film,float grain){
  for(int i=0;i<4;i++){
    if(i>=litCars)break;
    vec4 lamp=fleetLights[i];
    vec2 d=point-lamp.xy;
    if(dot(d,d)>900.)continue;
    vec2 rear=vec2(sin(lamp.z),cos(lamp.z));
    float across=abs(dot(d,vec2(rear.y,-rear.x)));
    float along=dot(d,rear);
    float len=abs(lamp.w);
    float fade=1.-smoothstep(52.,85.,distance(cameraPosition.xz,lamp.xy));
    vec2 edge=max(vec2(across-.93,abs(along)-len+.22),vec2(0.));
    base*=1.-fade*.87*exp(-1.8*dot(edge,edge));
    float front=-along-len;
    float lateral=across-.81;
    float cone=lateral/(.69+.19*max(front,0.));
    float beam=smoothstep(-.3,1.,front)*(1.-smoothstep(4.,23.,front))*exp(-cone*cone);
    float tail=exp(-1.37*abs(along-len)-2.1*lateral*lateral);
    // Intersect the camera ray with the virtual lamps under the asphalt.
    vec2 image=d+(point-cameraPosition.xz)*(.72/max(.35,cameraPosition.y));
    float axis=dot(image,rear);
    float lens=abs(dot(image,vec2(rear.y,-rear.x)))-.81+grain*.34;
    float elongation=clamp(length(d)*.48+.55,.65,4.);
    float spec=exp(-10.*lens*lens-pow(abs(abs(axis)-len)/elongation,2.))*film;
    vec3 white=vec3(.63,.79,1.);
    vec3 red=vec3(1.,.026,.008)*(lamp.w<0.?1.65:.62);
    base+=fade*(1.-.86*daylight)*(.83+.46*grain)*
      (white*beam*.14+red*tail*.21+(axis>0.?red:white)*spec*.72);
  }
  return base;
}`
