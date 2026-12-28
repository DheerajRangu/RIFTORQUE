import * as T from 'three'
import { nearLane } from './basin-map'
import type { Mat, Put } from './scenery'

// One instanced patch per site. Build inclined strata and clumps of curved
// leaves once per expedition. Never consume the obstacle generator's seed.
export function shoulders(id:number,path:T.Vector3[],mat:Mat,put:Put){
  if ([8,11,14].includes(id)) return // engineered aprons
  let seed=4177+id
  const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const vertices:number[]=[], colors:number[]=[]
  const v=new T.Vector3()
  const tint=new T.Color()
  function point(x:number,y:number,z:number,light:number){
    vertices.push(x,y,z)
    colors.push(tint.r*light,tint.g*light,tint.b*light)
  }
  const palette=[0,0xba7847,0xb8cad7,0x777361,0x988363,0x68513d,0x433a3e,
    0x867496,0,0x8a8990,0x9e4c2f,0,0x6c9689,0xfedcc3]
  const stone=new T.IcosahedronGeometry(1,0).attributes.position
  for(let j=0;j<11;j++){
    const scale=.08+random()**3*.46
    const x=(random()-.5)*3,z=(random()-.5)*4.8
    const tilt=random()-.5
    tint.setHex(palette[id]).multiplyScalar(.54+random()*.95)
    for(let i=0;i<stone.count;i++){
      v.fromBufferAttribute(stone,i)
      const h=v.y*.68+tilt*v.z
      point(x+v.x*scale,scale*(.19+h),z+v.z*scale*1.36,.66+h*.5)
    }
  }
  const leaves=[1,3,4,5,12,13].includes(id)
  if(leaves){
    const color=id===1?0xc6a15f:id===12?0x4aab91:id===13?0xf792b8:0x779149
    for(let j=0;j<4;j++){
      const x=(random()-.5)*2.6,z=(random()-.5)*4
      for(let i=0;i<14;i++){
        const angle=i*2.4,dx=Math.sin(angle),dz=Math.cos(angle)
        const h=(.24+random()*.58)*(id===12?1.75:1)
        const reach=.1+.59*(i/14), w=(id===1?.066:.038)*(.6+random())
        tint.setHex(color).multiplyScalar(random()*.88+.58)
        const base=(side:number)=>point(x+dx*.07+side*w*dz,-.061,z+dz*.07-side*w*dx,.18)
        const mid=(side:number)=>point(x+dx*reach*.43+side*w*dz,h*.6,z+dz*reach*.43-side*w*dx,.69)
        base(-1); base(1); mid(1)
        base(-1); mid(1); mid(-1)
        mid(-1); mid(1); point(x+dx*reach,h,z+dz*reach,1.21)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  mat('shoulder','#ffffff',geo)
  for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],angle=Math.atan2(b.x-a.x,b.z-a.z)
    for(const side of [-1,1]){
      if(random()<.24)continue
      const d=side*(16.1+random()*3.4),t=random()
      const x=a.x+(b.x-a.x)*t+d*Math.cos(angle)
      const z=a.z+(b.z-a.z)*t-d*Math.sin(angle)
      if(id===1 && nearLane(x,z,14))continue
      const k=.52+random()*.73
      put('shoulder',x,0,z,k,k*(.66+random()*.65),k,angle+.34*random())
    }
  }
}
