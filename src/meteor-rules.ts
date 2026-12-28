export const refuge = 2080
export const meteor = {active:false, seconds:48, shield:0, cooldown:0, clean:0}
export const sites = [-4,3,-2,5,-5,2,-3].map((lane,i)=>({
  lane, s:480+i*235, age:-Infinity, wave:false, crater:false, passed:false,
}))
export function startMeteor(){
  Object.assign(meteor,{active:true,seconds:48,shield:0,cooldown:0,clean:0})
  for(const site of sites) Object.assign(site,{age:-Infinity,wave:false,crater:false,passed:false})
}
export function guard(){
  if(!meteor.active || meteor.cooldown>0)return false
  meteor.shield=1.65
  meteor.cooldown=3.4
  return true
}
export function advanceMeteor(dt:number,s:number,lane:number,impact:(index:number)=>void){
  if(!meteor.active)return 0
  meteor.seconds-=dt
  meteor.shield=Math.max(0,meteor.shield-dt)
  meteor.cooldown=Math.max(0,meteor.cooldown-dt)
  let damage=0
  for(const [i,site] of sites.entries()){
    const gap=site.s-s
    if(gap>135 && site.age===-Infinity)continue
    if(site.age===-Infinity)site.age=-1.2
    const before=site.age
    site.age+=dt
    if(site.age<0)continue
    if(before<0)impact(i)
    const distance=Math.hypot(gap,lane-site.lane)
    if(!site.wave && distance<=Math.min(32,site.age*56+2)){
      site.wave=true
      if(!meteor.shield)damage+=7
    }
    if(!site.crater && distance<=4.3){
      site.crater=true
      if(!meteor.shield)damage+=20
    }
    if(!site.passed && gap< -6){
      site.passed=true
      if(!site.crater)meteor.clean++
    }
  }
  return damage
}
export function resolveMeteor(s:number,failure=''){
  if(!meteor.active)return
  const loss=failure || (meteor.seconds<=0?'Time expired':'')
  if(!loss && s<refuge)return
  meteor.active=false
  return {title:loss||'Evacuated',pay:loss?0:1000+meteor.clean*120+Math.floor(meteor.seconds)*10}
}
