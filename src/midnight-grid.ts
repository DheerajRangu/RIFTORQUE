import * as T from 'three'
import { batch } from './vehicle'
import { canvas, texture } from './car'

export function startingGrid(scene:T.Scene) {
  const root=new T.Group()
  root.name='Akari midnight grid'
  const beam=new T.MeshStandardMaterial({color:0x202934,metalness:.68})
  const white=new T.MeshBasicMaterial({color:0xeee6cc})
  const amber=new T.MeshBasicMaterial({color:0xffb353})
  const box=new T.BoxGeometry()
  function bar(m:T.Material,x:number,y:number,z:number,w:number,h:number,l:number) {
    const part=new T.Mesh(box,m)
    part.position.set(x,y,z)
    part.scale.set(w,h,l)
    root.add(part)
  }
  for(const side of [-1,1]){
    for(const z of [937,815]){
      bar(beam,side*4.28,2.14,z,.14,4.28,.16)
      bar(amber,side*4.28,2.6,z+.09,.06,2.78,.025)
    }
    bar(white,side*1.58,.044,942.2,2.64,.012,.15)
    for(const d of [-1,1])bar(white,side*1.58+d*1.32,.044,942.56,.08,.012,.72)
  }
  for(const z of [937,815])bar(beam,0,4.23,z,8.7,.72,.24)
  for(let i=0;i<22;i++)bar(white,-3.94+i*.375,.053,815+(i%2)*.38,.375,.015,.38)
  batch(root)
  const c=canvas(1024,96)
  c.fillStyle='#101820';c.fillRect(0,0,1024,96)
  c.fillStyle='#ffcc75';c.font='bold italic 66px sans-serif';c.textAlign='center'
  c.fillText('AKARI   /   MIDNIGHT',512,71)
  const banner=new T.Mesh(new T.PlaneGeometry(8,.68),new T.MeshBasicMaterial({map:texture(c)}))
  banner.position.set(0,4.23,815.14)
  root.add(banner)
  const lamps=Array.from({length:3},(_,i)=>{
    const bulb=new T.Mesh(new T.CircleGeometry(.255,24),new T.MeshBasicMaterial())
    bulb.position.set((i-1)*.95,4.22,937.14)
    root.add(bulb)
    return bulb
  })
  root.position.x=-240
  scene.add(root)
  return {root,show(n:number){
    lamps.forEach((m,i)=>m.material.color.setHex(n<=0?0x56ffaf:i<4-n?0xff3522:0x323338))
  }}
}
