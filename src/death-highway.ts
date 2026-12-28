import * as T from 'three'
import {at,highway,nearest,unit} from './geography'
import {death,beginEscape,advanceEscape,resolveEscape,escapeGate} from './death-rules'
import {spans,delay} from './paradise-rules'
import {state,steering,blastTank} from './drive'
import {heat,crime,thresholds,hotStart,resetPolice} from './pursuit'
import {earn} from './garage'
import {wreck} from './overboard'

export function deathHighway(scene:T.Scene,player:T.Group,launch:()=>void,halt:()=>void,exit:()=>void){
  const board=document.getElementById('deathBoard') as HTMLDialogElement
  const title=document.getElementById('deathTitle')!
  const line=document.getElementById('deathLine')!
  const gate=new T.Group()
  const lamp=new T.MeshBasicMaterial({color:0x51ffe0})
  for(const side of [-1,1]){
    const post=new T.Mesh(new T.BoxGeometry(.32,6,.32),lamp)
    post.position.set(side*8,3,0)
    gate.add(post)
  }
  const cross=new T.Mesh(new T.BoxGeometry(16, .35,.35),lamp)
  cross.position.y=6
  gate.add(cross)
  gate.position.copy(at(escapeGate))
  gate.rotation.y=highway[Math.round(escapeGate/unit)].angle
  scene.add(gate)
  gate.visible=false
  let level=0
  function clear(){
    if(!gate.visible)return
    death.active=false
    gate.visible=false
    line.hidden=true
    steering.baySprint=false
  }
  function begin(){
    board.close()
    launch()
    beginEscape()
    level=0
    gate.visible=steering.baySprint=true
    line.hidden=false
  }
  document.getElementById('deathStart')!.onclick=begin
  document.getElementById('deathExit')!.onclick=()=>{board.close();exit()}
  board.oncancel=e=>{e.preventDefault();board.close();exit()}
  function update(dt:number,abort:boolean){
    if(!death.active)return false
    const p=player.position,path=nearest(p.x,p.z)
    if(wreck.active && wreck.wet<.8){
      line.textContent='Bridge lost · Going under'
      return false
    }
    advanceEscape(dt,path.s,state.damage,blastTank)
    if(!level && death.cleared>=2){crime(thresholds[3],0);level=4}
    if(level===4 && path.s>=1580){hotStart();level=5}
    const next=spans[death.cleared]
    const reason= wreck.active?'Lost at sea':abort || state.flying || path.dist>12?'Off course':
      state.damage>=100?'Wrecked':heat.banner>0 && heat.outcome.startsWith('Busted')?'Busted':
      next && next.age>=delay?'Bridge cut off':''
    const result=resolveEscape(path.s,reason)
    if(result){
      clear()
      resetPolice()
      if(result.pay)earn(result.pay)
      halt()
      title.textContent=result.title+(result.pay?' · +'+result.pay+' CR':'')
      board.showModal()
      return true
    }
    const warning=next && next.age>=0
    const hint=warning?'BOOST · '+(delay-next.age).toFixed(1)+'s · '+Math.ceil(next.end*unit-path.s)+' m':
      next?'Tankers in '+Math.ceil(next.center-48-path.s)+' m':'Exit in '+Math.ceil(escapeGate-path.s)+' m'
    line.classList.toggle('danger',warning)
    line.textContent=Math.ceil(death.seconds)+'s / '+death.cleared+' of 6 · '+hint
    return false
  }
  return {begin,clear,update,board,open(){halt();title.textContent='Death Highway';board.showModal()}}
}
