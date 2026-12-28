// Coordinates shared by the parking decks, launch physics and lane paint.
export const roofX = -800, floorY = 67, lipHeight = 4, rampLength = 24
export const roofs = [
  { start: 1720, edge: 1550, name: 'Barrel roll' },
  { start: 1504, edge: 1380, name: 'Backflip' },
  { start: 1322, edge: 1170, name: 'Finish' },
]
export const roofStart = { x: roofX, z: 1700, rooftop: true }
export function rise(distance: number) {
  const u = Math.min(1, Math.max(0,1-distance/rampLength))
  return lipHeight*u*(.42+.58*u)
}
const initial = {
  active:false, index:0, air:0, duration:0, vx:0, vz:0,
  spin:false, bonus:false, held:false, trigger:0, pitch:0,
  total:0, message:'', display:0, reward:0, exit:false,
}
export const roof = {...initial}
export function resetRoof(active=false) {
  Object.assign(roof,initial,{active})
}
export function roofHint(z:number) {
  const a=roof
  if(a.exit)return a.message
  if(a.duration){
    const u=a.air/a.duration
    if(a.bonus)return 'Extra roll · Stick the landing'
    if(u<.32)return 'Release nitro · Tap at apex'
    if(u<=.6)return 'Tap nitro · Extra roll'
    return 'Landing · Gold strip bonus'
  }
  if(a.display>0)return a.message
  if(a.index===2)return 'Run complete · Fly off the roof'
  const distance=z-roofs[a.index].edge
  return distance>55 ? (a.index?'58 m gap · Aim for 150 km/h':'46 m gap · Aim for 130 km/h') :
    roofs[a.index].name+' · Hold drift at takeoff for a spin'
}
function finish(message:string){
  roof.display=4
  roof.message=message
  roof.exit=true
  roof.active=false
  roof.duration=roof.pitch=0
}
// Integrate at the fixed physics tick. A missed jump opens the wings
// above the street, without teleporting the car or awarding the landing.
export function roofStep(x:number,z:number,vx:number,vz:number,dt:number,drift:boolean,nitro:boolean){
  const a=roof
  a.reward=0
  a.exit=false
  a.display-=dt
  const deck=roofs[a.index]
  const nx=x+vx*dt, nz=z+vz*dt
  if(!a.duration){
    if(Math.abs(nx-roofX)>8.9 || nz>deck.start-1.5 || (a.index===2 && nz<=deck.edge+2)){
      finish(a.index===2?'Rooftop run · '+a.total+' CR':'Off the deck · Wings deployed')
      return floorY
    }
    if(a.index===2)return floorY
    const gap=nz-deck.edge
    a.pitch=Math.atan((rise(gap-.1)-rise(gap+.1))*5)
    if(gap>0)return floorY+rise(gap)
    a.pitch=Math.atan(lipHeight*1.58/rampLength)
    a.air=0
    a.vx=vx
    a.vz=vz
    a.duration=Math.min(1.92,1.44+Math.max(0,-vz-30)*.012,108/Math.max(1,-vz))
    a.spin=drift
    a.bonus=false
    a.held=nitro
  }
  a.air=Math.min(a.duration,a.air+dt)
  const u=a.air/a.duration
  if(!a.bonus && u>=.32 && u<=.6 && nitro && !a.held){
    a.bonus=true
    a.trigger=u
  }
  a.held=nitro
  if(u<1)return floorY+lipHeight*(1-u)+14*a.air*(a.duration-a.air)
  const next=roofs[a.index+1]
  const margin=Math.abs(x+a.vx*dt-roofX)
  if(z+a.vz*dt>next.start-1.6 || margin>8.9 || -a.vz<20){
    finish('Missed landing · Wings deployed')
    return floorY
  }
  const precision=margin<1.6
  const turns=1+Number(a.spin)+Number(a.bonus)
  a.index++
  a.reward=(35*turns+(precision?45:0))*a.index
  a.total+=a.reward
  a.message=(precision?'Precision':'Landed')+' · '+turns+(turns===1?' trick ×':' tricks ×')+a.index+' · +'+a.reward+' CR'
  a.display=2
  a.duration=a.pitch=0
  return floorY
}
