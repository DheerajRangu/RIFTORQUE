import * as T from 'three'
import { canvas, texture } from './car'
import { build } from './figure'
import { fitShapes } from './shop-fit'
import { receivesSun } from './lighting'
import { climate } from './climate'
import { towersMap } from './surfaces'
import { eave, halfSpan, halfRun, roofPanels, roofY } from './covered-road'
import { cladding } from './architectural-finishes'

const steel=0x35434b, rim=0x899696, foot=0x737676
function arch(){
  const b=build()
  for(const p of roofPanels){
    b.box(steel,p.x,p.y-.19,0,p.length+.06,.37,.17,p.roll)
    b.box(rim,p.x,p.y-.41,0,p.length+.06,.075,.34,p.roll)
    b.box(steel,p.x,p.y+.06,0,p.length+.08,.12,.28,p.roll)
  }
  for(const s of [-1,1]){
    b.box(foot,s*11.39,.86,0,.9,1.72,.84)
    b.box(steel,s*11.39,4.07,0,.42,5.15,.27)
    for(const k of [-1,1])b.box(rim,s*11.39,4.07,k*.155,.59,5.16,.055)
    b.box(steel,s*10.47,6.07,0,.29,2.76,.28,-s*Math.PI/4)
    b.box(steel,s*11.3,1.76,0,.72,.11,.62)
    for(let i=0;i<3;i++)
      b.add(new T.CylinderGeometry(.047,.047,.08,6),rim,s*11.16,5.01+i*.16,0,Math.PI/2)
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.39})
  receivesSun(mat)
  fitShapes.set(mat,b.finish())
  return mat
}
function glass(){
  const m=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})
  m.forceSinglePass=true
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,climate,{buildings:{value:towersMap}})
    const vary='varying vec3 panelPoint,panelNormal;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',`
      mat4 frame=modelMatrix*instanceMatrix;
      panelPoint=(frame*vec4(position,1.)).xyz;
      panelNormal=normalize(mat3(frame)*normal);
      #include <project_vertex>`)
    s.fragmentShader=vary+`
      uniform sampler2D buildings;
      uniform vec3 airColor;
      uniform float wetness,windTime;
      uniform vec4 conditions;
      float hashDrop(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.137,.189,.177));
        q+=dot(q,q.yzx+24.18);
        return fract((q.x+q.z)*q.y);
      }
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 v=normalize(cameraPosition-panelPoint);
      float edge=pow(1.-abs(dot(panelNormal,v)),4.);
      float top=abs(panelNormal.y);
      vec2 pane=vec2(panelPoint.z,mix(panelPoint.y,panelPoint.x,step(.5,top)));
      vec2 cells=pane*vec2(9.,5.);
      float randDrop=hashDrop(floor(cells));
      vec2 drop=fract(cells)-.18-.64*vec2(randDrop,fract(randDrop*73.));
      float bead=wetness*step(.67,randDrop)*(1.-smoothstep(.035,.112,length(drop)))*
        (1.-smoothstep(.27,1.2,length(fwidth(cells))));
      float run=fract(pane.y*.41+windTime*.29+hashDrop(vec2(floor(cells.x),.1)));
      float streak=wetness*(1.-smoothstep(.01,.041,abs(drop.x)))*pow(run,6.);
      vec3 ray=reflect(-v,panelNormal);
      vec3 town=texture2D(buildings,vec2(.49+.47*ray.z+.009*streak,clamp(.39+.46*ray.y,.02,.98))).rgb;
      vec3 film=mix(town,airColor*.65,smoothstep(.19,.91,ray.y));
      film=film*vec3(.74,.92,1.)+vec3(.014,.043,.055)+.24*bead+.08*streak;
      diffuseColor=vec4(film,min(.81,.145+.145*top+.38*edge+.14*wetness+.25*bead));
    `)
  }
  return m
}
function portal(){
  const c=canvas(1536,192)
  c.fillStyle='#163136'
  c.fillRect(0,0,1536,192)
  c.strokeStyle=c.fillStyle='#ebf4e9'
  c.lineWidth=4
  c.strokeRect(10,10,1516,172)
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='bold 74px sans-serif'
  c.fillText('K A S U M I    E A S T',760,98)
  c.fillStyle='#ffc567'
  c.fillRect(42,35,179,122)
  c.fillStyle='#1b292e'
  c.fillText('E 1',132,99)
  c.fillStyle='#fff'
  c.font='bold 60px sans-serif'
  c.fillText('5.5 m',1368,100)
  return new T.MeshBasicMaterial({map:texture(c)})
}
export const rib=arch()
export const glazing=glass()
const panel=new T.PlaneGeometry()
fitShapes.set(glazing,panel)
const roofGlass=glass()
fitShapes.set(roofGlass,new T.PlaneGeometry().rotateX(-Math.PI/2))
const sign=portal()
fitShapes.set(sign,panel)
const lamps=new T.MeshBasicMaterial()
const reflectors=new T.MeshBasicMaterial({color:0xffbe4b})
export function powerAvenue(power:number,day:number){
  lamps.color.setRGB(1,.86,.64).multiplyScalar(.06+power*(1.48-.67*day))
  sign.color.setScalar(.23+day*.36+power*(.98-.63*day))
}
type Place=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,yaw?:number,roll?:number)=>void
export function avenue(add:Place,x:number,z:number){
  const {stone,zinc,bronze}=cladding
  const length=halfRun*2
  for(const p of roofPanels)
    add(roofGlass,x+p.x,p.y,z,p.length,1,length,0,p.roll)
  for(let i=-5;i<=5;i++){
    const offset=i*halfSpan/5
    add(zinc,x+offset,roofY(offset),z,.14,.24,length)
  }
  for(let i=0;i<=15;i++){
    const at=z-halfRun+i*6
    add(rib,x,0,at,1,1,1)
    if(i===15)break
    for(const s of [-1,1]){
      add(zinc,x+s*11.4,4,at+3,.104,5.17,.086)
      add(zinc,x+s*4.58,8.34,at+3,.47,.32,5.76)
      add(lamps,x+s*4.58,8.158,at+3,.28,.054,4.92)
      add(reflectors,x+s*10.93,.72,at+3,.063,.105,.51)
      if(i%3===1){
        add(bronze,x+s*11.03,3.97,at+.35,.15,4.83,.13)
        add(lamps,x+s*10.94,3.94,at+.35,.048,3.94,.092)
      }
    }
  }
  for(const s of [-1,1]){
    add(stone,x+s*11.45,.715,z,1,1.43,length)
    add(zinc,x+s*11.45,1.46,z,1.04,.13,length)
    add(zinc,x+s*11.45,eave,z,.63,.31,length)
    add(glazing,x+s*11.46,4.02,z,length,5.07,1,s*Math.PI/2)
    add(zinc,x+s*11.42,5.61,z,.16,.11,length)
    add(bronze,x+s*11.42,1.85,z,.16,.083,length)
    const end=z+s*halfRun
    add(zinc,x,7.46,end,12.3,1.64,.41)
    add(sign,x,7.46,end+s*.218,12.05,1.506,1,s>0?0:Math.PI)
    for(const j of [-1,1])add(zinc,x+3.9*j,8.48,end,.14,1.32,.17)
  }
}
