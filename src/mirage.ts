import {roofX,roof,roofs,floorY,rise} from './roof-run'
import * as T from 'three'
import { canvas, texture } from './car'
import { batch } from './vehicle'
import { ruins, falling, destruction } from './demolition'
import { lotId, wheelLot } from './blocks'
import { ramps, avenue, rampHeight, runLength } from './stunts'

const box = new T.BoxGeometry()
const steel = new T.MeshStandardMaterial({ color: '#283247', metalness: 0.74, roughness: 0.38 })
const light = (color: string) => new T.MeshBasicMaterial({ color })
const pearl = light('#fff4da'),
  rose = light('#ff3979'),
  blue = light('#50ecff')
function bar(
  group: T.Group,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  angle = 0,
) {
  const o = new T.Mesh(box, mat)
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.rotation.z = angle
  group.add(o)
  return o
}

function jump(r: (typeof ramps)[number], i: number) {
  const root = new T.Group(),
    frame = new T.Group(),
    neon = light(r.color)
  root.position.set(avenue + 4.9, 0, r.lip)
  const road = canvas(512, 1024)
  road.fillStyle = '#12192b'
  road.fillRect(0, 0, 512, 1024)
  for (let y = 0; y < 1024; y += 16) {
    road.fillStyle = y % 128 === 0 ? '#050918' : '#242d43'
    road.fillRect(0, y, 512, 4)
  }
  for (let x = 0; x <= 1; x++) {
    road.fillStyle = r.color
    road.fillRect(x * 500, 0, 12, 1024)
    for (let j = 0; j < 50; j++) {
      road.fillStyle = j % 2 ? '#fffcee' : r.color
      road.fillRect(23 + x * 452, j * 21, 14, 13)
    }
  }
  road.shadowBlur = 22
  road.shadowColor = r.color
  for (let k = 0; k < 6; k++) {
    const y = k * 166 + 27
    road.beginPath()
    road.moveTo(54, y + 88)
    road.lineTo(256, y)
    road.lineTo(458, y + 88)
    road.lineWidth = 34
    road.strokeStyle = k % 2 ? r.color : '#ffffff'
    road.stroke()
  }
  const deck = new T.PlaneGeometry(9.2, runLength, 1, 22)
  const p = deck.attributes.position
  for (let j = 0; j < p.count; j++) {
    const t = p.getY(j) / runLength + 0.5
    p.setXYZ(j, p.getX(j), 0.035 + rampHeight(t), runLength * (1 - t))
  }
  deck.computeVertexNormals()
  const map = texture(road)
  map.anisotropy = 4
  root.add(new T.Mesh(deck, new T.MeshBasicMaterial({ map, side: T.DoubleSide })))
  for (let k = 0; k < 11; k++) {
    const h = rampHeight(1 - k / 11)
    bar(frame, steel, 0, h / 2 - 0.1, k * 2 + 0.96, 9.1, h - 0.08, 2)
    bar(frame, neon, 0, h - 0.095, k * 2, 9.4, 0.12, 0.16)
    for (const s of [-1, 1]) {
      bar(frame, steel, s * 4.65, h / 2, k * 2, 0.27, h + 0.1, 0.26)
      bar(frame, neon, s * 4.65, h + 0.09, k * 2, 0.18, 0.13, 2).rotation.x = 0.27
    }
  }
  // Twin banks of sequenced runway lights and a festival truss.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 13; k++) {
      bar(frame, neon, s * 4.55, 0.033, 25 + k * 3, 0.19, 0.03, 1.9)
      bar(frame, pearl, s * 4.4, 0.035, 25 + k * 3, 0.09, 0.03, 0.53)
    }
    const x = s * 10.2 - 4.9
    for (const off of [-0.36, 0.36]) bar(frame, steel, x + off, 5, 54, 0.21, 10, 0.38)
    for (let b = 0; b < 10; b++)
      bar(frame, steel, x, b + 0.5, 54, 0.105, 1.22, 0.15, b % 2 ? 0.62 : -0.62)
    bar(frame, neon, x, 4.3, 54.25, 0.18, 8.6, 0.17)
    for (let j = 0; j < 8; j++) {
      const z = 36 - j * 5
      bar(frame, steel, x, 2.7, z, 0.11, 5.4, 0.11)
      bar(frame, neon, x, 4.4, z, 0.19, 2.4, 0.52)
      bar(frame, pearl, x, 5.7, z, 0.19, 0.15, 0.52)
    }
  }
  bar(frame, steel, -4.9, 9.1, 54, 21.2, 2.6, 1.04)
  for (const y of [7.84, 10.36]) bar(frame, neon, -4.9, y, 54.53, 21.24, 0.086, 0.1)
  const sign = canvas(1536, 176)
  sign.fillStyle = '#070e23'
  sign.fillRect(0, 0, 1536, 176)
  sign.font = 'italic 900 96px sans-serif'
  sign.fillStyle = r.color
  sign.fillText('0' + (i + 1), 48, 121)
  sign.fillText(r.name.toUpperCase(), 860, 121, 640)
  sign.fillStyle = '#fcfff6'
  sign.fillText('MIRAGE MILE', 224, 121, 552)
  const banner = new T.Mesh(
    new T.PlaneGeometry(20.92, 2.37),
    new T.MeshBasicMaterial({ map: texture(sign) }),
  )
  banner.position.set(-4.9, 9.1, 54.55)
  root.add(banner)
  batch(frame)
  root.add(frame)
  return root
}

function ferris() {
  const stand = new T.Group(),
    rim = new T.Group()
  stand.position.set(wheelLot.x, 0, wheelLot.z)
  rim.position.y = 28
  bar(stand, steel, 0, 1.5, 0, 32, 3, 10)
  for (const s of [-1, 1]) {
    bar(stand, rose, 0, 2.91, s * 5, 31, 0.16, 0.1)
    for (const k of [-1, 1]) {
      bar(stand, steel, k * 6, 15, s * 3.4, 1.4, 29, 1.5, k * 0.44)
      bar(stand, blue, k * 6, 15, s * 4.2, 0.18, 29, 0.14, k * 0.44)
    }
    for (const rad of [4, 16, 18, 21]) {
      const loop = new T.Mesh(
        new T.TorusGeometry(rad, 0.145, 6, 96),
        rad === 21 || rad === 4 ? rose : blue,
      )
      loop.position.z = s * 1.85
      rim.add(loop)
    }
  }
  const hub = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 9, 24), pearl)
  hub.rotation.x = Math.PI / 2
  rim.add(hub)
  const cabins = new T.InstancedMesh(box, steel, 24)
  const windows = new T.InstancedMesh(box, pearl, 24)
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12
    const x = Math.cos(a),
      y = Math.sin(a)
    for (const s of [-1, 1]) {
      bar(rim, steel, 10 * x, 10 * y, s * 1.8, 21, 0.26, 0.24, a)
      bar(rim, k % 3 ? rose : pearl, 11 * x, 11 * y, s * 1.98, 18, 0.072, 0.095, a)
      bar(rim, blue, 18.4 * x, 18.4 * y, s * 1.9, 6, 0.105, 0.12, a + s * 0.93)
    }
    bar(rim, steel, 21 * x, 21 * y, 0, 0.21, 0.21, 4.4)
    windows.setColorAt(k, new T.Color(k % 2 ? '#ffb758' : '#7dfaff'))
  }
  batch(stand)
  batch(rim)
  stand.add(rim, cabins, windows)
  const matrix = new T.Matrix4()
  const id = lotId(wheelLot.x, wheelLot.z)
  return {
    stand,
    update(time: number) {
      const age = ruins.has(id) ? destruction.clock - (falling.get(id) ?? -10) : 0
      stand.visible = age < 3
      stand.rotation.x = -Math.min(1, age * age * 0.2) * 1.47
      stand.position.y = -Math.max(0, age - 2) * 12
      rim.rotation.z = time * 0.145
      for (let k = 0; k < 24; k++) {
        const angle = (k * Math.PI) / 12 + rim.rotation.z
        const x = Math.cos(angle) * 21,
          y = 28 + Math.sin(angle) * 21 - 1.5
        cabins.setMatrixAt(k, matrix.makeScale(2.83, 2.68, 3.1).setPosition(x, y, 0))
        windows.setMatrixAt(k, matrix.makeScale(2.87, 1.13, 3.14).setPosition(x, y + 0.19, 0))
      }
      cabins.instanceMatrix.needsUpdate = windows.instanceMatrix.needsUpdate = true
    },
  }
}

export function mirage(scene: T.Scene) {
  const jumps = ramps.map(jump)
  const wheel = ferris()
  const course=rooftopCourse()
  scene.add(...jumps, wheel.stand,course)
  return (x: number, z: number, time: number) => {
    course.visible=roof.active || (roof.exit && Math.abs(x-roofX)<320 && z>890 && z<2000)
    for (const j of jumps) j.visible = Math.abs(z - j.position.z) < 390 && Math.abs(x - avenue) < 275
    wheel.stand.visible = Math.abs(x - avenue) < 490 && Math.abs(z - wheelLot.z) < 490
    if (wheel.stand.visible) wheel.update(time)
  }
}

// Parking structures over the Foundry service road. The garage levels
// leave the ground road open and use a shared batch for all three roofs.
function rooftopCourse() {
  const structure=new T.Group(), detail=new T.Group()
  const concrete=new T.MeshStandardMaterial({color:0x606876,roughness:.77})
  const surface=canvas(512,512)
  surface.fillStyle='#474950'
  surface.fillRect(0,0,512,512)
  let seed=17
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(let j=0;j<76000;j++){
    surface.fillStyle=rand()<.5?'#15172972':'#aaa59853'
    surface.fillRect(rand()*512,rand()*512,rand()*2+.4,rand()*2+.4)
  }
  for(const x of [0,128,256,384]){
    surface.fillStyle='#11152699'
    surface.fillRect(x,0,2,512)
    surface.fillRect(0,x,512,2)
  }
  const map=texture(surface)
  map.wrapT=T.RepeatWrapping
  map.repeat.y=8
  map.anisotropy=4
  const asphalt=new T.MeshStandardMaterial({map,roughness:.71})
  const amber=light('#ffc04c')
  for (const [i,deck] of roofs.entries()){
    const span=deck.start-deck.edge, mid=(deck.start+deck.edge)/2
    bar(detail,concrete,0,-.43,mid,20,.82,span)
    const road=new T.Mesh(new T.PlaneGeometry(20,span),asphalt)
    road.rotation.x=-Math.PI/2
    road.position.z=mid
    structure.add(road)
    for(const sign of [-1,1]){
      const x=sign*9.68
      for(let z=deck.edge+3;z<deck.start;z+=12){
        bar(detail,concrete,x,-floorY/2,z,.61,floorY,.95)
        bar(detail,steel,x,.38,z,.16,.78,.16)
        bar(detail,pearl,x,.82,z,.18,.13,.18)
      }
      for(let level=1;level<=11;level++){
        if(sign===1)bar(detail,concrete,0,-level*4.4,mid,20,.48,span)
        bar(detail,level%3?steel:amber,x,-level*4.4+.36,mid,.22,.21,span)
      }
      bar(detail,blue,sign*9,.027,mid,.14,.03,span)
      // Ventilation cabinets and hazard beacons along the service edge.
      for(let z=deck.edge+16;z<deck.start-5;z+=36){
        const x=sign*9.41
        bar(detail,steel,x,.74,z,.93,1.48,3.8)
        bar(detail,concrete,x,1.51,z,1.02,.11,3.93)
        for(let j=0;j<7;j++)bar(detail,concrete,sign*8.94,.31+j*.13,z,.05,.049,3.35)
        bar(detail,amber,x,1.68,z,.26,.24,.24)
        bar(detail,steel,x,2.88,z-3,.09,5.76,.09)
        bar(detail,i?rose:blue,x,4.3,z-3,.17,3.2,.21)
      }
      for(let z=deck.edge+4;z<deck.start-3;z+=6){
        bar(detail,pearl,sign*4,.034,z,.12,.02,2.42)
        bar(detail,steel,sign*7,.021,z,3.41,.016,.11)
      }
      if(i>0)bar(detail,amber,sign*1.6,.035,deck.start-31,.11,.035,62)
      if(i<2)for(let j=0;j<24;j++){
        const y=rise(j),low=rise(j+1),z=deck.edge+j+.5
        const slope=Math.atan(y-low)
        if(sign===1)bar(detail,steel,0,(y+low)/2-.08,z,19,.19,1.08).rotation.x=slope
        bar(detail,amber,sign*8.75,(y+low)/2+.066,z,.18,.06,1.09).rotation.x=slope
        if(j%4===1)bar(detail,i?rose:blue,sign*1.57,(y+low)/2+.068,z,3.44,.055,.23).rotation.set(slope,sign*-.35,0,'XYZ')
      }
    }
    if(i>0)for(let k=0;k<8;k++)
      bar(detail,amber,0,.032,deck.start-1-k*.5,3.2,.03,.22)
    if(i===2)for(let j=0;j<20;j++)for(let k=0;k<3;k++)
      bar(detail,(j+k)%2?pearl:steel,j-9.5,.024,deck.edge+20+k,1,.03,1)
  }
  batch(detail)
  structure.position.set(roofX,floorY,0)
  structure.add(detail)
  return structure
}
