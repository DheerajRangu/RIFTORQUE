import * as T from 'three'
import {batch} from './vehicle'
import {state,hazardImpact} from './drive'
import {earn} from './garage'
import {invasion as run,beginInvasion,advanceInvasion,disrupt,inRange,ships,approach,exitZ} from './invasion-rules'

function fleet(scene:T.Scene){
  const root=new T.Group()
  const hull=new T.MeshStandardMaterial({color:0x39405a,roughness:.42,metalness:.68})
  const black=new T.MeshStandardMaterial({color:0x111427,roughness:.27,metalness:.54})
  const mint=new T.MeshBasicMaterial({color:0x57ffec})
  const hot=new T.MeshBasicMaterial({color:0xff3569})
  const violet=new T.MeshBasicMaterial({color:0xbc83ff})
  const cube=new T.BoxGeometry()
  const carrier=new T.Group()
  function plate(top:number,bottom:number,height:number,y:number,m:T.Material){
    const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,height,64),m)
    mesh.position.y=y
    carrier.add(mesh)
  }
  plate(63,108,11,6,hull)
  plate(108,89,5,-2,black)
  plate(87,42,10,-9,hull)
  plate(42,27,5,-16,black)
  for(const [r,y] of [[106,.2],[82,-5.8],[46,-13],[29,-18.5]]){
    const band=new T.Mesh(new T.TorusGeometry(r,.62,6,96),violet)
    band.rotation.x=Math.PI/2
    band.position.y=y
    carrier.add(band)
  }
  for(let j=0;j<48;j++){
    const a=j*Math.PI/24
    for(const [r,y,w,h,d,m] of [
      [95,-2,9,5,24,hull],[102,-4.6,5,.5,8,mint],
      [61,-10,4,5,29,black],[43,-14,1.4,1,13,violet],
    ] as const){
      const mesh=new T.Mesh(cube,m)
      mesh.position.set(r*Math.sin(a),y,r*Math.cos(a))
      mesh.scale.set(w,h,d)
      mesh.rotation.y=a
      carrier.add(mesh)
    }
  }
  batch(carrier)
  const ray=new T.CylinderGeometry(19,46,154,48,1,true)
  const beamMaterial=new T.MeshBasicMaterial({color:0xff246c,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
  const stations=ships.map((z,i)=>{
    const ship=carrier.clone()
    ship.position.set(approach.x,175,z)
    ship.rotation.y=i
    const beam=new T.Mesh(ray,beamMaterial)
    beam.position.set(approach.x,80,z)
    const core=new T.Mesh(new T.CylinderGeometry(23,19,4,32),hot)
    core.position.set(approach.x,155,z)
    root.add(ship,beam,core)
    return {ship,beam,core}
  })
  const drone=new T.Group()
  drone.add(new T.Mesh(new T.CylinderGeometry(1.3,3.2,.88,12),hull))
  const lens=new T.Mesh(new T.SphereGeometry(.73,12,8),hot)
  lens.position.set(0,-.25,2)
  drone.add(lens)
  for(const side of [-1,1]){
    const blade=new T.Mesh(cube,black)
    blade.scale.set(3,.32,1.8)
    blade.position.x=side*2.8
    blade.rotation.z=side*.4
    drone.add(blade)
    const ring=new T.Mesh(new T.TorusGeometry(1,.14,6,24),violet)
    ring.position.set(side*3.6,.3,.9)
    drone.add(ring)
  }
  batch(drone)
  const scouts=[drone,drone.clone()]
  const portal=new T.Mesh(new T.TorusGeometry(35,.9,8,72),mint)
  portal.position.set(approach.x,approach.altitude,exitZ)
  const pulse=new T.Mesh(new T.TorusGeometry(1,.024,6,48),mint)
  root.add(...scouts,portal,pulse)
  scene.add(root)
  function draw(p:T.Vector3){
    stations.forEach(({ship,beam,core},i)=>{
      ship.rotation.y=i+run.time*.084
      beam.visible=i>run.index || (i===run.index && !run.freed)
      core.material=beam.visible?hot:mint
    })
    const d=run.z-ships[run.index]
    const near=Math.abs(d)<270
    scouts.forEach((scout,i)=>{
      scout.visible=near && (!run.freed || run.burst>0)
      if(!scout.visible)return
      const retreat=run.freed?(.65-run.burst)*60:0
      const side=i?1:-1
      scout.position.set(p.x+side*(10+Math.sin(run.time*2)*2+retreat),p.y+3+2*Math.cos(run.time*3+i)+retreat,p.z-17-Math.min(100,Math.abs(d)*.24))
      scout.rotation.set(0,-side*.38,side*(.23*Math.cos(run.time*3)+retreat*.12))
    })
    pulse.visible=run.burst>0
    if(pulse.visible){
      pulse.position.copy(p).z-=12
      pulse.scale.setScalar(1+(.65-run.burst)*58)
    }
  }
  return {root,draw}
}

export function alienInvasion(scene:T.Scene,player:T.Group,launch:()=>void,halt:()=>void,exit:()=>void){
  const board=document.getElementById('alienBoard') as HTMLDialogElement
  const title=document.getElementById('alienTitle')!
  const line=document.getElementById('alienLine')!
  let view:ReturnType<typeof fleet>|undefined
  function clear(){
    if(!view?.root.visible)return
    view.root.visible=false
    run.active=false
    line.hidden=true
  }
  function begin(){
    board.close()
    launch()
    beginInvasion()
    view??=fleet(scene)
    view.root.visible=true
    line.hidden=false
    update(0,false)
  }
  document.getElementById('alienStart')!.onclick=begin
  document.getElementById('alienExit')!.onclick=()=>{board.close();exit()}
  board.oncancel=e=>{e.preventDefault();board.close();exit()}
  function pulse(){
    if(disrupt())state.fuel=Math.min(100,state.fuel+28)
  }
  function update(dt:number,abort:boolean){
    if(!run.active||!view)return false
    const p=player.position
    const result=advanceInvasion(dt,p.x,p.y,p.z,abort||!state.flying||state.folded?'Flight lost':state.damage>=100?'Wrecked':'')
    if(result?.hit)hazardImpact(2,0)
    if(result && 'title' in result){
      clear()
      if(result.pay)earn(result.pay)
      halt()
      title.textContent=result.title+(result.pay?' · +'+result.pay+' CR':'')
      board.showModal()
      return true
    }
    view.draw(p)
    const d=Math.ceil(p.z-ships[run.index])
    const hint=run.index===ships.length?'Ring · 98 m altitude · '+Math.ceil(p.z-exitZ)+' m':
      run.freed?'Lock broken · Nitro +28':inRange()?'PULSE NOW [B]'+(run.lock?' · '+(3-run.lock).toFixed(1)+'s':''):
      'Mothership · '+d+' m'
    line.classList.toggle('danger',inRange())
    line.textContent=Math.ceil(60-run.time)+'s / '+run.broken+' of 4 · '+hint
    return false
  }
  return {board,clear,begin,update,pulse,open(){halt();title.textContent='Alien Invasion';board.showModal()}}
}
