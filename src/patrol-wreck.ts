import * as T from 'three'
import { fireBatch } from './wreck-fire'
import { glow } from './car'

export const wreckLayer = new T.Group()
const fire = fireBatch(wreckLayer, 10,true)
const plasma = new T.Sprite(new T.SpriteMaterial({
  map: glow, color: 0xff8137, blending:T.AdditiveBlending, depthWrite:false,
}))
export const patrolFlash={position:plasma.position,intensity:0}
const trails=new T.BufferGeometry()
const points=new T.BufferAttribute(new Float32Array(10*44*6),3)
points.setUsage(T.DynamicDrawUsage)
trails.setAttribute('position',points)
const sparks=new T.LineSegments(trails,new T.LineBasicMaterial({
  color:0xffbd62,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
}))
sparks.frustumCulled=false
wreckLayer.add(plasma,sparks)
wreckLayer.visible=false
let count=0, lines=0, brightest=0
const source=new T.Vector3()
export function startWreckFrame(dt:number){
  count=lines=brightest=0
  fire.time.value+=dt
}
export function endWreckFrame(){
  wreckLayer.visible=!!(lines||count)
  plasma.visible=brightest>0
  patrolFlash.intensity=brightest*78
  fire.pool.count=fire.plume.count=count
  if(count) fire.pool.instanceMatrix.needsUpdate=fire.plume.instanceMatrix.needsUpdate=true
  trails.setDrawRange(0,lines)
  if(lines) points.needsUpdate=true
}

export function wreckState(body:T.Group,root:T.Group){
  // Only edit the unique merged geometry. Wheels and shared factory meshes stay intact.
  const panels=[...body.children,...root.children.filter(m=>m.name==="patrol-markings")].flatMap(m=>{
    if(!(m instanceof T.Mesh)||(m.material.transparent&&m.name!=="patrol-markings")||!m.matrix.equals(identity))return []
    const position=m.geometry.attributes.position as T.BufferAttribute
    return [{position,base:position.clone()}]
  })
  return {
    seed:body.id%97,age:0, power:0, spin:0, ground:0, delay:0, fired:false,
    centre:new T.Vector3(), local:new T.Vector3(),
    restore(){
      for(const {position,base} of panels){
        position.copyArray(base.array)
        position.needsUpdate=true
      }
    },
    hit(root:T.Group,origin:T.Vector3|undefined,force:number){
      this.age=0
      this.fired=false
      this.ground=root.position.y
      this.power=T.MathUtils.clamp(force/40,.2,1)
      const local=this.local
      if(origin)local.subVectors(origin,root.position).applyQuaternion(root.quaternion.clone().invert())
      else local.set(0,0,-1)
      if(local.lengthSq()<.01)local.set(0,0,-1)
      local.y=0
      local.multiplyScalar(1/Math.max(.01,Math.abs(local.x),Math.abs(local.z)/2))
      this.centre.copy(local).applyQuaternion(root.quaternion).add(root.position)
      this.spin=(local.x<0?-1:1)*(local.z<0?1:-1)*this.power*(1.2+Math.abs(local.x)*3)
      this.delay=force>=26?.23+.26*(1-this.power):Infinity
      for(const {position,base} of panels){
        for(let j=0;j<base.count;j++){
          const x=base.getX(j),y=base.getY(j),z=base.getZ(j)
          const d=(x-local.x)**2+(z-local.z)**2+(y-.65)**2
          const k=this.power*(1-T.MathUtils.smoothstep(d,0,2.8))
          position.setXYZ(j,x-local.x*k*.31,y+k*(.12+.09*Math.sin(z*12+x*7)),z-local.z*k*.24)
        }
        position.needsUpdate=true
      }
    }
  }
}
const identity=new T.Matrix4()
type Wreck=ReturnType<typeof wreckState>
export function renderWreck(w:Wreck,root:T.Group,remaining:number,reduced:boolean){
  const t=w.age-w.delay
  const burst=t>=0
  if(burst){
    const size=w.power*T.MathUtils.smoothstep(remaining,0,.65)
    const peak=Math.exp(-6*t)*size
    source.set(w.local.x*.65,.58,w.local.z*.72).applyQuaternion(root.quaternion).add(root.position)
    if(!w.fired)w.centre.copy(source)
    const pose=fire.pose
    pose.position.copy(source)
    pose.scale.set(size*(4+7*peak),size*(6+3*peak+.38*Math.sin(t*14)),1)
    pose.updateMatrix()
    pose.matrix.elements[2]=w.seed
    fire.plume.setMatrixAt(count,pose.matrix)
    pose.position.y=w.ground+.05
    pose.scale.set(size*(6+6*peak),1,size*(7+7*peak))
    pose.updateMatrix()
    fire.pool.setMatrixAt(count++,pose.matrix)
    const luminance=(peak+.18*size)*(reduced?.25:1)
    if(luminance>brightest){
      brightest=luminance
      plasma.position.copy(source).y+=1
      plasma.scale.setScalar(3+6*peak)
      plasma.material.opacity=luminance
    }
  }
  const age=burst?t:w.age
  if(age>.94)return
  for(let i=0;i<(burst?44:16);i++){
    const speed=(4+i%11)*w.power
    const a=i*2.4+w.spin
    const vy=(i%9+1)*w.power
    const y=w.centre.y+.24+vy*age-6*age*age
    if(y<w.ground)continue
    const r=speed*age/(1+age)
    const x=w.centre.x+Math.sin(a)*r,z=w.centre.z+Math.cos(a)*r
    points.setXYZ(lines++,x,y,z)
    points.setXYZ(lines++,x-Math.sin(a)*speed*.019,y-(vy-12*age)*.019,z-Math.cos(a)*speed*.019)
  }
}
