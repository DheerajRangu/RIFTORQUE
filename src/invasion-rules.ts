export const approach={x:815,z:1240,altitude:98}
export const ships=[840,340,-160,-660]
export const exitZ=-1030
const initial=()=>({active:false,time:0,index:0,broken:0,lock:0,freed:false,burst:0,x:approach.x,y:approach.altitude,z:approach.z})
export const invasion=initial()
export function beginInvasion(){Object.assign(invasion,initial(),{active:true})}
export function inRange(){
  const s=invasion
  return s.active && !s.freed && s.index<ships.length && Math.abs(s.z-ships[s.index])<=145
}
export function disrupt(){
  if(!inRange())return false
  invasion.freed=true
  invasion.broken++
  invasion.lock=0
  invasion.burst=.65
  return true
}
export function advanceInvasion(dt:number,x:number,y:number,z:number,failure=''){
  const s=invasion
  if(!s.active)return
  s.time+=dt
  s.burst=Math.max(0,s.burst-dt)
  const previous=s.z
  const lastX=s.x,lastY=s.y
  s.x=x
  s.y=y
  s.z=z
  const ship=ships[s.index]
  const distance=z-ship
  if(!s.freed && Math.abs(distance)<70)s.lock+=dt
  else s.lock=0
  const hit=!s.freed && distance<=0 && previous>ship
  if(distance< -70){
    s.index++
    s.freed=false
    s.lock=0
  }
  const reason=failure || (s.time>=60?'Out of time':s.lock>=3?'Captured':
    Math.abs(x-approach.x)>96 || y>145 || y<45 || z>approach.z+70?'Outside flight corridor':
    s.broken+ships.length-s.index<3?'Too many locks missed':'')
  if(!reason && z>exitZ)return {hit}
  const t=(previous-exitZ)/(previous-z)
  s.active=false
  const missed=!Number.isFinite(t)||Math.hypot(lastX+(x-lastX)*t-approach.x,lastY+(y-lastY)*t-approach.altitude)>35
  const loss=reason || (missed?'Missed extraction ring':'')
  return {hit:false,title:loss||'Invasion escaped',pay:loss?0:1000+(s.broken-3)*300+Math.floor(60-s.time)*10}
}
