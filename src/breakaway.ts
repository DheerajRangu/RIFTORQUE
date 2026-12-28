import * as T from 'three'
import {car,canvas,texture} from './car'
import {batch} from './vehicle'
import {blockade,sideExit,exitLane} from './midnight'

export function roadblock(tunnel:T.Group,pad:T.Group){
  const root=new T.Group()
  const patrol=car('#121d2b',false,2,true)
  batch(patrol.body)
  patrol.root.rotation.y=Math.PI/2
  patrol.root.position.z=260-blockade
  root.add(patrol.root)
  const cube=new T.BoxGeometry()
  const lamps=[0xff1938,0x248aff].map((color,i)=>{
    const lamp=new T.Mesh(cube,new T.MeshBasicMaterial({color}))
    lamp.scale.set(.25,.17,.68)
    lamp.position.set(0,1.44,i?.35:-.35)
    patrol.root.add(lamp)
    const spill=new T.Mesh(new T.PlaneGeometry(6,4),new T.MeshBasicMaterial({
      color,transparent:true,opacity:.24,depthWrite:false,blending:T.AdditiveBlending
    }))
    spill.rotation.x=-Math.PI/2
    spill.position.set(i?1:-1,.035,patrol.root.position.z+1)
    root.add(spill)
    return {lamp,spill}
  })
  const exit=pad.clone()
  exit.position.set(exitLane,0,260-sideExit)
  exit.visible=true
  root.add(exit)
  for(const [z,x,label,color] of [[260-blockade,0,'‹   POLICE   ›','#ff714b'],[260-sideExit,exitLane,'EXIT   /   450','#76ffcb']] as const){
    const ctx=canvas(512,96)
    ctx.fillStyle='#091623'
    ctx.fillRect(0,0,512,96)
    ctx.fillStyle=color
    ctx.font='bold 64px sans-serif'
    ctx.textAlign='center'
    ctx.fillText(label,256,70)
    const sign=new T.Mesh(new T.PlaneGeometry(6,1.12),new T.MeshBasicMaterial({map:texture(ctx)}))
    sign.position.set(x,4.05,z)
    root.add(sign)
  }
  tunnel.add(root)
  return {root,flash(t:number){
    lamps.forEach(({lamp,spill},i)=>lamp.visible=spill.visible=Math.floor(t*7)%2===i)
  }}
}
