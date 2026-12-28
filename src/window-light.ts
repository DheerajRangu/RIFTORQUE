import * as T from 'three'

// Finite strips are sampled at the pedestrian's feet. Blend neighbouring
// windows so the key light turns smoothly around a corner.
type Strip = {x:number,z:number,nx:number,nz:number,owner:string,style:number}
const strips:Strip[]=[]
const hues=[0xffbf85,0xb1daff,0xffdbab,0xc1cdff].map(hex=>new T.Color(hex))
let brightness=0, open=true
let rubble:ReadonlyMap<string,unknown>=new Map()
export const windows={
  clear(){strips.length=0},
  add(x:number,z:number,nx:number,nz:number,owner:string,style:number){
    strips.push({x,z,nx,nz,owner,style})
  },
  update(day:number,power:number,trading:boolean,ruins:ReadonlyMap<string,unknown>){
    brightness=power*(1-.89*day)
    open=trading
    rubble=ruins
  },
  sample(p:T.Vector3,key:T.Vector3,energy:T.Vector3){
    key.set(0,0,0)
    energy.set(0,0,0)
    if(!brightness)return
    let sum=0
    for(const s of strips){
      const dx=s.x-p.x,dz=s.z-p.z
      if(Math.abs(dx)>17||Math.abs(dz)>17)continue
      const across=-(dx*s.nx+dz*s.nz)
      if(across<-.2||across>10)continue
      const along=dx*s.nz-dz*s.nx
      const end=Math.max(0,Math.abs(along)-5)
      const distance=across*across+end*end
      if(distance>=100||rubble.has(s.owner))continue
      const strength=(1-distance*.01)**2/(1+.095*distance)*(!open&&s.style%2?.14:1)
      const hue=hues[s.style]
      const offset=T.MathUtils.clamp(along,-5,5)
      key.x+=(dx-offset*s.nz)*strength
      key.z+=(dz+offset*s.nx)*strength
      key.y+=1.55*strength
      energy.x+=hue.r*strength
      energy.y+=hue.g*strength
      energy.z+=hue.b*strength
      sum+=strength
    }
    key.normalize()
    energy.multiplyScalar(brightness*1.65/(1+.56*sum))
  }
}
