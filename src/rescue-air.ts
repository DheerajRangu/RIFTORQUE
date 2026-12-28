import { handoff } from './evacuation'
import * as T from 'three'
import { aircraft } from './air-patrol'
import { batch } from './vehicle'

// Local to the emergency convoy. Approach along the avenue, lower the
// medical case inside the cordon, retract the cable, and return upstream.
export function reliefFlight(parent:T.Group) {
  const group=new T.Group()
  group.name='Rescue 119'
  group.visible=false
  const {hull, rotor, tail}=aircraft(true)
  const line=new T.Mesh(new T.CylinderGeometry(.027,.027,1,6),
    new T.MeshStandardMaterial({color:0x272d35,metalness:.65}))
  const supply=new T.Group()
  supply.name='Medical case'
  const white=new T.MeshStandardMaterial({color:0xe8ece6})
  const red=new T.MeshStandardMaterial({color:0xe13718})
  const shell=new T.BoxGeometry()
  function bar(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {
    const o=new T.Mesh(shell,mat)
    o.scale.set(w,h,d)
    o.position.set(x,y,z)
    supply.add(o)
  }
  bar(red,0,0,0,1.02,.68,.77)
  bar(white,0,.29,0,1.06,.09,.81)
  for(const side of [-1,1]){
    bar(white,0,0,side*.39,.32,.09,.02)
    bar(white,0,0,side*.39,.09,.32,.02)
    bar(white,side*.52,0,0,.02,.09,.32)
    bar(white,side*.52,0,0,.02,.32,.09)
  }
  batch(supply)
  supply.scale.setScalar(.58)
  group.add(hull,line,supply)
  parent.add(group)
  const smooth=T.MathUtils.smoothstep
  return (t:number)=>{
    group.visible=t>=0 && t<25
    if(!group.visible)return
    const approach=1-smooth(t,0,9)
    const depart=smooth(t,17,25)
    const hoist=smooth(t,9,14)-smooth(t,14,17)
    const y=21+approach*27+depart*31+.18*Math.sin(t*2)
    const z=.25+approach*137+depart*137
    hull.position.set(5.47,y,z)
    hull.rotation.set(-.09*Math.sin(Math.PI*approach),Math.PI*smooth(t,15,18),.026*Math.sin(t*1.5),'YXZ')
    hull.visible=t<24
    rotor.rotation.y=t*31
    tail.rotation.x=t*43
    const end=T.MathUtils.lerp(y-1.48,.406,hoist)
    line.visible=hoist>.002
    line.scale.y=y-1.45-end
    line.position.set(5.47,(y-1.45+end)/2,z)
    if (t < 14) supply.position.set(5.47,end-.196,z)
    else {
      const kit=handoff(t)
      supply.position.set(kit.x,kit.y,kit.z)
    }
    supply.visible=t<23
  }
}
