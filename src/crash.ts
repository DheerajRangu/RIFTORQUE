import {patrolFlash} from './patrol-wreck'
import { crushFrame } from './crush-frame'
import { fracturePane, replaceGlass } from './laminate'
import { alignment, coolant, tyrePressure } from './road-damage'
import { lampHealth } from './street-response'
import * as T from 'three'
import { fracture } from './fracture'
import { plumeTexture } from './plume'
import { scene, player } from './scene'

const { shell, paint, root } = player
const frame = crushFrame(player.body)
export const tyres=alignment(player.wheels)
const leak=coolant(scene,root)
export const glass = fracture(scene)
export const wingWear = [0, 0]
export const impactSite = {
  kind: 'Impact',
  shattered: false,
  speed: 0,
  side: 0,
  building: false,
  point: new T.Vector3(),
}
// Store the undeformed local mesh so that a repair is lossless.
function makePanels(){return shell.children
  .filter((o) => o instanceof T.Mesh)
  .map((o) => {
    const mesh = o as T.Mesh
    const geo = mesh.geometry
    const position = geo.getAttribute('position') as T.BufferAttribute
    const original = position.clone()
    const normal = geo.getAttribute('normal') as T.BufferAttribute
    const restNormal = normal.clone()
    const tint = new T.BufferAttribute(new Float32Array(position.count * 3).fill(1), 3)
    geo.setAttribute('color', tint)
    if (mesh.material instanceof T.Material) {
      if (mesh.material !== paint && mesh.material !== player.windowMat) {
        const source = mesh.material
        mesh.material = source.clone()
        // The vehicle controller animates the original brake and indicator colours.
        if (source instanceof T.MeshBasicMaterial && mesh.material instanceof T.MeshBasicMaterial)
          mesh.material.color = source.color
      }
      mesh.material.vertexColors = true
    }
    return { geo, position, original, tint, normal, restNormal, travel: [] as number[], glazing:mesh.material===player.windowMat, dirty: false }
  })
}
let panels=makePanels()
// Store only moved vertices. Commit the last dent before a second contact
// so a low frame rate cannot reduce the accumulated crush.
let phase=1
function advanceCrush(dt:number){
  if(phase>=1)return
  const previous=phase
  phase=Math.min(1,phase+dt/.16)
  const change=(1-previous)**2-(1-phase)**2
  for(const {position,travel} of panels){
    if(!travel.length)continue
    for(let j=0;j<travel.length;j+=4){
      const i=travel[j]
      position.setXYZ(i,position.getX(i)+travel[j+1]*change,
        position.getY(i)+travel[j+2]*change,position.getZ(i)+travel[j+3]*change)
    }
    position.needsUpdate=true
    if(phase===1)travel.length=0
  }
}
export function rebindCar(){
 panels=makePanels()
 for(const part of fittings){
 scene.remove(part.debris)
 part.rest.copy(part.mount.position)
 part.debris=part.mount.clone()
 part.debris.visible=false
 scene.add(part.debris)
 }
}
const bursts=3, chips=25, streaks=80, burstSize=chips+streaks
let burst=0
// Torn sheet with a folded lip, visible from both sides.
const shard = new T.BufferGeometry()
shard.setAttribute('position',new T.Float32BufferAttribute([
  -.83,0,-1, .69,.1,-.53, .12,.12,.82, -.96,.8,.21, .51,-.93,1
],3))
shard.setIndex([0,2,1,0,3,2,1,2,4])
shard.computeVertexNormals()
const bits = new T.InstancedMesh(
  shard,
  new T.MeshStandardMaterial({ metalness: 0.78, roughness: 0.21, side:T.DoubleSide, flatShading:true }),
  chips*bursts,
)
// Cooler, tapered tails and a small incandescent leading edge.
const sparkShape=new T.ConeGeometry(.5,1,5).rotateX(-Math.PI/2)
const sparkColors=new Float32Array(sparkShape.attributes.position.count*3)
for(let i=0;i<sparkColors.length/3;i++){
  const hot=sparkShape.attributes.position.getZ(i)>0
  sparkColors.set(hot?[1,.95,.83]:[.12,.016,.001],i*3)
}
sparkShape.setAttribute('color',new T.BufferAttribute(sparkColors,3))
const sparks = new T.InstancedMesh(sparkShape,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false
}),streaks*bursts)
const fragmentColor=new T.Color(), trimColor=new T.Color('#273141')
const smokeTex = new T.SpriteMaterial({
  map: plumeTexture(),
  depthWrite: false,
  transparent: true,
  color: '#161829',
})
const smoke = Array.from({ length: 21 }, () => {
  const sprite = new T.Sprite(smokeTex.clone())
  sprite.visible = false
  scene.add(sprite)
  return { sprite, age: 10, velocity: new T.Vector3() }
})
const flash = new T.PointLight('#ff772b', 0, 8)
scene.add(bits, sparks, flash)
bits.frustumCulled = sparks.frustumCulled = false
bits.count = sparks.count = 0
const tmp = new T.Object3D()
const particles = Array.from({ length: burstSize*bursts }, (_, i) => ({
  p: new T.Vector3(),
  v: new T.Vector3(),
  spin: new T.Vector3(),
  life: 0,
  angle:new T.Vector3(), painted:false,
  metal: i%burstSize < chips,
  size:0, floor:0, duration:0,
}))
let puff = 0,
  slot = 0
// Reuse one detached copy per fitting. Geometry and paint stay shared.
const fittings = player.fittings.map((mount) => {
  const debris = mount.clone()
  debris.visible = false
  debris.name = "Detached fitting"
  scene.add(debris)
  return { mount, debris, rest: mount.position.clone(), loose: 0, v: new T.Vector3(), age: 0, ground: 0 }
})
function breakFittings(hit: T.Vector3, force: number, velocity: T.Vector3) {
  if (force < 17 || impactSite.side) return
  const normal = dir.clone().applyQuaternion(root.quaternion).negate()
  for (const part of fittings) {
    const { mount, debris, v } = part
    const mirror = Math.abs(mount.position.x) > 0.9
    const d = hit.distanceTo(mount.position)
    if (!mount.visible || d > (mirror ? 1.2 : 1.57)) continue
    if (force < (mirror ? 17 : part.loose ? 19 : 26) + d * 5) {
      if (!mirror && !part.loose && force > 17 + d * 3) {
        part.loose = Math.sign(hit.x || 1)
        part.age = 0
      }
      continue
    }
    part.loose = 0
    mount.getWorldPosition(debris.position)
    mount.getWorldQuaternion(debris.quaternion)
    part.age = 0
    part.ground = root.position.y
    const sign = Math.sign(mount.position.x || -hit.x || 1)
    v.set(sign * (mirror ? 6 : 3), Math.min(9, force * 0.14), -Math.sign(hit.z) * 3)
      .applyQuaternion(root.quaternion)
      .addScaledVector(velocity, 0.42)
    if (impactSite.building && impactSite.kind !== 'Glass breach') {
      const gap = normal.dot(debris.position) - normal.dot(impactSite.point)
      if (gap < .19) debris.position.addScaledVector(normal,.19-gap)
      const closing = v.dot(normal)
      if (closing < 0) v.addScaledVector(normal, -1.22*closing)
      // Send the torn fascia past the fender instead of through the wall.
      if (!mirror) {
        v.x += normal.z*sign*Math.min(9,force*.11)
        v.z -= normal.x*sign*Math.min(9,force*.11)
      }
    }
    mount.visible = false
    debris.visible = true
  }
}
function stepFittings(dt: number) {
  for (const part of fittings) {
    const { debris, v } = part
    if (part.loose) {
      part.age += dt
      const sag = (part.rest.z > 0 ? .124 : .047) * (1-Math.exp(-part.age*10))
      const drop = sag * (1 + .26*Math.sin(part.age*17)*Math.exp(-part.age*1.4))
      part.mount.rotation.z = -part.loose * drop
      part.mount.rotation.y = -part.loose * Math.sign(part.rest.z) * drop * .72
      part.mount.position.y = part.rest.y - drop
      part.mount.position.z = part.rest.z + Math.sign(part.rest.z) * drop * .72
    }
    if (!debris.visible) continue
    part.age += dt
    if (part.age > 5) {
      debris.visible = false
      continue
    }
    v.y -= 9.81 * dt
    debris.position.addScaledVector(v, dt)
    const floor = part.ground + 0.11
    if (debris.position.y < floor) {
      debris.position.y = floor
      v.y = Math.abs(v.y) * 0.31
      const friction = Math.exp(-5 * dt)
      v.x *= friction
      v.z *= friction
      if (v.y < 0.65) debris.rotation.set(0, debris.rotation.y, 0)
    }
    if (debris.position.y > floor + 0.02) {
      debris.rotateX(dt * 6)
      debris.rotateY(dt * 3)
    }
  }
}
export function restore() {
  player.resetBrakes()
  burst=0
  frame.reset()
  phase=1
  lampHealth.set(1, 1)
  for (const lamp of player.headlamps) lamp.color.set('#d4ffff')
  replaceGlass()
  vent.set(0,.77,1.68)
  puff = 0
  for (const part of fittings) {
    const { mount, debris } = part
    part.loose = 0
    mount.position.copy(part.rest)
    mount.rotation.set(0,0,0)
    mount.visible = true
    debris.visible = false
  }
  wingWear.fill(0)
  for (const light of player.lamps) light.visible = true
  for (const w of player.wheels) {
    w.userData.flat = 0
    tyrePressure(w,0)
    w.rotation.z = w.rotation.y = 0
    w.position.z = w.userData.axleZ
    w.position.y = 0.373
  }
  Object.assign(tyres,alignment(player.wheels))
  leak.reset()
  impactSite.side = impactSite.speed = 0
  impactSite.shattered = false
  impactSite.building = false
  for (const panel of panels) {
    if (!panel.dirty) continue
    const { position, original, tint, normal, restNormal } = panel
    panel.dirty = false
    panel.travel.length=0
    position.copyArray(original.array)
    normal.copyArray(restNormal.array)
    normal.needsUpdate = true
    tint.array.fill(1)
    position.needsUpdate = tint.needsUpdate = true
  }
  bits.count = sparks.count = 0
  for (const b of particles) b.life = 0
  for (const p of smoke) {
    p.age = 10
    p.sprite.visible = false
  }
  flash.intensity = 0
}
const vent = new T.Vector3(0,.77,1.68)
const dir = new T.Vector3(),
  vertex = new T.Vector3()
export function collide(x: number, y: number, z: number, force: number, velocity = new T.Vector3()) {
  advanceCrush(1)
  // The negative change of momentum points into the crushed surface.
  dir.set(x, y, z).normalize().applyQuaternion(root.quaternion.clone().invert())
  const hit = impactSite.point
    .clone()
    .sub(root.position)
    .applyQuaternion(root.quaternion.clone().invert())
  if (impactSite.side) {
    const i = impactSite.side > 0 ? 1 : 0
    wingWear[i] = Math.min(0.62, wingWear[i] + force * 0.009)
  }
  const crush = hit.clone().clamp(new T.Vector3(-1.12, 0.05, -2.32), new T.Vector3(1.12, 1.27, 2.32))
  if (!impactSite.side && force > 19 && crush.z < -1.72 && crush.y < 1.08) {
    for (let i = 0; i < 2; i++) {
      const distance = Math.abs(crush.x - (i ? .78 : -.78))
      if (distance > Math.min(.98, .55 + (force - 19) * .014)) continue
      lampHealth.setComponent(i, 0)
      player.headlamps[i].color.set('#182028')
    }
  }
  if (!impactSite.side && force >= 20) {
    fracturePane(crush, force)
    if (Math.abs(crush.z) > 1.25)
      vent.set(crush.x*.69, .83, crush.z < 0 ? -1.52 : 1.68)
  }
  breakFittings(crush, force, velocity)
  if(!impactSite.side && Math.abs(crush.z)>1.6 && !player.fittings[crush.z<0?1:0].visible)
    frame.hit(crush.z<0,crush.x,force)
  const scale = T.MathUtils.clamp(force / 46, 0.19, 1.26)
  if (force > 26 && !impactSite.side)
    for (const w of player.wheels) {
      const load = Math.max(0, 1 - w.position.distanceToSquared(crush) / 3.6)
      if (load > .47 && force > 35 && crush.y < 1.05) {
        w.userData.flat = Math.min(1,(w.userData.flat || 0) + (force-33)*load*.115)
      }
      const bend = load * Math.min(0.58, (force - 26) * 0.009)
      w.rotation.z = T.MathUtils.clamp(w.rotation.z + Math.sign(w.position.x) * bend, -0.65, 0.65)
      w.position.y = 0.373 * (w.userData.radius ?? 1) + Math.abs(w.rotation.z) * 0.11
    }
  Object.assign(tyres,alignment(player.wheels))
  if(!impactSite.side && crush.z < -1.62 && force>22 && crush.y<1.1)leak.hit(crush.x,force)
  if (!impactSite.side && force > 21)
    for (const light of player.lamps)
      if (light.position.distanceToSquared(crush) < 0.86) light.visible = false
  // Longitudinal rails crumple first. Limit intrusion at the sills, roof and safety cell.
  const longitudinal = Math.abs(dir.z)
  for (const panel of panels) {
    const { geo, position, original, tint } = panel
    let changed = false
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i)
      const weight = Math.max(0, 1 - vertex.distanceToSquared(crush) / (2.18 + 0.63 * scale))
      // Laminated glass fractures beyond the zone of actual mesh intrusion.
      if(panel.glazing && !impactSite.side && force>16 && crush.z<-.75 && vertex.z<-.22){
        const r=(vertex.x-.65*crush.x)**2+(vertex.z+.88)**2
        const damage=T.MathUtils.smoothstep(force,16,37)*(1-T.MathUtils.smoothstep(r,.05,1.17))
        if(damage>0){
          const shade=Math.min(tint.getX(i),1-damage*.91)
          tint.setXYZ(i,shade,shade,shade)
          changed=panel.dirty=true
        }
      }
      if (!weight) continue
      changed = panel.dirty = true
      const ox = original.getX(i),
        oy = original.getY(i),
        oz = original.getZ(i)
      const crushZone = T.MathUtils.smoothstep(Math.abs(oz), 0.92, 1.94)
      const compliance = 0.29 + 0.71 * crushZone
      const along = ox * dir.x + oz * dir.z
      const across = ox * dir.z - oz * dir.x
      const stress = weight * scale * (impactSite.side ? 0.23 : 1)
      const k = stress * compliance
      const ridge = 1 - Math.abs(Math.sin(along * 7.6 + 0.54 * Math.sin(across * 4.3) + 1.6 * oy))
      const wrinkle = Math.sin(across * 13.7 + oy * 8.1 + along * 4.8)
      const fold = longitudinal * Math.max(0, 1 - Math.abs(Math.abs(oz) - 1.81) * 2.3)
      vertex.y += fold * k * stress * (0.139 + 0.153 * ridge) * T.MathUtils.smoothstep(oy, 0.37, 0.68)
      if(!panel.glazing && oz< -1.12 && oy>.51 && !impactSite.side){
        const buckle=Math.max(0,1-Math.abs(oz+1.64+.14*ox)*2.3)
        vertex.y+=longitudinal*buckle*k*(.095+.14*ridge)*T.MathUtils.smoothstep(force,16,42)
      }
      vertex.addScaledVector(dir, -k * (0.43 + ridge * 0.065 + wrinkle * 0.023))
      vertex.y += k * (0.028 + 0.052 * wrinkle + 0.044 * ridge)
      vertex.x += k * dir.z * (0.04 * wrinkle + 0.013 * ridge)
      // The unsupported lower nose folds back over the reinforcement.
      if(!player.fittings[1].visible && oz< -2.1 && oy<.45 && !impactSite.side){
        const under=T.MathUtils.smoothstep(-oz,2.1,2.53)*(1-T.MathUtils.smoothstep(oy,.24,.45))
        vertex.z+=under*longitudinal*.24*scale
        vertex.y+=under*.08*scale
      }
      // Limit accumulated displacement under repeated contact with a wall.
      vertex.set(vertex.x - ox, vertex.y - oy, vertex.z - oz).clampLength(0, 0.79)
      const tx=ox+vertex.x, ty=Math.max(.08,oy+vertex.y), tz=oz+vertex.z
      panel.travel.push(i,tx-position.getX(i),ty-position.getY(i),tz-position.getZ(i))
      position.setXYZ(i,tx,ty,tz)
      const dark = Math.max(0.025, tint.getX(i) - stress * (0.56 + 0.28 * ridge + 0.17 * wrinkle))
      tint.setXYZ(i, dark, dark, dark)
    }
    if (!changed) continue
    position.needsUpdate = tint.needsUpdate = true
    geo.computeVertexNormals()
    // Rounded trim has authored bevel normals. Preserve them outside the dent.
    const { normal, restNormal } = panel
    for (let i = 0; i < tint.count; i++) {
      if (tint.getX(i) === 1) normal.copyAt(i, restNormal, i)
    }
  }
  // Restore the contact pose after computing final crease normals.
  for(const {position,travel} of panels){
    for(let j=0;j<travel.length;j+=4){
      const i=travel[j]
      position.setXYZ(i,position.getX(i)-travel[j+1],
        position.getY(i)-travel[j+2],position.getZ(i)-travel[j+3])
    }
  }
  phase=0
  advanceCrush(.024)
  hit.applyQuaternion(root.quaternion).add(root.position)
  flash.position.copy(hit)
  flash.intensity = 16 * scale
  const outward = new T.Vector3(-x, -y, -z).normalize()
  const start=(burst++%bursts)*burstSize
  for (let i=start;i<start+burstSize;i++) {
    const b=particles[i]
    b.angle.set(0,0,0)
    b.painted=Math.random()>.37
    b.p.copy(hit)
    b.v
      .set(Math.random() - 0.5, Math.random() * 0.83, Math.random() - 0.5)
      .multiplyScalar((b.metal ? 14 : 35) * (0.6 + scale * 0.5))
    if (impactSite.building) {
      const intoWall = b.v.dot(outward)
      if (intoWall < 0) b.v.addScaledVector(outward, -1.38 * intoWall)
      b.v.addScaledVector(outward, scale * 2)
      if (impactSite.kind === 'Glass breach') b.v.multiplyScalar(0.42)
    }
    b.v.addScaledVector(velocity, b.metal ? 0.23 : 0.12)
    if (impactSite.building && impactSite.kind !== 'Glass breach') {
      const inward = b.v.dot(outward)
      if (inward < 0) b.v.addScaledVector(outward,-1.32*inward)
    }
    b.spin.set(Math.random() * 17, Math.random() * 21, Math.random() * 12)
    b.floor=Math.min(0,root.position.y)+.026
    b.size=.38+Math.random()*.82
    b.duration=b.life=(.44+Math.random()*.64)*(b.metal?2.1:.59)*Math.min(1,scale+.17)
  }
}
export function effects(dt: number, damage: number, velocity: number, grounded=false) {
  advanceCrush(dt)
  leak.step(dt,velocity,grounded)
  for (const w of player.wheels) if (w.userData.flat) tyrePressure(w,dt)
  stepFittings(dt)
  glass.step(dt)
  flash.intensity *= Math.exp(-dt * 12)
  // Share the impact light to avoid switching shader variants mid-chase.
  if(patrolFlash.intensity>flash.intensity){
    flash.position.copy(patrolFlash.position)
    flash.intensity=patrolFlash.intensity
  }
  bits.count = sparks.count = 0
  for (const b of particles) {
    if (b.life <= 0) continue
    b.life -= dt
    if(b.life<=0)continue
    if(b.metal)b.angle.addScaledVector(b.spin,dt)
    b.v.y -= (b.metal ? 9.81 : 16) * dt
    if (!b.metal) b.v.multiplyScalar(Math.exp(-2.75 * dt))
    b.p.addScaledVector(b.v, dt)
    if (b.p.y < b.floor) {
      b.p.y = b.floor
      b.v.y *= b.metal ? -.31 : -.52
      b.v.multiplyScalar(b.metal?.64:.81)
      if(b.metal && b.v.y<.38){
        b.v.y=0
        b.spin.multiplyScalar(Math.exp(-22*dt))
      }
    }
    const out = b.metal ? bits : sparks
    tmp.position.copy(b.p)
    if (b.metal) {
      tmp.rotation.set(b.angle.x,b.angle.y,b.angle.z)
      tmp.scale.set(.065,.012,.119).multiplyScalar(b.size*T.MathUtils.smoothstep(b.life,0,.24))
      out.setColorAt(out.count, b.painted ? paint.color : trimColor)
    } else {
      tmp.lookAt(vertex.copy(b.p).add(b.v))
      const heat=Math.max(0,b.life/b.duration)
      const width=(.003+.009*heat)*b.size
      tmp.scale.set(width,width,.013*b.v.length()*b.size)
      out.setColorAt(out.count,fragmentColor.setRGB(2.4*heat,heat*heat,.24*heat**4))
    }
    tmp.updateMatrix()
    out.setMatrixAt(out.count++, tmp.matrix)
  }
  for (const m of [bits, sparks]) {
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
  if (damage >= 32 && (puff -= dt) <= 0) {
    puff = damage > 75 ? 0.047 : 0.094
    const p = smoke[slot++ % smoke.length]
    p.age = 0
    p.sprite.material.rotation=Math.random()*6.28
    p.sprite.position.copy(vent)
    p.sprite.position.x += (Math.random() - .5)*.56
    p.sprite.position
      .applyQuaternion(root.quaternion)
      .add(root.position)
    p.sprite.material.color.set(vent.z < 0 && damage < 75 ? '#b5c3d0' : '#363942')
    p.velocity
      .set(Math.random() - 0.5, 1.5 + Math.random(), -T.MathUtils.clamp(velocity * .18,-8,8))
      .applyQuaternion(root.quaternion)
  }
  smoke.forEach(({ sprite, velocity: v }, i) => {
    const age = (smoke[i].age += dt)
    sprite.visible = age < 1.48
    if (!sprite.visible) return
    v.x+=dt*(.86*Math.sin(age*4+i)-v.x)
    v.z*=Math.exp(-dt*1.9)
    v.y+=dt*(1.7-v.y)
    sprite.material.rotation+=dt*(i%2 ? -.68 : .49)
    sprite.position.addScaledVector(v, dt)
    sprite.scale.setScalar(0.48 + age * 2.26)
    sprite.material.opacity = T.MathUtils.smoothstep(age,0,.13)*(1-age/1.48)*Math.min(.96,damage*.012)
  })
}
