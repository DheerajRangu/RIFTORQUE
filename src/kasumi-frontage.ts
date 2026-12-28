import * as T from 'three'
import { canvas, texture } from './car'
import { signSheet } from './kasumi-station'
import type { SetPiece } from './streetscape'

// One paper texture across all three strings. The tinted instances retain
// the printed crest and bamboo ribs even when the bulb is lit.
export function paperLights() {
  const c=canvas(512,256)
  const light=c.createLinearGradient(0,0,0,256)
  for(const [stop,color] of [[0,'#4a3128'],[.22,'#f5dbad'],[.48,'#fffcea'],
    [.78,'#ffe6bc'],[1,'#533424']] as const) light.addColorStop(stop,color)
  c.fillStyle=light
  c.fillRect(0,0,512,256)
  for(let i=0;i<24;i++){
    c.fillStyle='rgba(66,22,10,.38)'
    c.fillRect(0,15+10*i,512,2)
    c.fillStyle='rgba(255,248,219,.42)'
    c.fillRect(0,17+10*i,512,1)
  }
  c.strokeStyle='#392720'
  c.lineWidth=4
  for(const x of [64,192,320,448]){
    c.beginPath()
    c.ellipse(x,128,39,30,0,0,Math.PI*2)
    c.stroke()
    for(let j=-1;j<=1;j++){
      c.beginPath()
      c.moveTo(x-24,128+j*10)
      c.bezierCurveTo(x-6,110+j*10,x+6,146+j*10,x+24,128+j*10)
      c.stroke()
    }
  }
  const material=new T.MeshBasicMaterial({map:texture(c)})
  const shape=new T.LatheGeometry([.124,.183,.234,.254,.254,.234,.183,.124]
    .map((r,i)=>new T.Vector2(r,(i-3.5)*.1)),16)
  const matrix=new T.Matrix4(), tint=new T.Color()
  return (row:T.Group)=>{
    const lamps=new T.InstancedMesh(shape,material,15)
    lamps.count=0
    lamps.layers.enable(2)
    row.add(lamps)
    return (x:number,y:number,z:number,gold:boolean)=>{
      const i=lamps.count++
      lamps.setMatrixAt(i,matrix.makeRotationY(Math.PI/4).setPosition(x,y,z))
      lamps.setColorAt(i,tint.setHex(gold?0xffce83:0xff6245))
    }
  }
}

// Keep the pedestrian through-route and central sliding doors clear.
// The shop's SetPiece owns the furniture, printed panels and contact shade.
export function shopfront(g:SetPiece,side:number) {
  const east=side>0, yaw=-side*Math.PI/2
  const {art:c,panel,finish}=signSheet(384,512)
  const wood=east?0x9e5129:0x996646, metal=0x232a31, trim=0xd99a50
  const shade=canvas(64,64)
  const fade=shade.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'rgba(4,3,6,.86)')
  fade.addColorStop(.6,'rgba(6,4,8,.42)')
  fade.addColorStop(1,'rgba(6,4,8,0)')
  shade.fillStyle=fade
  shade.fillRect(0,0,64,64)
  const shadow=new T.MeshBasicMaterial({map:texture(shade),transparent:true,depthWrite:false})
  const plane=new T.PlaneGeometry()
  c.fillStyle=east?'#301d1a':'#102b2c'
  c.fillRect(0,0,384,512)
  c.strokeStyle='#e7b46a'
  c.lineWidth=6
  c.strokeRect(12,12,360,488)
  c.textAlign='center'
  c.fillStyle='#ffd185'
  c.font='bold 55px serif'
  c.fillText(east?'夜の麺':'珈琲',192,91)
  c.font='bold 30px sans-serif'
  c.fillText(east?'NIGHT NOODLES':'PORT ROAST',192,145)
  c.fillRect(45,174,294,3)
  const lines=east?['Shoyu   850','Miso   950','Gyoza   480']:['Espresso   380','Latte   520','Cold brew   550']
  c.fillStyle='#fff2cf'
  lines.forEach((line,i)=>c.fillText(line,192,245+i*61))
  c.fillText(east?'夜市':'自家焙煎',192,457)
  const bay=east?42:32
  for(const z of [bay-3.6,bay+3.6]){
    const x=side*15.4
    g.addPart(plane,shadow,0xffffff,x,.249,z,1.65,4.8,1,0,0,-Math.PI/2)
    for(const end of [-1,1]){
      g.box(metal,x,.443,z+end*.91,.49,.41,.086)
      g.box(trim,x,.266,z+end*.91,.56,.056,.14)
    }
    for(let j=-2;j<=2;j++) g.box(wood,x+j*.101,.673,z,.091,.073,2.32)
    for(let j=0;j<3;j++) g.box(wood,x+side*.227,.83+j*.12,z,.062,.099,2.32)
    for(const end of [-1,1]) g.box(metal,x+side*.245,.855,z+end*.91,.047,.57,.063)
    // Slatted dividers with recessed light strips.
    const edge=z+Math.sign(z-bay)*1.36
    for(let j=0;j<7;j++)g.box(wood,side*(15.1+j*.14),1.61,edge,.061,2.74,.086)
    for(const h of [.32,2.96])g.box(metal,side*15.52,h,edge,.99,.092,.11)
    g.lit(0xffc780,side*15.045,1.61,edge,.03,2.57,.036)
  }
  const z=bay-1.92
  const x=side*15.22
  for(const dz of [-.388,.388])g.box(wood,x,.917,z+dz,.108,1.35,.068)
  g.box(metal,x,1,z,.093,1.06,.744)
  g.lit(0xffdc97,x,1.57,z,.133,.037,.84)
  panel(0,0,384,512,x-side*.05,1,z,.74,1.03,yaw)
  finish(g)
}
