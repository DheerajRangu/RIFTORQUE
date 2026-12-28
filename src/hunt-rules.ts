export const shelter=-890
export const hazards=[
  {z:460,side:1,bolt:false},
  {z:180,side:-1,bolt:true},
  {z:-100,side:-1,bolt:false},
  {z:-380,side:1,bolt:true},
  {z:-660,side:1,bolt:false},
]
const initial=()=>({active:false,fury:false,time:0,scan:false,shield:0,cooldown:0,step:0,safe:0,x:2.55,z:1110})
export const hunt=initial()
export const fronts=[800,320,-160,-640]
export const eyeX=(t=hunt.time,i=hunt.step)=>hunt.fury?6.8*Math.sin(t*.93+i*2.2):0
export const eyeZ=()=>hunt.fury?(fronts[hunt.step]??-1500):940-hunt.time*16
export function beginFury(){beginHunt();hunt.fury=true}
export function beginHunt(){Object.assign(hunt,initial(),{active:true})}
export function shield(){
  if(!hunt.active || hunt.cooldown>0)return false
  hunt.shield=1.7
  hunt.cooldown=3
  return true
}
export function chase(dt:number,x:number,z:number){
  if(!hunt.active)return
  hunt.time+=dt
  hunt.shield=Math.max(0,hunt.shield-dt)
  hunt.cooldown=Math.max(0,hunt.cooldown-dt)
  if(hunt.fury){
    const front=fronts[hunt.step]
    const crosses=hunt.z>front && z<=front
    const k=crosses?(hunt.z-front)/(hunt.z-z):0
    const offset=Math.abs(hunt.x+(x-hunt.x)*k-eyeX(hunt.time-dt*(1-k)))
    hunt.x=x
    hunt.z=z
    if(!crosses)return
    hunt.step++
    const result=offset>5?'clear':hunt.shield>0?'blocked':'hit'
    if(result!=='hit')hunt.safe++
    return result
  }
  if(Math.hypot(x,z-eyeZ())<=35)hunt.scan=true
  const h=hazards[hunt.step]
  let result:'hit'|'blocked'|'clear'|undefined
  if(h && hunt.z>h.z && z<=h.z){
    const at=hunt.x+(x-hunt.x)*(hunt.z-h.z)/(hunt.z-z)
    result=at*h.side<-.75?'clear':hunt.shield>0?'blocked':'hit'
    if(result!=='hit')hunt.safe++
    hunt.step++
  }
  hunt.x=x
  hunt.z=z
  return result
}
export function finishHunt(reason:string){
  if(!hunt.active)return
  if(hunt.fury){
    const loss=reason || (hunt.time>=50?'Time expired':'')
    if(!loss && (hunt.z>shelter || hunt.step<fronts.length))return
    hunt.active=false
    return {title:loss||'Storm survived',pay:loss?0:950+hunt.safe*160+Math.floor(50-hunt.time)*12}
  }
  const failure=reason || (hunt.time>=65?'Time expired':!hunt.scan && eyeZ()<510?'Tornado lost':'')
  if(!failure && (hunt.z>shelter || !hunt.scan || hunt.step!==hazards.length))return
  hunt.active=false
  return {title:failure||'Storm data delivered',pay:failure?0:750+hunt.safe*90+Math.floor(65-hunt.time)*10}
}
