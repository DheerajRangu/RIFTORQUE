import { garage, cars, earn } from './garage.ts'

export const crews = [
  {name:'Ember Dogs', driver:'Ren', car:1, time:5.15, curve:1.64, payout:180},
  {name:'Glass Tide', driver:'Aya', car:3, time:4.4, curve:2.1, payout:260},
  {name:'Zero Hour', driver:'Kei', car:6, time:3.92, curve:1.85, payout:420},
]
export const tunnelCrews=[
  {name:'Night Relay',driver:'Mika',car:4,time:12.4,curve:1.48,payout:380},
  {name:'Ghost Coil',driver:'Jin',car:7,time:9.45,curve:1.42,payout:520},
  {name:'Last Signal',driver:'Rei',car:9,time:8.6,curve:1.36,payout:760},
]
export const roster=[...crews,...tunnelCrews]
export const records=(i:number)=>i>=3?garage.tunnelTimes:garage.midnightTimes
export const lengthOf=(i:number)=>i>=3?500:130
export const midnightPrize = 16
export const gridSeconds = 3
export function spare(id:number) {
  return id>0 && id<12 && id!==garage.selected && garage.owned.includes(id)
}
export function available(i:number) {
  return !!roster[i] && (i%3===0 || records(i)[i%3-1]>0)
}
export function distanceAt(i:number, t:number) {
  const c=roster[i]
  return lengthOf(i)*Math.pow(Math.min(1,Math.max(0,t/c.time)),c.curve)
}
// Resolve a close finish at the line, even if both cars cross in one frame.
export function finishTime(previous:number, now:number, t:number, dt:number, length=130) {
  return now>=length && previous<length ? t-dt*(now-length)/(now-previous) : Infinity
}
export function settle(i:number, time:number, stake:number, scans=0) {
  const c=roster[i]
  if (!available(i)) return 'Crew locked'
  const pink = !garage.heldCar && spare(stake) && !garage.owned.includes(c.car) && stake!==c.car
  if (!(time>0 && time<=c.time)) {
    if (!pink) return 'No car lost'
    garage.heldCar=stake
    garage.heldBy=i
    garage.owned=garage.owned.filter(n=>n!==stake)
    earn(0)
    return cars[stake].name+' held by '+c.name+' · Win a free rematch to recover it'
  }
  const best=records(i)[i%3]
  let credits=best ? Math.floor(c.payout/4) : c.payout
  records(i)[i%3]=best ? Math.min(time,best) : time
  const unlock=i>=3 && scans===3 && !garage.vault46
  if(i>=3)credits+=scans*40
  if(unlock){garage.vault46=true;credits+=500}
  let report='+'+credits+' CR'+(unlock?' · Garage 46 unlocked':'')
  if (garage.heldCar && garage.heldBy===i) {
    garage.owned.push(garage.heldCar)
    report+=' · Recovered '+cars[garage.heldCar].name
    garage.heldCar=0
  } else if (pink) {
    garage.owned.push(c.car)
    report+=' · Won '+cars[c.car].name
  }
  if (garage.midnightTimes.every(t=>t>0) && !garage.owned.includes(midnightPrize)) {
    garage.owned.push(midnightPrize)
    report+=' · Unlocked '+cars[midnightPrize].name
  }
  earn(credits)
  return report
}

// B46 Breakaway uses a separate purse because the side exit shortens the course.
export const blockade = 210, sideExit = 450, exitLane = 5.9
export function breakaway(crew:number, risk:boolean) {
  const fee=risk?100:0
  if(crew<3 || !available(crew) || garage.credits<fee)return
  if(fee)earn(-fee)
  let closed=false
  return (won:boolean)=>{
    if(closed)return ''
    closed=true
    const net=won ? 120*(crew-2)+fee : -fee
    if(won)earn(net+fee)
    return (net>0?'+':'')+net+' CR net'
  }
}
// Sweep the car's path against the sideways cruiser, including its corners.
export function blocked(from:number,to:number,x0:number,x1:number){
  const lo=Math.max(blockade-3.4,Math.min(from,to))
  const hi=Math.min(blockade+3.4,Math.max(from,to))
  if(lo>hi)return false
  const at=(d:number)=>x0+(x1-x0)*(d-from)/(to-from)
  const a=from===to?x0:at(lo), b=from===to?x1:at(hi)
  return Math.min(a,b)<=3.5 && Math.max(a,b)>=-3.5
}
