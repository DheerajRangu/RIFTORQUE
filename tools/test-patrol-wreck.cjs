// Run against the Vite dev server with Playwright and Chrome installed.
const TARGET_URL=process.env.NEON_URL||'http://127.0.0.1:5196/'
const {chromium}=require('playwright')
;(async()=>{const b=await chromium.launch({channel:'chrome',headless:false})
try{
const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:false})
const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,110));if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text())})
p.on('console',m=>{if(m.text().startsWith('IMPORT'))console.log(m.text())});await p.addInitScript(()=>localStorage.setItem('neon.city.preferences',JSON.stringify({graphics:3,cinema:true})));await p.goto(TARGET_URL)
await p.waitForSelector('#displayRig canvas',{timeout:60000})
await p.waitForSelector('#load',{state:'detached',timeout:25000});await p.evaluate(async()=>{
const src=n=>performance.getEntriesByType('resource').find(e=>e.name.includes('/src/'+n+'.ts'))?.name||'/src/'+n+'.ts'
const {scene,renderer,cam,render,worldTime}=await import(src('scene'))
const {player}=await import(src('scene'))
const dt=1/30
const {units,disableUnit,heat,resetPolice}=await import(src('pursuit'))
const {pursuit}=await import(src('pursuit'))
const wreckLayer=scene.children.find(o=>o.children.some(c=>c.isLineSegments&&c.geometry.attributes.position.count===880));if(!wreckLayer)throw Error('missing layer')
const p=player.root.position.clone()
for(const hz of [30,60]){
 resetPolice();heat.level=3
 const m=units[1]
 m.root.position.copy(p);m.root.position.z+=7;m.root.position.x+=3
 m.active=m.root.visible=true;m.speed=26;m.attack=.001;m.sense=.04
 for(let i=0;i<4.2*hz;i++){
  p.z-=20/hz
  pursuit(1/hz,p,0,20,()=>true,[])
  if(!i&&m.recover!==4)throw Error("missed recovery")
  if(i<hz*3&&m.attack)throw Error("early attack")
 }
 if(m.recover>0)throw Error("stuck recovery")
 console.log("IMPORT recovery "+hz)
}
resetPolice()
for(const [i,u] of units.entries()){
 u.active=u.root.visible=true;u.root.position.copy(p);u.root.position.x+=i*3
 disableUnit(u,p,40)
}
for(let i=0;i<13;i++)pursuit(dt,p,0,0,()=>true,[])
if(!units.every(u=>u.wreck.fired)||!wreckLayer.visible)throw Error("pool "+JSON.stringify([heat.level,wreckLayer.visible,units.map(u=>[u.wreck.fired,u.slide,u.active])]))
resetPolice()
if(wreckLayer.visible||units.some(u=>u.slide||u.root.visible))throw Error("cleanup")
console.log('IMPORT pool reset '+units.length)
disableUnitTest()
function disableUnitTest(){
 const u=units[0]
 u.active=u.root.visible=true
 disableUnit(u,p,12)
 for(let i=0;i<20;i++)pursuit(dt,p,0,0,()=>true,[])
 if(u.wreck.fired||heat.blast)throw Error('minor ignition')
 resetPolice()
}
})
if(errors.length)throw Error(errors.join(" "))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
