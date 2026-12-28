import {spans,targets,fractureDeck,delay} from './paradise-rules.ts'
import {unit} from './geography.ts'

export const escapeGate=2220
export const death={active:false,seconds:78,cleared:0,clean:0,damage:0}
export function beginEscape(){
  Object.assign(death,{active:true,seconds:78,cleared:0,clean:0,damage:0})
}

// Deck age comes from fixed-step bridge physics. Trigger the three fuel
// trailers in order, even if a frame covers multiple ignition times.
export function advanceEscape(dt:number,s:number,damage:number,blast:(id:number)=>void){
  if(!death.active)return
  death.seconds-=dt
  const next=spans[death.cleared]
  if(next && next.age<0 && s>=next.center-48){
    fractureDeck(next.center)
    death.damage=damage
  }
  for(let i=0;i<spans.length*3;i++){
    const t=targets[i]
    if(t.age>=0)t.age+=dt
    else if(spans[t.zone].age>=(i%3)*.23){
      t.age=0
      blast(i)
    }
  }
  if(next && next.age>=0 && next.age<delay && s>=next.end*unit){
    death.cleared++
    if(damage<=death.damage)death.clean++
  }
}
export function resolveEscape(s:number,reason=''){
  if(!death.active)return
  const failure=reason || (death.seconds<=0?'Time expired':'')
  if(!failure && (s<escapeGate || death.cleared<spans.length))return
  death.active=false
  return {title:failure || 'Highway escaped',pay:failure?0:900+75*death.clean+10*Math.floor(death.seconds)}
}
