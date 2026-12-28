import { crewDispatch, heat, activeBlock } from './pursuit'
import { escapePrizes, getaway, pursuitTiers } from './crew-chase'
import * as T from 'three'
import { car } from './car'
import { batch } from './vehicle'
import { garage, earn } from './garage'
import { gps, setGoal, distance } from './city-gps'
import { challenger, crossTime, crewRoutes, prize, unlocked } from './crew-course'

export function cityCrews(scene:T.Scene, launch:(start:{x:number;z:number})=>void,
  notify:(text:string,seconds:number)=>void) {
  const board=document.getElementById('crewGrid')!
  const times=garage.streetTimes
  const escape=getaway()
  const toggle=document.getElementById('crewPolice')!
  let police=true, pursuit=false
  toggle.onclick=()=>{ police=!police; labels() }
  let rival:ReturnType<typeof car>|undefined
  let race:ReturnType<typeof challenger>|undefined
  let choice=0, running=false, elapsed=0, gap=0
  const previous = new T.Vector3()
  const gate=new T.Mesh(new T.PlaneGeometry(21,3),new T.MeshBasicMaterial({
    transparent:true,opacity:.76,depthWrite:false
  }))
  gate.rotation.x=-Math.PI/2
  gate.visible=false
  scene.add(gate)
  function retire() {
    if (gps.goal===race?.course.goal) setGoal(null)
    race=undefined
    if(rival)rival.root.visible=false
    gate.visible=false
  }
  function start(i:number) {
    if (!unlocked(i,times))return
    retire()
    escape.clear()
    pursuit=police
    choice=i
    const spec=crewRoutes[i]
    race=challenger(i)
    running=false
    elapsed=gap=0
    const {start,goal}=race.course
    launch(start)
    previous.set(start.x,0,start.z)
    setGoal(goal)
    if(!rival){
      rival=car(spec.color,true)
      batch(rival.body)
      scene.add(rival.root)
    }
    rival.paint.color.set(spec.color)
    rival.root.position.set(start.x-5.1,0,start.z)
    rival.root.rotation.set(0,0,0)
    rival.root.visible=true
    gate.position.set(goal.x,.085,goal.z)
    gate.material.color.set(spec.color)
    gate.visible=true
    notify(pursuit ? 'Police inbound · Stay grounded' : 'Accelerate to start · Any street · No flight',3)
  }
  function labels(){
    toggle.setAttribute('aria-pressed',String(police))
    toggle.textContent=police?'Police chase · ON':'Police chase · OFF'
    document.getElementById('mapNote')!.textContent=police
      ? 'Win on the ground, then lose police in 60s for extra credits. Pulse jams the helicopter.'
      : 'Race north across the finish line. No flight. Normal street laws apply.'
    board.replaceChildren()
    crewRoutes.forEach((spec,i)=>{
      const b=document.createElement('button')
      b.disabled=!unlocked(i,times)
      b.style.setProperty('--crew',spec.color)
      const title=document.createElement('strong'),route=document.createElement('span')
      title.textContent=(i===2?'BOSS · ':'')+spec.driver+' / '+spec.name
      route.textContent=spec.start+' → '+spec.finish
      const tag=document.createElement('small')
      tag.textContent=b.disabled?'Beat '+crewRoutes[i-1].driver: (times[i]? times[i].toFixed(1)+'s · ':'')+'+'+prize(i,times)+' CR'
      if(police){
        const extra=document.createElement('em')
        extra.textContent='★'.repeat(pursuitTiers[i])+'  +'+escapePrizes[i]+' escape'
        tag.append(extra)
      }
      b.append(title,route,tag)
      b.onclick=()=>start(i)
      board.append(b)
    })
  }
  function tick(dt:number,p:T.Vector3,speed:number,invalid:boolean){
    if(escape.prize){
      const reward=escape.step(dt,heat.result,!!heat.level,invalid)
      if(reward!==undefined){
        heat.crew=false
        if(reward)earn(reward)
        notify(reward?'Clean getaway · +'+reward+' CR':'Escape bonus lost · Race prize kept',4)
      }
    }
    if(!race||!rival)return
    const {goal,start}=race.course
    if(gps.goal!==goal||invalid||heat.result==='busted'){
      retire()
      heat.crew=false
      notify(heat.result==='busted'?'Busted · Race lost':'Crew race cancelled',2)
      return
    }
    if(!running && Math.abs(speed)<.5 && distance(p,start)<1)return
    if(!running && pursuit)crewDispatch(pursuitTiers[choice])
    running=true
    const other=race.advance(dt,p,activeBlock())
    elapsed=other.elapsed
    rival.root.position.set(other.x,0,other.z)
    rival.root.rotation.y=other.yaw
    for(const wheel of rival.wheels)wheel.rotation.x=-other.d/.37
    const spec=crewRoutes[choice]
    const time=crossTime(previous,p,goal,elapsed,dt)
    previous.copy(p)
    // Compare distance remaining along the street grid, including alternate routes.
    gap=Math.round(Math.abs(p.x-goal.x)+Math.abs(p.z-goal.z)-
      Math.abs(other.x-goal.x)-Math.abs(other.z-goal.z))
    if(time===Infinity && other.finish===Infinity)return
    retire()
    heat.crew=false
    if(time>other.finish)return notify(spec.driver+' wins · Rematch in City map › Crews',4)
    const credits=prize(choice,times)
    const unlock=!times[choice] && crewRoutes[choice+1]
    times[choice]=Math.min(times[choice]||Infinity,time)
    earn(credits)
    if(pursuit){
      if(!heat.level)crewDispatch(pursuitTiers[choice])
      heat.crew=true
      escape.start(choice)
    }
    notify('Win · '+time.toFixed(2)+'s · +'+credits+' CR'+(unlock?' · '+unlock.driver+' unlocked':''),pursuit?3:5)
  }
  return {labels,tick,escape,get active(){return !!race},get status(){
    const driver=crewRoutes[choice].driver
    if (!running) return driver+' · Ready'
    if (Math.abs(gap)<4) return driver+' · Even'
    return (gap>0 ? driver+' leads ' : 'You lead ')+Math.abs(gap)+'m'
  }}
}
