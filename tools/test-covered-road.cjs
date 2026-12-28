// Start Vite first. Run with Playwright and Chrome available locally.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try {
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5196/')
    await page.waitForSelector('#displayRig canvas',{timeout:60000})
    await page.waitForSelector('#load',{state:'detached',timeout:40000})
    const result=await page.evaluate(async()=>{
      const src=name=>performance.getEntriesByType('resource')
        .find(e=>e.name.includes('/src/'+name+'.ts'))?.name || '/src/'+name+'.ts'
      const {reset,sight,drive,keys,state}=await import(src('drive'))
      const {player}=await import(src('scene'))
      const dt=1/30
      const pos=player.root.position
      const {underCanopy}=await import(src('blocks'))
      reset(false,247,{x:162.6,z:134,yaw:0})
      keys.add('KeyW')
      for(let i=0;i<240 && pos.z>30;i++)drive(dt)
      keys.clear()
      const hit=(x,y,z,dx,dy,dz)=>!sight(pos.clone().set(x,y-1.28,z),pos.clone().set(x+dx,y-1.28+dy,z+dz))
      const collision=[hit(160,2,80,0,9,0),hit(160,2,80,15,0,0),
        hit(160,2,80,-15,0,0),hit(160,2,80,0,5,0)]
      const cover=[underCanopy(160,80),underCanopy(160,34),underCanopy(173,80)]
      return {z:pos.z,damage:state.damage,collision,cover}
    })
    console.log('Kasumi East',result)
    assert.deepEqual(result.collision,[true,true,true,false])
    assert.deepEqual(result.cover,[true,false,false])
    assert(result.z<=30 && result.damage===0)
    assert.deepEqual(errors,[])
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
