import {plumeTexture} from './plume'
import {burnout} from './burnout'
import { tyreWater } from './tyre-water'
import { elevation, slope } from './grades'
import {pool} from './forecast'
import { slide } from './handling'
import { stunt } from './stunts'
import * as T from 'three'
import { glow } from './car'
import { player, scene, quality } from './scene'
import { state } from './drive'

const tint = new T.Color()
const spray = new T.InstancedMesh(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    map: glow,
    color: '#99c4ec',
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
  80,
)
spray.frustumCulled = false
const plume = new T.Mesh(
  new T.ConeGeometry(0.149, 2.35, 24, 1, true),
  new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform float time;
 void main(){
 float pulse=.76+.22*sin(41.*st.y-time*44.);
 gl_FragColor=vec4(mix(vec3(.26,.87,1.),vec3(.17,.08,1.),st.y),pulse*(1.-st.y));
 }`,
  }),
)
plume.rotation.x = Math.PI / 2
const secondJet = plume.clone()
player.body.add(plume, secondJet)
const segments = 40
const streams = [-1, 1].map(() => {
  const position = new T.BufferAttribute(new Float32Array(segments * 3), 3)
  const attr = new T.BufferAttribute(new Float32Array(segments * 3), 3)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', position)
  geom.setAttribute('color', attr)
  const line = new T.Line(
    geom,
    new T.LineBasicMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  line.frustumCulled = false
  scene.add(line)
  const history = Array.from({ length: segments }, () => new T.Vector3())
  return { line, position, attr, history }
})
const spots = Array.from({ length: 80 }, () => ({ p: new T.Vector3(), v: new T.Vector3(), age: 1 }))
const dummy = new T.Object3D(),
  end = new T.Vector3()
let t = 0,
  index = 0,
  interval = 0
// Bounded paired ribbons follow the actual rear contact patches.
// A separate pool keeps tyre smoke in world space when the car launches.
const tyreFog=new T.SpriteMaterial({map:plumeTexture(),color:0xc9ced0,transparent:true,depthWrite:false})
const clouds=Array.from({length:72},()=>{
  const sprite=new T.Sprite(tyreFog.clone())
  sprite.visible=false
  sprite.name='Rear tyre smoke'
  scene.add(sprite)
  return {sprite,v:new T.Vector3(),age:3,strength:0}
})
let nextCloud=0,delay=0
function wheelSmoke(dt:number,wet:boolean){
  const spin=burnout.spin
  delay-=dt
  if(spin>.12 && delay<=0){
    delay=.049
    for(const side of [-1,1]){
      const c=clouds[nextCloud++%clouds.length]
      c.age=0
      c.strength=spin*(wet?.56:.94)
      c.sprite.position.set(side*.96,.16,1.61).applyQuaternion(player.root.quaternion).add(player.root.position)
      c.v.set(side*(.55+Math.random()*.88),.4+Math.random()*.9,1.05+Math.random()*1.74)
        .applyQuaternion(player.root.quaternion)
      c.sprite.material.rotation=Math.random()*6.28
    }
  }
  for(const c of clouds){
    const t=c.age+=dt
    c.sprite.visible=t<1.8
    if(!c.sprite.visible)continue
    c.sprite.position.addScaledVector(c.v,dt)
    c.sprite.material.rotation+=dt*c.v.x*.56
    c.sprite.scale.setScalar(.46+2.23*t)
    c.sprite.material.opacity=c.strength*(1-t/1.8)**2*Math.min(1,t*13)
  }
}
const capacity = 360
const marks = new T.InstancedMesh(
  new T.PlaneGeometry(),
  new T.MeshBasicMaterial({
    color: 0x060911,
    opacity: 0.48,
    transparent: true,
    depthWrite: false,
  }),
  capacity,
)
marks.frustumCulled = false
marks.count = 0
const patches = [new T.Vector3(), new T.Vector3()]
let cursor = 0,
  marking = false,
  revision = -1
scene.add(spray, marks)
const droplets=tyreWater(scene)
function rubber(pos: T.Vector3, map: number, grounded: boolean) {
  if (revision !== slide.revision) {
    for (const spot of spots) spot.age = 1
    for(const c of clouds)c.age=3
    revision = slide.revision
    marks.count = cursor = 0
    marking = false
  }
  if ((!grounded && !burnout.spin) || Math.max(slide.intensity,burnout.spin) < 0.12) {
    marking = false
    return
  }
  for (let i = 0; i < 2; i++) {
    end
      .set(i ? 0.94 : -0.94, 0, 1.55)
      .applyQuaternion(player.root.quaternion)
      .add(pos)
    end.y = (burnout.spin ? pos.y : elevation(map, end.x)) + (map ? .046 : .024)
    const prev = patches[i],
      distance = prev.distanceTo(end)
    if (marking && distance < 0.26) continue
    const patch=!marking && burnout.spin>.12
    if (patch || (marking && distance < 6)) {
      if(patch)prev.copy(end)
      dummy.position.lerpVectors(prev, end, 0.5)
      dummy.rotation.set(-Math.PI / 2, patch?state.yaw:Math.atan2(end.x - prev.x, end.z - prev.z), 0, 'YXZ')
      if (map) dummy.rotateOnWorldAxis(gradeAxis, Math.atan(slope(map, dummy.position.x)))
      dummy.scale.set(0.17 + Math.max(burnout.spin,slide.intensity) * 0.14, patch?.45:distance + 0.04, 1)
      dummy.updateMatrix()
      marks.setMatrixAt(cursor, dummy.matrix)
      marks.count = Math.min(marks.count + 1, capacity)
      cursor = (cursor + 1) % capacity
      marks.instanceMatrix.needsUpdate = true
    }
    prev.copy(end)
  }
  marking = true
}
const gradeAxis = new T.Vector3(0,0,1)
export function trails(dt: number, wet: boolean, cam: T.Camera, map: number) {
  t += dt
  const pos = player.root.position
  const grounded = !state.flying && !stunt.duration && Math.abs(pos.y-elevation(map,pos.x)) < .1
  rubber(pos, map, grounded)
  wheelSmoke(dt,wet)
  droplets(dt,player.root,state.speed,grounded && wet,slide.revision,quality.level)
  const looseSurface = map === 1 || map === 2 || map === 9 || map === 10
  const dust = grounded && looseSurface && !wet && Math.abs(state.speed)>14
  spray.material.color.setHex(wet ? 0xa9ccde : map === 10 ? 0xf08d59 : map === 1 ? 0xecc28e : 0xcad1db)
  spray.material.opacity = dust ? .125 : .21
  plume.visible = secondJet.visible = state.boost
  if (state.boost) {
    plume.material.uniforms.time.value = t
    plume.scale.y = 0.8 + 0.18 * Math.sin(t * 63)
    plume.scale.x = 1
    plume.scale.z = 0.41
    plume.position.set(0.784, 0.329, 2.58 + plume.scale.y * 1.175)
    secondJet.position.copy(plume.position)
    secondJet.position.x = -0.784
    secondJet.scale.copy(plume.scale)
  }
  const velocity = Math.abs(state.speed)
  const smoke = slide.intensity
  if ((interval -= dt) <= 0 && grounded && velocity > 3 && (wet || dust || smoke > 0.08)) {
    interval = dust ? .032 : .013
    for (const direction of [-1, 1]) for(const axle of (wet?[-1.4,1.6]:[1.6])) {
      const a = spots[index++ % spots.length]
      a.p
        .set(direction * 0.97, 0.08, axle)
        .applyQuaternion(player.root.quaternion)
        .add(pos)
      a.v
        .set(
          direction * (Math.random()*1.1+.5+(wet ? pool(a.p.x,a.p.z)*2 : 0)+smoke*3)*Math.min(1,velocity/20),
          0.23 + Math.random() * (1.05 + 1.7 * smoke + (dust ? .9 : 0)),
          -state.speed * 0.35,
        )
        .applyQuaternion(player.root.quaternion)
      a.age = 0
    }
  }
  spray.count = 0
  for (const a of spots) {
    if ((a.age += dt) > 0.48) continue
    a.p.addScaledVector(a.v, dt)
    dummy.position.copy(a.p)
    dummy.quaternion.copy(cam.quaternion)
    dummy.scale.setScalar(0.64 + (3 + 4 * smoke) * a.age)
    dummy.updateMatrix()
    spray.setMatrixAt(spray.count, dummy.matrix)
    spray.setColorAt(spray.count++, tint.setScalar((1 - a.age / 0.48) * (1 + smoke * 2.4)))
  }
  if (spray.count) {
    spray.instanceMatrix.needsUpdate = true
    if (spray.instanceColor) spray.instanceColor.needsUpdate = true
  }
  player.root.updateMatrixWorld()
  streams.forEach(({ line, position, attr, history }, i) => {
    const rolling = stunt.duration > 0 && !stunt.failed
    line.visible = (rolling || state.lift > 0.93) && velocity > 10
    if (rolling) {
      end.set(i ? 0.89 : -0.89, 0.7, 2.25)
      player.body.localToWorld(end)
    } else {
      end.set(i ? 3.61 : -3.61, 0.26, 0.93)
      player.wings[i].localToWorld(end)
    }
    if (!line.visible || history[0].distanceTo(end) > 11) {
      for (const p of history) p.copy(end)
      return
    }
    history.unshift(history.pop()!.copy(end))
    history.forEach((p, j) => {
      position.setXYZ(j, p.x, p.y, p.z)
      const f = (1 - j / segments) ** 2 * (state.boost ? 1 : 0.5)
      if (rolling) attr.setXYZ(j, 1.5 * f, 0.12 * f, 0.35 * f)
      else attr.setXYZ(j, 0.18 * f, 0.8 * f, f)
    })
    position.needsUpdate = attr.needsUpdate = true
  })
}
