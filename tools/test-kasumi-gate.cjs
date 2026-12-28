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
      const ray=(y,z)=>sight(pos.clone().set(9,y-1.28,z),pos.clone().set(60,y-1.28,z))
      const flights=[]
      for(const altitude of [64,101]){
        reset(false,247,{x:3,z:38,altitude,yaw:-Math.PI/2})
        keys.add('KeyW')
        for(let i=0;i<190 && pos.x<56;i++)drive(dt)
        keys.clear()
        flights.push({x:pos.x,y:pos.y,altitude,damage:state.damage})
      }
      return {rays:[ray(64,38),ray(82,38),ray(101,38),ray(64,26),ray(64,51)],flights}
    })
    assert.deepEqual(result.rays,[true,false,true,false,false])
    for(const f of result.flights){
      assert(f.x>=56 && Math.abs(f.y-f.altitude)<1 && f.damage===0,JSON.stringify(f))
    }
    assert.deepEqual(errors,[])
    console.log('Kasumi Gate collision and flight checks passed',result)
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
