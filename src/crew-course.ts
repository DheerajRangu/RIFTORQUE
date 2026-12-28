import type { Point } from './city-gps.ts'

export const crewRoutes = [
  { name: 'Glass Tide', driver: 'Aya', color: '#00c9ed', start: 'Royal Marina', finish: 'Industrial Harbour',
    road: [[640,446],[640,-282]], speed: 42, payout: 220 },
  { name: 'Ember Dogs', driver: 'Ren', color: '#ff5929', start: 'Kasumi', finish: 'SkyRail',
    road: [[0,220],[0,-160],[-320,-160],[-320,-352]], speed: 47, payout: 380 },
  { name: 'Last Signal', driver: 'Rei', color: '#c265ff', start: 'Royal Marina', finish: 'Old Town',
    road: [[640,446],[640,-320],[-320,-320],[-320,-696]], speed: 53, payout: 750 },
]
export function prize(index: number, times: number[]) {
  return crewRoutes[index].payout / (times[index] ? 4 : 1)
}
export function unlocked(index: number, times: number[]) {
  return !!crewRoutes[index] && (index === 0 || times[index - 1] > 0)
}
export function crewCourse(index: number) {
  const spec = crewRoutes[index]
  // Round the corners inside the intersections with quadratic bends.
  const points: Point[] = []
  const road = spec.road
  const add = (x:number,z:number) => points.push({x,z})
  add(road[0][0],road[0][1])
  for(let i=1;i<road.length-1;i++){
    const [x,z]=road[i], a=road[i-1], b=road[i+1]
    for(let k=0;k<=16;k++){
      const t=k/16
      const offset=(n:number,v:number)=>14*((1-t)**2*Math.sign(a[n]-v)+t*t*Math.sign(b[n]-v))
      add(x+offset(0,x),z+offset(1,z))
    }
  }
  const [x,z]=road[road.length-1]
  add(x,z)
  const lengths=[0]
  for(let i=1;i<points.length;i++)
    lengths.push(lengths[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
  const length=lengths[lengths.length-1]
  function pose(d:number) {
    let j=1
    while(j<points.length-1 && lengths[j]<d) j++
    const a=points[j-1],b=points[j],f=(d-lengths[j-1])/(lengths[j]-lengths[j-1])
    return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(a.x-b.x,a.z-b.z)}
  }
  const bends=lengths.filter((_,i)=>i%17===9)
  return {length,pose,bends,goal:{x,z,name:spec.finish},start:{x:road[0][0]+2.55,z:road[0][1]}}
}

export function challenger(index:number) {
  const course=crewCourse(index),spec=crewRoutes[index]
  let speed=0,d=0,lane=-2.55,elapsed=0
  function advance(dt:number, player:Point, roadblock?:Point) {
    const here=course.pose(d)
    const dx=player.x-here.x,dz=player.z-here.z
    const ahead=-Math.sin(here.yaw)*dx-Math.cos(here.yaw)*dz
    const lateral=Math.cos(here.yaw)*dx-Math.sin(here.yaw)*dz
    const bend=course.bends.some(b=>b-d<95 && b-d> -17)
    const pass=!bend && ahead> -6 && ahead<38 && Math.abs(lateral)<10
    // Pick the open side of the police line only on the same approach.
    let avoid=0
    if(roadblock && !bend){
      const x=roadblock.x-here.x,z=roadblock.z-here.z
      const along=-Math.sin(here.yaw)*x-Math.cos(here.yaw)*z
      const across=Math.cos(here.yaw)*x-Math.sin(here.yaw)*z
      if(along> -10 && along<115 && Math.abs(across)<11) avoid=across>0 ? -6.8 : 6.8
    }
    const target=avoid ? spec.speed*.76 : bend ? 17 : spec.speed*(pass ? 1.18 : d>course.length-140 ? 1.11 : 1)
    speed+=Math.max(-22*dt,Math.min((21+index*2)*dt,target-speed))
    const desired=avoid || (bend ? -1 : pass ? (lateral>0 ? -4.6 : 4.6) : -2.55)
    lane+=Math.max(-5*dt,Math.min(5*dt,desired-lane))
    d+=speed*dt
    elapsed+=dt
    const p=course.pose(Math.min(d,course.length))
    return {x:p.x+lane*Math.cos(p.yaw),z:p.z-lane*Math.sin(p.yaw),yaw:p.yaw,d,elapsed,
      finish:d>=course.length ? elapsed-(d-course.length)/speed : Infinity}
  }
  return {course,advance}
}

// Measure at the same line as the rival, including high-speed crossings.
export function crossTime(before:Point, after:Point & {y:number},goal:Point,elapsed:number,dt:number){
  if(before.z<=goal.z || after.z>goal.z || after.y>=2)return Infinity
  const f=(before.z-goal.z)/(before.z-after.z)
  return Math.abs(before.x+(after.x-before.x)*f-goal.x)<=10.5 ? elapsed-dt*(1-f) : Infinity
}
