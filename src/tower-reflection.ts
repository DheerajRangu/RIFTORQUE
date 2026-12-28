import * as T from 'three'

// Each 160 m block has three rows of lots, centred at -42, 0 and +42.
// Keep the reflection data independent of camera culling and render order.
const size=81
const data=new Uint8Array(size*size*4)
export const buildingBounds=new T.DataTexture(data,size,size)
buildingBounds.minFilter=buildingBounds.magFilter=T.NearestFilter
buildingBounds.needsUpdate=true

export function recordTower(x:number,z:number,width:number,depth:number,height:number,style:number){
  const cell=(v:number)=>{
    const block=Math.floor(v/160)
    return 40+3*block+Math.round((v-80-160*block)/42)
  }
  const col=cell(x),row=cell(z)
  if(col<0 || col>=size || row<0 || row>=size)return
  const i=4*(col+size*row)
  const w=Math.round(width*6),d=Math.round(depth*6)
  if(data[i]===w && data[i+1]===d && data[i+2]===height && data[i+3]===style)return
  data.set([w,d,height,style],i)
  buildingBounds.needsUpdate=true
}

// Traverse the actual lots in reflection order. Intersect their simplified
// shells, then sample the facade atlas at the hit rather than the source pane.
export const reflectedBuildings=`
uniform sampler2D buildingBounds;
vec3 cityReflection(vec3 p,vec3 ray,vec3 sky,float day,float pixel){
  vec3 inv=(step(vec3(0.),ray)*2.-1.)/max(vec3(.0001),abs(ray));
  float t=.04;
  float ground=ray.y<-.001?-p.y/ray.y:10000.;
  for(int j=0;j<6;j++){
    if(t>min(224.,ground))break;
    vec2 q=p.xz+t*ray.xz;
    vec2 block=floor(q/160.);
    vec2 origin=block*160.+80.;
    vec2 lot=clamp(floor((q-origin)/42.+.5),-1.,1.);
    vec2 center=origin+42.*lot;
    vec2 index=block*3.+lot+40.;
    if(max(abs(index.x-40.),abs(index.y-40.))>40.)break;
    vec4 shape=floor(texture2D(buildingBounds,(index+.5)/81.)*255.+.5);
    if(shape.b>0.){
      vec3 mid=vec3(center.x,shape.b*.5,center.y);
      vec3 radius=vec3(shape.r/12.,mid.y,shape.g/12.);
      vec3 a=(mid-p)*inv, b=radius*abs(inv);
      vec3 enter=a-b, leave=a+b;
      float entry=max(max(enter.x,enter.z),enter.y);
      if(entry>.08 && entry<=min(leave.x,min(leave.y,leave.z))){
        vec3 hit=p+entry*ray-mid;
        float along=enter.x>enter.z?hit.z:hit.x;
        vec2 tex=vec2((mod(shape.a,3.)+.016+.968*fract(along/37.+.5))/3.,
          .01+.98*fract((hit.y+mid.y)/54.));
        float lod=clamp(log2(max(1.,pixel*(1.+entry*.015)*48.)),.8,6.);
        vec3 face=textureLod(skyline,tex,lod).rgb;
        if(enter.y>=max(enter.x,enter.z))face=vec3(.081,.093,.11);
        return mix(face*(.53+.42*day)+sky*.12,sky,smoothstep(65.,224.,entry));
      }
    }
    vec2 signRay=step(vec2(0.),ray.xz)*2.-1.;
    vec2 boundary=origin+21.*(2.*lot+signRay);
    boundary=mix(boundary,origin+80.*signRay,step(vec2(.5),lot*signRay));
    vec2 nextT=(boundary-p.xz)*inv.xz;
    t=min(nextT.x,nextT.y)+.025;
  }
  return mix(vec3(.029,.038,.048)*(.58+day),sky,smoothstep(35.,195.,ground));
}
`
