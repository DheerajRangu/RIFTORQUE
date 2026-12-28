import * as T from 'three'
import { pool } from './forecast'
import { mobile } from './mobile'
import { climate } from './climate'

// Short ballistic streaks sit inside the softer spray. Keep birth positions
// in world space so drops already released never turn with the chassis.
export function tyreWater(scene:T.Scene) {
  const limit = mobile ? 480 : 1440
  const points = new Float32Array(limit*6)
  const colors = new Float32Array(limit*6)
  const geometry = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage)
  const tints = new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',vertices)
  geometry.setAttribute('color',tints)
  const lines = new T.LineSegments(geometry,new T.LineBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, opacity:.58,
    blending:T.AdditiveBlending,
  }))
  lines.frustumCulled=false
  lines.visible=false
  lines.name='Wheel spray'
  scene.add(lines)
  const drops = Array.from({length:limit},()=>({
    p:new T.Vector3(), v:new T.Vector3(), age:1, floor:0, light:0,
  }))
  const last=new T.Vector3()
  let cursor=0, fraction=0, active=0, revision=-1
  return (dt:number, root:T.Object3D, speed:number, enabled:boolean, reset:number, tier:number)=>{
    const pos=root.position
    if(reset!==revision || last.distanceToSquared(pos)>100 || (!tier && active>0)){
      for(const d of drops)d.age=1
      last.copy(pos)
      active=fraction=0
      revision=reset
    }
    const load = enabled && tier ? T.MathUtils.smoothstep(Math.abs(speed),4,34) : 0
    if(load>0){
      const perSecond = (mobile?900:2700)*(.22+.78*load)*[0,.42,.73,1][tier]
      fraction+=dt*perSecond
      const count=Math.min(Math.floor(fraction),limit)
      fraction-=Math.floor(fraction)
      for(let i=0;i<count;i++){
        const k=cursor++%limit, d=drops[k]
        const side=k%2?1:-1, rear=(k%4)<2
        d.p.set(side*(.96+Math.random()*.15),.045,(rear?1.53:-1.47)+Math.sign(speed)*.17)
          .applyQuaternion(root.quaternion).add(pos)
        const lag=i/count
        d.p.x+=(last.x-pos.x)*lag
        d.p.z+=(last.z-pos.z)*lag
        const depth=pool(d.p.x,d.p.z)
        const force=(.38+depth*.82)*(.4+.6*load)
        d.v.set(side*(1.2+Math.random()*4.5)*force,(.65+Math.random()*3.85)*force,
          -speed*(.09+Math.random()*.54)).applyQuaternion(root.quaternion)
        d.floor=d.p.y-.045
        d.age=0
        d.light=(.22+.58*Math.random())*force
      }
      active=.49
    }
    last.copy(pos)
    lines.visible=active>0
    if(!lines.visible)return
    active-=dt
    let n=0
    const wind=climate.rainWind.value
    for(const d of drops){
      if(d.age>=.48)continue
      d.age+=dt
      d.v.y-=dt*9.81
      d.v.x+=(wind.x*.34-d.v.x)*dt*1.5
      d.v.z+=(wind.y*.34-d.v.z)*dt*1.5
      d.p.addScaledVector(d.v,dt)
      if(d.p.y<=d.floor){d.age=1;continue}
      const a=d.light*Math.max(0,1-d.age/.48)*(1+climate.flash.value)
      vertices.setXYZ(n,d.p.x,d.p.y,d.p.z)
      tints.setXYZ(n++,a*.75,a*.89,a)
      vertices.setXYZ(n,d.p.x-.006*d.v.x,d.p.y-.006*d.v.y,d.p.z-.006*d.v.z)
      tints.setXYZ(n++,0,0,0)
    }
    geometry.setDrawRange(0,n)
    vertices.needsUpdate=tints.needsUpdate=true
  }
}
