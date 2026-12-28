export const raid = {active:false, cargo:false, seconds:65, block:0, bonus:0,downs:0,shot:0,notice:0}
export const blocks=[940,1450]
export const drop=1820
export const strikeRange=46
export function canStrike(speed:number,distance:number){
  return speed*3.6>=120 && distance<=strikeRange
}
export function escapeShot(s:number){
  if(!raid.active || !raid.cargo)return 0
  const t=Math.min(1,Math.max(0,(s-drop+190)/165))
  return t*t*(3-2*t)
}
export function intercept(distance:number){
  if(!raid.active || raid.cargo || distance>39)return false
  raid.cargo=true
  return true
}
export function barrier(s:number,offset:number,pulse:boolean){
  const gap=blocks[raid.block]-s
  if(!raid.active || !raid.cargo || !Number.isFinite(gap))return
  if(pulse && gap>=0 && gap<=39){
    raid.block++
    raid.bonus+=100
    return 'blast'
  }
  if(!pulse && gap<=3){
    const safe=raid.block===0 ? offset< -1.5 : offset>1.5
    raid.block++
    return safe?'clear':'hit'
  }
}
export function advance(dt:number,s:number,target:number,reason:string){
  if(!raid.active)return
  raid.seconds-=dt
  const failure=reason || (raid.seconds<=0?'Time expired':!raid.cargo && (target>=890 || s-target>52)?'Convoy lost':'')
  if(!failure && (s<drop || !raid.cargo))return
  raid.active=false
  return {reason:failure || 'Cargo delivered',pay:failure?0:800+raid.bonus+Math.floor(raid.seconds)*10}
}
