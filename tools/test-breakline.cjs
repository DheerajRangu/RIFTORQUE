// Run against the Vite dev server with Playwright and Chrome installed.
const TARGET_URL=process.env.NEON_URL||'http://127.0.0.1:5196/'
const {chromium}=require('playwright')
;(async()=>{const b=await chromium.launch({channel:'chrome',headless:false})
try{
const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:false})
const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,110));if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text())})
p.on('console',m=>{if(m.text().startsWith('IMPORT'))console.log(m.text())});await p.addInitScript(()=>performance.setResourceTimingBufferSize(5000));await p.addInitScript(()=>localStorage.setItem('neon.city.preferences',JSON.stringify({graphics:3,cinema:true})));await p.goto(TARGET_URL)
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
const {chain,block}=await import(src('breakline'))
const {garage}=await import(src('garage'))
const {strip}=await import(src('pursuit'))
for(const hz of [30,60]){
 const step=(speed=34,seen=true,cars=[])=>pursuit(1/hz,p,0,speed,()=>seen,cars)
 resetPolice();heat.level=5;heat.free=true
 p.set(3,0,42)
 step(34,true,[{root:{visible:true,position:p.clone().set(-7.6,0,-74),userData:{}}}])
 if(block.active)throw Error('blocked exit')
 step()
 if(!block.active||!strip.root.visible||!heat.warning.includes('LEFT'))throw Error('no trap '+JSON.stringify([heat,block]))
 step()
 if(units[1].attack||units[2].attack)throw Error('overlap')
 console.log('IMPORT trap '+hz+' '+heat.warning)
 p.set(-8,0,-81)
 step()
 if(chain.bonus!==25||strip.flat)throw Error('dodge '+JSON.stringify(chain))
 resetPolice();heat.level=2;heat.points=55
 p.set(3,0,42)
 for(const [i,u] of units.slice(0,2).entries()){
  u.active=u.root.visible=true;u.root.position.copy(p);u.root.position.z+=20+i*4
  u.speed=i?39:2;u.sense=.2;u.sees=true;u.aim.copy(p)
 }
 step()
 if(heat.wrecks!==2||chain.label!=='PILEUP')throw Error('pileup '+heat.wrecks)
 const credits=garage.credits
 for(let i=0;i<hz*2;i++)step(34,false)
 if(chain.count!==2)throw Error('chain '+JSON.stringify(chain))
 const due=heat.reward+chain.bonus
 for(let i=0;i<hz*10;i++)step(34,false)
 if(garage.credits!==credits+due||chain.bonus)throw Error('bank '+JSON.stringify([garage.credits,credits,due,heat]))
 console.log('IMPORT bank '+hz+' '+due)
 resetPolice();heat.level=3;p.set(3,0,42)
 step()
 if(!heat.rolling||!block.active)throw Error('rolling trap')
 pursuit(1/hz,p,Math.PI/2,34,()=>true,[])
 if(block.active)throw Error('stale trap')
 resetPolice();heat.level=1
 const a=units[0]
 a.active=a.root.visible=true
 a.root.position.copy(p);a.root.position.z+=5
 a.speed=0;a.sense=.2;a.sees=true
 chain.award('TEST',32)
 heat.capture=5
 step(0)
 if(garage.credits!==credits+due||chain.bonus||!heat.outcome.includes('Busted'))throw Error('arrest')
 console.log('IMPORT turn and arrest '+hz)
}
})
if(errors.length)throw Error(errors.join(" "))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
