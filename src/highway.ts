import * as T from 'three'
import {at,highway,unit,nearest} from './geography'
import {raid,blocks,drop,advance,barrier,intercept,canStrike,escapeShot} from './highway-rules'
import {batch} from './vehicle'
import {heat,hotStart,resetPolice,crime,thresholds} from './pursuit'
import {earn} from './garage'
import {bayTraffic,state,raidImpact,steering,strikeEscort} from './drive'

export function highwayHeist(scene:T.Scene,player:T.Group,launch:()=>void,halt:()=>void,exit:()=>void){
  const line=document.getElementById('raidLine')!
  const board=document.getElementById('raidBoard') as HTMLDialogElement
  const title=document.getElementById('raidTitle')!
  const convoy=[bayTraffic[2],bayTraffic[12],bayTraffic[7]]
  const target=convoy[1]
  const group=new T.Group()
  const cube=new T.BoxGeometry()
  const steel=new T.MeshStandardMaterial({color:0x243447,metalness:.64,roughness:.4})
  const gold=new T.MeshBasicMaterial({color:0xffbd30})
  const red=new T.MeshBasicMaterial({color:0xff2410})
  const green=new T.MeshBasicMaterial({color:0x4cffe5})
  function part(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const mesh=new T.Mesh(cube,m)
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    g.add(mesh)
    return mesh
  }
  function station(s:number){
    const g=new T.Group()
    g.position.copy(at(s))
    g.rotation.y=highway[Math.round(s/unit)].angle
    group.add(g)
    return g
  }
  function build(){
    for(const truck of convoy){
      const g=new T.Group()
      truck.root.add(g)
      g.name='security'
      for(const side of [-1,1]){
        part(g,steel,side*.524,1.74,2.41,1.03,2.18,.09)
        part(g,gold,side*.524,1.32,2.47,1,.16,.04)
        part(g,steel,side*.18,1.74,2.52,.09,2.12,.1)
        part(g,red,side*.89,.8,2.49,.21,.28,.08)
        part(g,steel,side*1.08,1.76,.54,.09,2.16,3.58)
        part(g,gold,side*1.14,1.32,.54,.04,.16,3.58)
        for(let i=-1;i<=2;i++)part(g,steel,side*1.16,1.76,i,.08,2.12,.13)
        part(g,truck===target?gold:red,side*.57,2.94,.12,.38,.15,.25)
      }
      batch(g)
    }
    const token=new T.Mesh(new T.OctahedronGeometry(.68),gold)
    group.add(token)
    const walls=blocks.map((s,i)=>{
      const g=station(s)
      for(let j=0;j<4;j++){
        const x=(j*2+.97)*(i?-1:1)
        part(g,steel,x,.54,0,1.93,1.08,.68)
        part(g,red,x,1.24,0,1.82,.15,.13)
        for(const k of [-1,0,1])part(g,gold,x+k*.56,.53,.36,.22,.96,.04).rotation.z=-.45
      }
      batch(g)
      return g
    })
    const gate=station(drop)
    for(const side of [-1,1])part(gate,green,side*8,3,0,.24,6,.24)
    part(gate,green,0,6,0,16,.28,.24)
    batch(gate)
    scene.add(group)
    return {walls,token}
  }
  let props:ReturnType<typeof build>|undefined
  const originals=convoy.map(t=>({lane:t.lane,speed:t.speed}))
  function clear(){
    if(!group.visible || !props)return
    group.visible=false
    raid.active=false
    line.hidden=true
    steering.baySprint=false
    convoy.forEach((t,i)=>{
      Object.assign(t,originals[i])
      t.root.userData.convoy=raid.active
      t.root.getObjectByName('security')!.visible=false
    })
  }
  function begin(){
    board.close()
    launch()
    props??=build()
    group.visible=true
    Object.assign(raid,{active:true,cargo:false,seconds:65,block:0,bonus:0,downs:0,shot:0,notice:0})
    convoy.forEach((t,i)=>{
      Object.assign(t,{s:310+i*16,lane:6.1,speed:20})
      t.root.userData.convoy=raid.active
      t.root.getObjectByName('security')!.visible=true
    })
    props.walls.forEach(g=>g.visible=true)
    props.token.visible=false
    line.hidden=false
    steering.baySprint=true
  }
  document.getElementById('raidStart')!.onclick=begin
  document.getElementById('raidExit')!.onclick=()=>{board.close();exit()}
  board.oncancel=e=>{e.preventDefault();board.close();exit()}
  function pulse(){
    if(!raid.active)return false
    if(!raid.cargo){
      if(intercept(player.position.distanceTo(target.root.position))){
        // The theft pulse fires once. Wait for both escorts to enter range for a double.
        for(const truck of convoy){
          if(truck!==target && canStrike(state.speed,player.position.distanceTo(truck.root.position))
            && strikeEscort(truck,player.position))raid.downs++
        }
        raid.bonus+=raid.downs*150
        raid.notice=raid.downs?2.3:0
        crime(thresholds[raid.downs===2?4:3],0)
        raidImpact(player.position,false)
      }
      return true
    }
    const path=nearest(player.position.x,player.position.z)
    if(heat.cooldown<=0 && barrier(path.s,path.offset,true)){
      if(raid.block===1)hotStart()
      raidImpact(at(blocks[raid.block-1],raid.block===1?3:-3,1),false)
      heat.cooldown=3
      return true
    }
    return false
  }
  function update(dt:number,abort:boolean){
    if(!raid.active || !props)return false
    const p=player.position,path=nearest(p.x,p.z)
    const reason=abort || state.flying || path.dist>12 || state.damage>=100?'Run interrupted':
      heat.banner>0 && heat.outcome.startsWith('Busted')?'Busted':
      !raid.cargo && target.root.userData.hazards?'Shipment wrecked':''
    const result=advance(dt,path.s,target.s,reason)
    if(result){
      clear()
      resetPolice()
      if(result.pay)earn(result.pay)
      halt()
      title.textContent=result.reason+(result.pay && raid.downs?' · '+raid.downs+' KO':'')+(result.pay?' · +'+result.pay+' CR':'')
      board.showModal()
      return true
    }
    props.token.visible=!raid.cargo
    props.token.position.copy(target.root.position).y+=4
    props.token.rotation.y+=dt*3
    raid.shot=escapeShot(path.s)
    raid.notice=Math.max(0,raid.notice-dt)
    const crossed=barrier(path.s,path.offset,false)
    if(crossed && raid.block===1)hotStart()
    if(crossed==='hit')raidImpact(p,true)
    props.walls.forEach((g,i)=>g.visible=i>=raid.block)
    const gap=blocks[raid.block]-path.s
    const distance=Math.round(p.distanceTo(target.root.position))
    const inRange=convoy.filter(t=>t!==target && !t.root.userData.hazards &&
      canStrike(state.speed,p.distanceTo(t.root.position))).length
    const goal=!raid.cargo?(p.distanceTo(target.root.position)<=39?
      'PULSE [B] · '+(inRange?'Steal + '+inRange+' KO':'Steal cargo'):'Gold truck · '+distance+' m'):
      raid.notice>0?raid.downs+' escort KO · +'+raid.downs*150+' CR on delivery':
      gap<225?(gap<=39 && heat.cooldown<=0?'PULSE [B] · Blast':raid.block?'Keep RIGHT':'Keep LEFT')+' · '+Math.round(gap)+' m':
      'Cargo aboard · Drop '+Math.round(drop-path.s)+' m'
    line.textContent=Math.ceil(raid.seconds)+'s  /  '+goal
    return false
  }
  return {board,begin,update,clear,pulse,open(){halt();title.textContent='Highway Heist';board.showModal()}}
}
