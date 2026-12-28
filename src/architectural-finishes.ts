import * as T from 'three'
import {build} from './figure'
import {fitShapes} from './shop-fit'
import {receivesSun} from './lighting'
import {climate} from './climate'

// Material coordinates are in metres, in the local axes of the cladding.
// Rotating a floor turns its grain and seams along with the envelope.
function surface(name:string,color:number,metalness:number,roughness:number,grain:string){
  const mat=new T.MeshStandardMaterial({color,metalness,roughness})
  mat.name=name
  receivesSun(mat)
  const sun=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>name
  mat.onBeforeCompile=(shader,renderer)=>{
    sun.call(mat,shader,renderer)
    shader.uniforms.surfaceRain=climate.wetness
    shader.vertexShader='varying vec2 panelUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec3 panelSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 panelPosition=position*panelSize;
      panelUV=vec2(dot(panelPosition.xz,abs(normal.zx)),panelPosition.y);
      if(abs(normal.y)>.5)panelUV=panelPosition.xz;
      #include <project_vertex>`)
    shader.fragmentShader=`
      varying vec2 panelUV;
      uniform float surfaceRain;
      float mottling(vec2 p){
        vec3 v=fract(p.xyx*vec3(.128,.153,.172));
        v+=dot(v,v.yxz+31.7);
        return fract((v.x+v.y)*v.z);
      }
      float mineral(vec2 p){
        vec2 q=floor(p),t=fract(p);t=t*t*(3.-2.*t);
        return mix(mix(mottling(q),mottling(q+vec2(1.,0.)),t.x),
                   mix(mottling(q+vec2(0.,1.)),mottling(q+1.),t.x),t.y);
      }
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 uvM=panelUV;
        float px=length(fwidth(uvM));
        float pores=(mineral(uvM*86.)-.5)*(1.-smoothstep(.005,.026,px));
        float vein=mineral(uvM*vec2(1.6,3.1));
        ${grain}
        roughnessFactor=mix(roughnessFactor,.22,surfaceRain*(.24+.34*vein));
        diffuseColor.rgb*=1.-.12*surfaceRain;
      `)
  }
  return mat
}
function screen(){
  const b=build()
  for(let i=0;i<18;i++){
    const x=(i-8.5)*.22
    b.box(i%3?0x935333:0x754329,x,0,0,.063,6.4,.36)
  }
  for(const y of [-3,0,3])b.box(0x443128,0,y,-.19,4,.089,.08)
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59})
  receivesSun(mat)
  fitShapes.set(mat,b.finish())
  return mat
}
export const cladding={
  screen:screen(),
  brick:surface('Fired red brick',0x975442,.02,.83,`
    vec2 course=uvM/vec2(.236,.082);
    course.x+=.5*mod(floor(course.y),2.);
    vec2 inset=abs(fract(course)-.5);
    float mortar=max(smoothstep(.46,.496,inset.x),smoothstep(.41,.49,inset.y));
    float variation=mottling(floor(course));
    float detail=1.-smoothstep(.035,.15,px);
    diffuseColor.rgb*=1.+.16*pores+detail*(variation-.5)*.57;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.256,.195),mortar*detail*.77);`),
  stone:surface('Shell limestone',0xd4cbb8,.03,.72,`
    vec2 block=uvM/vec2(1.84,.92);
    vec2 edge=abs(fract(block+.5)-.5);
    float joint=(1.-smoothstep(.003,.007+px*.28,min(edge.x,edge.y)))*(1.-smoothstep(.025,.17,px));
    float strata=mineral(vec2(uvM.x*.54,uvM.y*19.+vein*2.));
    diffuseColor.rgb*=.84+.13*mottling(floor(block+.5))+.12*strata+.15*pores-.34*joint;
    roughnessFactor+=.07*pores;`),
  bronze:surface('Weathered bronze',0xba8050,.68,.34,`
    float oxide=smoothstep(.57,.84,mineral(uvM*vec2(13.,1.3))*.52+vein*.48);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.071,.141,.119),oxide*.62);
    roughnessFactor+=.17*oxide+.12*pores;`),
  cedar:surface('Oiled cedar',0x98542e,.01,.51,`
    float grain=mineral(vec2(uvM.x*1.4,uvM.y*27.+vein*1.7));
    diffuseColor.rgb*=.64+.41*grain+.26*vein+.13*pores;`),
  zinc:surface('Blackened zinc',0x46525a,.58,.36,`
    diffuseColor.rgb*=.86+.24*vein+.12*pores;
    roughnessFactor+=.04*vein;`)
}

// Inlaid brass letters on dark enamel. Make the sign face part of the
// building batch so it respects depth, fog and the parcel's demolition.
function lettering(name:string,serif=false){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=128
  const c=canvas.getContext('2d')!
  c.fillStyle='#172026'
  c.fillRect(0,0,1024,128)
  const foil=c.createLinearGradient(0,0,0,128)
  foil.addColorStop(0,'#bc8d5e')
  foil.addColorStop(.46,'#fff2ce')
  foil.addColorStop(1,'#dbaf73')
  c.strokeStyle=c.fillStyle=foil
  c.lineWidth=3
  c.strokeRect(9,8,1006,112)
  c.textBaseline='middle'
  c.textAlign='center'
  c.font=serif?'72px Georgia,serif':'600 65px sans-serif'
  c.fillText(name,512,68,907)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return new T.MeshBasicMaterial({map})
}
export const plaques={
  gateSign:lettering('K A S U M I   /   G A T E'),
  gardenSign:lettering('M O R I    G A L L E R Y',true),
  hotelSign:lettering('H O T E L    N A G I',true)
}
