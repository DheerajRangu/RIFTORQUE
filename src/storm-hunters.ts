import * as T from 'three'
import {hunt,beginFury,eyeX,beginHunt,hazards,eyeZ,chase,finishHunt,shield,shelter} from './hunt-rules'
import {car} from './car'
import {batch} from './vehicle'
import {state,steering,hazardImpact} from './drive'
import {weather,air} from './forecast'
import {earn} from './garage'

function build(scene:T.Scene){
  const root=new T.Group()
  scene.add(root)
  const vehicle=car('#f79337',false,3)
  batch(vehicle.body)
  const lifted=[vehicle.root.clone(),vehicle.root.clone()]
  root.add(...lifted)
  const bolt=new T.Group()
  const electric=new T.MeshBasicMaterial({color:0xb0ecff})
  const cube=new T.BoxGeometry()
  const up=new T.Vector3(0,1,0)
  let a=new T.Vector3()
  for(let i=1;i<=30;i++){
    const b=new T.Vector3(Math.sin(i*12.3)*2,i*2.5,Math.sin(i*4)*2)
    const part=new T.Mesh(cube,electric)
    part.position.lerpVectors(a,b,.5)
    part.scale.set(.48,a.distanceTo(b)+.15,.48)
    part.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
    bolt.add(part)
    if(i%5===2){
      const branch=part.clone()
      branch.scale.set(.16,5,.16)
      branch.rotation.z=i%2?.75:-.75
      branch.position.x+=i%2?-1.6:1.6
      bolt.add(branch)
    }
    a=b
  }
  batch(bolt)
  const zone=new T.Mesh(new T.PlaneGeometry(10,9),new T.MeshBasicMaterial({
    color:0xff431b,transparent:true,opacity:.62,depthWrite:false}))
  zone.rotation.x=-Math.PI/2
  const green=new T.MeshBasicMaterial({color:0x61ffe3})
  const gate=new T.Group()
  for(const side of [-1,1]){
    const post=new T.Mesh(cube,green)
    post.scale.set(.25,6,.25)
    post.position.set(side*9,3,shelter)
    gate.add(post)
  }
  const bar=new T.Mesh(cube,green)
  bar.scale.set(18, .3,.3)
  bar.position.set(0,6,shelter)
  gate.add(bar)
  batch(gate)
  const ring=new T.Mesh(new T.TorusGeometry(3,.065,5,40),green)
  ring.rotation.x=Math.PI/2
  root.add(vehicle.root,bolt,zone,gate,ring)
  return {root,lifted,vehicle:vehicle.root,bolt,zone,ring}
}

export function stormHunters(scene:T.Scene,player:T.Group,launch:()=>void,halt:()=>void,exit:()=>void){
  const line=document.getElementById('huntLine')!
  const board=document.getElementById('huntBoard') as HTMLDialogElement
  const title=document.getElementById('huntTitle')!
  let view:ReturnType<typeof build>|undefined
  let feedback='',until=0
  function clear(){
    if(!view?.root.visible)return
    view.root.visible=false
    hunt.active=false
    steering.reserveLane=false
    line.hidden=true
  }
  let fury=false
  function begin(){
    board.close()
    launch()
    if(fury)beginFury()
    else beginHunt()
    steering.reserveLane=true
    view??=build(scene)
    view.root.visible=true
    line.hidden=false
    until=0
  }
  document.getElementById('huntStart')!.onclick=()=>{fury=false;begin()}
  document.getElementById('furyStart')!.onclick=()=>{fury=true;begin()}
  document.getElementById('huntExit')!.onclick=()=>{board.close();exit()}
  board.oncancel=e=>{e.preventDefault();board.close();exit()}
  function update(dt:number,abort:boolean){
    if(!hunt.active||!view)return false
    const {x,z}=player.position
    const scanned=hunt.scan
    const side=eyeX()>0?1:-1
    const crossing=chase(dt,x,z)
    if(!scanned&&hunt.scan){feedback='Scan complete · Head north';until=hunt.time+1.5}
    if(crossing && hunt.fury){
      if(crossing==='hit')hazardImpact(0,side)
      feedback=crossing==='hit'?'Debris hit · Hull −10%':crossing==='blocked'?'Shield held':'Clean dodge'
      until=hunt.time+1.2
    }else if(crossing){
      const h=hazards[hunt.step-1]
      if(crossing==='hit')hazardImpact(h.bolt?2:0,h.side)
      if(h.bolt)air.thunderAt=.25
      feedback=crossing==='hit'?'Impact · Hull −10%':crossing==='blocked'?'Shield blocked impact':'Clean dodge'
      until=hunt.time+1
    }
    const result=finishHunt(abort||state.flying||Math.abs(x)>12||z>1160?'Off course':state.damage>=100?'Wrecked':'')
    if(result){
      clear()
      if(result.pay)earn(result.pay)
      halt()
      title.textContent=result.title+(result.pay?' · +'+result.pay+' CR':'')
      board.showModal()
      return true
    }
    const {ring,bolt,vehicle,zone}=view
    view.lifted.forEach((car,i)=>{
      car.visible=Math.abs(z-eyeZ())<250
      const angle=hunt.time*(1.65+i*.35)+i*Math.PI
      car.position.set(eyeX()+9*Math.sin(angle),6+i*6+3*Math.sin(angle*.82),eyeZ()+9*Math.cos(angle))
      car.rotation.set(angle*.52,angle,angle*.73)
    })
    ring.position.set(x,.45,z)
    ring.visible=hunt.shield>0
    vehicle.visible=zone.visible=bolt.visible=false
    if(hunt.fury){
      const gap=z-eyeZ(), close=gap<155 && hunt.step<4
      const eta=gap/Math.max(10,state.speed)
      const avoid=eyeX(hunt.time+Math.min(eta,2))>0?'LEFT':'RIGHT'
      const hint=until>hunt.time?feedback:close?
        (eta<1.25 && !hunt.cooldown?'PULSE NOW':avoid)+' · '+Math.ceil(gap)+' m':
        hunt.step===4?'Shelter · '+Math.ceil(z-shelter)+' m':'Vortex '+(hunt.step+1)+'/4 · '+Math.ceil(gap)+' m'
      line.textContent=Math.ceil(50-hunt.time)+'s / '+hint+' / '+(hunt.shield?'Guard':hunt.safe+' safe')
      line.classList.toggle('danger',close&&!hunt.shield)
      return false
    }
    const h=hazards[hunt.step]
    const d=h?z-h.z:Infinity
    const close=d<160
    if(close){
      const u=Math.min(1,d/155)
      zone.visible=true
      zone.position.set(4.5*h.side,.085,h.z)
      if(h.bolt){
        bolt.visible=d<100 && !!weather.flash
        bolt.position.set(h.side*4,0,h.z)
      }else{
        vehicle.visible=true
        vehicle.position.set(h.side*(3+5*u),1+10*Math.sin(u*1.86),h.z)
        vehicle.rotation.set(u*7,1.57+u*4,u*5)
      }
    }
    const hint=until>hunt.time?feedback:!hunt.scan?'Scan within 35 m · '+Math.round(Math.hypot(x,z-eyeZ()))+' m':
      close?(h.bolt?'Lightning':'Flying car')+' · '+(h.side>0?'LEFT':'RIGHT')+' · '+Math.ceil(d)+' m':
      'Shelter · '+Math.ceil(z-shelter)+' m'
    const power=hunt.shield>0?'Shield '+hunt.shield.toFixed(1):hunt.cooldown>0?'Wait '+hunt.cooldown.toFixed(1):'Pulse [B]'
    line.textContent=Math.ceil(65-hunt.time)+'s / '+hint+' / '+power
    line.classList.toggle('danger',close && hunt.shield<=0)
    return false
  }
  return {board,begin,clear,update,shield,open(){halt();title.textContent='Storm Hunters';board.showModal()}}
}
