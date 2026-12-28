import {impactSite} from './impact-site'
import * as T from 'three'
import {at,highway,nearest,unit} from './geography'
import {state,steering,meteorBurst} from './drive'
import {earn} from './garage'
import {meteor,sites,startMeteor,advanceMeteor,resolveMeteor,refuge,guard} from './meteor-rules'
import {wreck} from './overboard'

function build(scene:T.Scene){
  const root=new T.Group()
  scene.add(root)
  const mint=new T.MeshBasicMaterial({color:0x57ffdf})
  const gate=new T.Group()
  gate.position.copy(at(refuge))
  gate.rotation.y=highway[Math.round(refuge/unit)].angle
  root.add(gate)
  for(const side of [-1,0,1]){
    const bar=new T.Mesh(new T.BoxGeometry(side?.4:16,side?6:.4,.4),mint)
    bar.position.set(side*8,side?3:6,0)
    gate.add(bar)
  }
  const shield=new T.Mesh(new T.SphereGeometry(3.1,40,24),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying float rim;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying float rim;
      void main(){
        gl_FragColor=vec4(.12,.84,1.,.008+.41*pow(rim,4.));
      }`
  }))
  root.add(shield)
  const effects=sites.map((site,i)=>{
    const g=new T.Group()
    root.add(g)
    g.position.copy(at(site.s,site.lane,.09))
    g.rotation.y=highway[Math.round(site.s/unit)].angle
    const render=impactSite(g,Math.sign(site.lane),i)
    return {point:g.position,draw(s:number){
      g.visible=Number.isFinite(site.age)&&Math.abs(site.s-s)<240
      if(g.visible)render(site.age)
    }}
  })
  return {root,effects,shield}
}

export function meteorRace(scene:T.Scene,player:T.Group,launch:()=>void,halt:()=>void,exit:()=>void){
  const board=document.getElementById('meteorBoard') as HTMLDialogElement
  const line=document.getElementById('meteorLine')!
  const title=document.getElementById('meteorTitle')!
  let view:ReturnType<typeof build>|undefined
  function clear(){
    if(!view?.root.visible)return
    view.root.visible=meteor.active=steering.baySprint=false
    line.hidden=true
  }
  function begin(){
    board.close()
    launch()
    startMeteor()
    view??=build(scene)
    view.root.visible=steering.baySprint=true
    view.shield.visible=false
    for(const effect of view.effects)effect.draw(247)
    line.hidden=false
    line.textContent='Accelerate · Reach the green gate'
  }
  document.getElementById('meteorStart')!.onclick=begin
  document.getElementById('meteorExit')!.onclick=()=>{board.close();exit()}
  board.oncancel=e=>{e.preventDefault();board.close();exit()}
  function update(dt:number,abort:boolean){
    if(!meteor.active || !view)return false
    const p=player.position,path=nearest(p.x,p.z)
    const hit=advanceMeteor(dt,path.s,path.offset,i=>meteorBurst(view!.effects[i].point))
    if(hit){
      state.damage=Math.min(100,state.damage+hit)
      state.shake=Math.max(state.shake,.17)
    }
    const result=resolveMeteor(path.s,state.damage>=100?'Wrecked':abort||wreck.active||state.flying||path.dist>12?'Off course':'')
    if(result){
      clear()
      if(result.pay)earn(result.pay)
      halt()
      title.textContent=result.title+(result.pay?' · '+meteor.clean+'/7 clear · +'+result.pay+' CR':'')
      board.showModal()
      return true
    }
    view.shield.visible=meteor.shield>0
    view.shield.position.copy(p)
    for(const effect of view.effects)effect.draw(path.s)
    const next=sites.find(site=>!site.passed)
    const distance=next?next.s-path.s:Infinity
    const warning=next&&distance<135
    line.classList.toggle('danger',!!warning&&!meteor.shield)
    const hint=warning?(next.lane<0?'Keep right':'Keep left')+' · '+Math.max(0,Math.round(distance))+' m':
      'Exit '+Math.round(refuge-path.s)+' m'
    const pulseNow=warning && distance<=Math.min(80,Math.max(38,state.speed*1.05))
    line.textContent=Math.ceil(meteor.seconds)+'s / '+hint+' / '+(meteor.shield?'Shield up':meteor.cooldown?'Charging':pulseNow?'PULSE NOW':'Pulse ready')
    return false
  }
  return {board,begin,clear,update,guard,open(){halt();title.textContent='Meteor Apocalypse';board.showModal()}}
}
