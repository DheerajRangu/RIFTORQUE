import * as T from 'three'
import { garage, earn, cars, equip } from './garage'
import { car } from './car'
import { batch } from './vehicle'
import './night-strip.css'

import { startingGrid } from './midnight-grid'
import {serviceTunnel} from './heist-view'
import {descend} from './heist-physics'
import {scan,scanners,depth} from './heist-rules'
import { roster as crews, records, lengthOf, available, distanceAt, finishTime, gridSeconds, spare, settle } from './midnight'
import {breakaway,blocked,blockade,sideExit,exitLane} from './midnight'
import {roadblock} from './breakaway'
export const stripRun = { active: false, countdown: 0, crew: -1, showcase:0 }
export function bayAt(x: number, z: number) {
  if (Math.abs(z - 915) < 3.8 && x > -231 && x < -214) return 1
  if (Math.abs(z - 845) < 3.8 && x < -249 && x > -266) return 2
  return 0
}

const board = document.getElementById('nightBoard') as HTMLDialogElement
const line = document.getElementById('nightLine')!
const status = document.getElementById('nightResult')!
export function nightClubs(
  scene: T.Scene,
  player: T.Group,
  halt: () => void,
  unpause: () => void,
  launch: (reverse: boolean, midnight?: boolean) => void,
  tone: (green:boolean)=>void,
  championship: () => void,
  changeCar:()=>void,
) {
  let rival: ReturnType<typeof car> | undefined
  let returning = false,
    reverse = false,
    elapsed = 0,
    started = false,
    held = 0
  const zone = new T.Mesh(
    new T.PlaneGeometry(6, 14),
    new T.MeshBasicMaterial({
      color: 0x42f3d5,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    }),
  )
  zone.rotation.x = -Math.PI / 2
  zone.position.set(-240, 0.065, 941)
  zone.visible = false
  scene.add(zone)
  let grid: ReturnType<typeof startingGrid> | undefined
  let chosen=0, stake=0, previous=0, lastLight=4
  const stakeMenu=document.getElementById('midStake') as HTMLSelectElement
  const startButton=document.getElementById('midStart') as HTMLButtonElement
  let purse:ReturnType<typeof breakaway>
  let police:ReturnType<typeof roadblock>|undefined
  let victory=''
  let underground=false, scans=0, lastX=0, nextGate=0
  let passage: ReturnType<typeof serviceTunnel>|undefined
  const garageCars=document.getElementById('bayCars') as HTMLSelectElement
  garageCars.onchange=()=>{
    const id=Number(garageCars.value)
    if(garage.vault46 && garage.owned.includes(id) && equip(id)){
      changeCar()
      choose(chosen)
    }
  }
  const tabs=crews.map((c,i)=>{
    const b=document.createElement('button')
    b.onclick=()=>choose(i)
    document.getElementById('midCrews')!.append(b)
    return b
  })
  function brief(){
    const c=crews[chosen], offered=Number(stakeMenu.value)
    if(underground && offered<0){
      const risk=offered===-2
      document.getElementById('midBrief')!.textContent=c.driver+' · '+c.time.toFixed(2)+' s · Dodge the centre cruiser at 210 m. Take the right exit at 450 m or finish at 500 m. Separate run · win +'+(120*(chosen-2)+(risk?100:0))+' CR net.'+(risk?' Loss or quit costs 100 CR.':'')
      startButton.textContent=risk?'Stake 100 CR':'Start free'
      return
    }
    document.getElementById('midBrief')!.textContent =
      c.driver+' · '+cars[c.car].name+' · '+lengthOf(chosen)+' m · '+c.time.toFixed(2)+' s. '+(
        garage.heldCar && garage.heldBy===chosen ? 'Win to recover '+cars[garage.heldCar].name+'.' :
        offered ? 'Win their car or lose '+cars[offered].name+' until you win a free rematch.' :
        underground && garage.vault46?'Nitro on green. Each gold gate adds 40 CR to a win.':underground?'Nitro on green. Win through all three gold gates to unlock Garage 46 (+500 CR).':'Hold accelerate through the countdown. Use nitro on green.')
    startButton.textContent=offered?'Confirm pink slip':'Race free'
  }
  function choose(i:number){
    chosen=i
    tabs.forEach((b,n)=>{
      b.hidden=(n>=3)!==underground
      const t=records(n)[n%3]
      b.disabled=!available(n)
      b.setAttribute('aria-pressed',String(n===i))
      b.textContent=crews[n].name
      const info=document.createElement('small')
      info.textContent=b.disabled?'Locked':t?t.toFixed(2)+' s':'+'+crews[n].payout+' CR'
      b.append(info)
    })
    const wins=garage.midnightTimes.filter(Boolean).length
    document.getElementById('midPrize')!.textContent=wins===3?'Akari RS unlocked':wins+'/3 · Win Akari RS'
    if(underground)document.getElementById('midPrize')!.textContent=garage.tunnelTimes.filter(Boolean).length+'/3 wins'
    stakeMenu.replaceChildren(new Option('Free · keep your cars','0'))
    if(!garage.heldCar && !garage.owned.includes(crews[i].car))
      for(const id of garage.owned.filter(spare)) stakeMenu.add(new Option('Stake '+cars[id].name,String(id)))
    if(underground){
      stakeMenu.add(new Option('Breakaway · Free','-1'))
      const wager=new Option('Breakaway · 100 CR','-2')
      wager.disabled=garage.credits<100
      stakeMenu.add(wager)
    }
    stakeMenu.disabled=stakeMenu.length===1
    brief()
  }
  stakeMenu.onchange=brief
  startButton.onclick=()=>{
    if(!available(chosen))return
    stake=Number(stakeMenu.value)
    purse=undefined
    if(stake<0){
      purse=breakaway(chosen,stake===-2)
      if(!purse)return
      stake=0
    }
    if(stake && (!spare(stake)||garage.heldCar||garage.owned.includes(crews[chosen].car)))return
    start(false,chosen)
  }
  function hide() {
    if(passage)passage.tunnel.visible=false
    if(grid)grid.root.visible=false
    stripRun.showcase=0
    stripRun.countdown=0
    stripRun.crew=-1
    stripRun.active = false
    zone.visible = false
    if (rival) rival.root.visible = false
    line.hidden = true
  }
  function open(message = '', tunnel=false) {
    underground=tunnel
    document.getElementById('nightTitle')!.textContent=tunnel?'MIDNIGHT UNDERGROUND':'AKARI / 88'
    document.getElementById('seriesName')!.textContent=tunnel?'B46 / TUNNEL SERIES':'MIDNIGHT SERIES'
    for(const id of ['nightGrid','nightCrew','baysFound'])document.getElementById(id)!.hidden=tunnel
    document.getElementById('bay46')!.hidden=!tunnel||!garage.vault46
    garageCars.replaceChildren(...garage.owned.map(id=>new Option(cars[id].name,String(id),false,id===garage.selected)))
    hide()
    returning = !!message || tunnel
    halt()
    status.textContent = message || 'Choose a run · No entry fee'
    document.getElementById('baysFound')!.textContent =
      'Garages found ' +
      (Number(!!(garage.nightBays & 1)) + Number(!!(garage.nightBays & 2))) +
      '/2'
    garage.stripTimes.forEach((n, i) => {
      document.getElementById('nightPB' + i)!.textContent = n
        ? 'Best ' + n.toFixed(2) + ' s'
        : 'First win +' + (i ? 210 : 150) + ' CR'
    })
    const base=tunnel?3:0
    const next=records(base).findIndex(t=>!t)
    choose(garage.heldCar && (garage.heldBy>=3)===tunnel ? garage.heldBy : base+(next<0 ? chosen%3 : next))
    if(!message && tunnel)status.textContent='Select Breakaway for police roadblocks · '+garage.credits+' CR available'
    if(!message && !tunnel && !garage.owned.some(spare))
      status.textContent='Pink slips require a spare purchased car. Your starter and equipped car are safe.'
    board.showModal()
    board.scrollTop=0
  }
  function start(back: boolean, crew=-1) {
    board.close()
    launch(back,crew>=0)
    if (!rival) {
      rival = car('#dc6230', true)
      batch(rival.body)
      scene.add(rival.root)
    }
    stripRun.crew=crew
    previous=0
    lastLight=4
    stripRun.countdown=crew>=0?gridSeconds:0
    if(crew>=3){
      if(!passage){
        passage=serviceTunnel(true)
        scene.add(passage.tunnel)
      }
      descend(player.position,0)
      passage.tunnel.visible=true
      passage.strip.color.set(cars[crews[crew].car].color)
      const ctx=passage.sign
      ctx.fillStyle='#091122'
      ctx.fillRect(0,0,512,100)
      ctx.fillStyle='#ffbf40'
      ctx.font='bold 54px sans-serif'
      ctx.textAlign='center'
      ctx.fillText('GARAGE 46',256,68)
      passage.map.needsUpdate=true
      scans=lastX=nextGate=0
      if(purse) police??=roadblock(passage.tunnel,passage.pads[0])
      if(police)police.root.visible=!!purse
      const lanes=[[0,0,0],[0,4,0],[4,-4,4]][crew-3]
      passage.pads.forEach((pad,j)=>{pad.visible=!purse;pad.position.x=lanes[j]})
    }else if(crew>=0) {
      grid ??= startingGrid(scene)
      grid.root.visible=true
      grid.show(3)
    }
    rival.paint.color.set(crew>=0?cars[crews[crew].car].color:'#dc6230')
    reverse = back
    started = false
    elapsed = held = 0
    stripRun.active = true
    rival.root.position.set(-241.6, 0, 945)
    if(crew>=3)rival.root.position.set(-5.7,depth,260)
    rival.root.visible = !back
    zone.visible = back
    line.hidden = false
  }
  function leave() {
    board.close()
    if (returning) launch(false)
    else unpause()
  }
  board.oncancel = (e) => {
    e.preventDefault()
    leave()
  }
  document.getElementById('nightClose')!.onclick = leave
  document.getElementById('nightDrag')!.onclick = () => start(false)
  document.getElementById('nightStop')!.onclick = () => start(true)
  document.getElementById('nightCrew')!.onclick = () => {
    board.close()
    championship()
  }
  function finish(won: boolean, reason: string) {
    if(stripRun.crew>=0){
      if(underground && purse){
        const result=purse(won)
        purse=undefined
        open(reason+' · '+elapsed.toFixed(2)+' s · '+result,true)
        return
      }
      const result=settle(stripRun.crew,won?elapsed:Infinity,stake,underground?scans:0)
      if(underground && won && scans===3){
        victory=reason+' · '+elapsed.toFixed(2)+' s · '+result
        stripRun.showcase=3
        descend(player.position,0,-268)
        rival!.root.visible=false
        line.textContent='GARAGE 46 · '+result
        return
      }
      open(reason+' · '+elapsed.toFixed(2)+' s · '+result,underground)
      return
    }
    let report = reason + ' · ' + elapsed.toFixed(2) + ' s'
    if (won) {
      const id = Number(reverse),
        best = garage.stripTimes[id]
      const amount = reverse ? (best ? 70 : 210) : best ? 50 : 150
      if (!best || elapsed < best) {
        garage.stripTimes[id] = elapsed
        report += ' · New best'
      }
      earn(amount)
      report += ' · +' + amount + ' CR'
    }
    open(report)
  }
  function update(dt: number, speed: number, invalid: boolean) {
    if (!stripRun.active) {
      if (!line.hidden) hide()
      return false
    }
    if(stripRun.showcase>0){
      stripRun.showcase=Math.max(0,stripRun.showcase-dt)
      if(stripRun.showcase)return false
      open(victory,true)
      return true
    }
    const { x, z } = player.position
    const progress = underground ? 260-z : reverse ? z - 815 : 945 - z
    const limit = reverse ? 10 : 5.8
    if (invalid || (underground ? Math.abs(x)>9.7 : Math.abs(x + 240)>4.6) || progress < -3) {
      finish(false, 'Off course')
      return true
    }
    if(stripRun.crew>=0){
      const i=stripRun.crew, c=crews[i]
      if(stripRun.countdown>0){
        stripRun.countdown=Math.max(0,stripRun.countdown-dt)
        const n=Math.ceil(stripRun.countdown)
        if(!underground)grid!.show(n)
        if(n!==lastLight)tone(n===0)
        lastLight=n
        line.textContent=c.name+' · '+(n?n+' · Hold accelerate':'GO · Nitro')
        return false
      }
      elapsed+=dt
      const travel=distanceAt(i,elapsed)
      rival!.root.position.z=(underground?260:945)-travel
      let shortcut=false
      if(underground && purse){
        police!.flash(elapsed)
        if(blocked(previous,progress,lastX,x)){
          tone(false)
          finish(false,'Busted')
          return true
        }
        shortcut=scan(lastX,260-previous,x,z,260-sideExit,exitLane)===true
        lastX=x
      }else if(underground && passage && nextGate<3){
        const gate=passage.pads[nextGate]
        const hit=scan(lastX,260-previous,x,z,scanners[nextGate],gate.position.x)
        if(hit!==undefined){
          if(hit)scans++
          gate.visible=false
          nextGate++
          tone(hit)
        }
        lastX=x
      }
      for(const wheel of rival!.wheels)wheel.rotation.x=-travel/.37
      const time=finishTime(previous,progress,elapsed,dt,shortcut?sideExit:lengthOf(i))
      previous=progress
      if(time<=c.time || elapsed>=c.time){
        const won=time<=c.time
        elapsed=won?time:c.time
        finish(won,won?(shortcut?'Side exit victory':'Victory'):c.driver+' won')
        return true
      }
      const lead=Math.round(progress-travel)
      if(underground && purse){
        const target=progress<blockade?blockade:progress<sideExit?sideExit:500
        line.textContent=(target===blockade?'Police · Pass either side':target===sideExit?'Exit right →':'Finish')+' · '+Math.ceil(target-progress)+' m / '+c.driver+' '+(lead>=0?'+':'')+lead+' m'
        return false
      }
      line.textContent=(elapsed<.5?'GO · Nitro':c.driver+' · '+(lead>=0?'+':'')+lead+' m')+' / '+Math.ceil(lengthOf(i)-progress)+' m left'+(underground?' · '+scans+'/3':'')
      return false
    }
    if (!started && Math.abs(speed) < 0.15 && progress < 0.1) {
      line.textContent = reverse
        ? 'Accelerate · Stop in the green zone'
        : 'Accelerate · Beat the orange ghost'
      return false
    }
    started = true
    elapsed += dt
    if (!reverse) {
      const travel = 130 * (elapsed / limit) ** 1.8
      rival!.root.position.z = 945 - travel
      for (const wheel of rival!.wheels) wheel.rotation.x = -travel / 0.37
      line.textContent =
        'Lantern Works · ' +
        (limit - elapsed).toFixed(2) +
        ' s · ' +
        Math.ceil(130 - progress) +
        ' m'
      if (progress >= 130 && elapsed <= limit) {
        finish(true, 'Ghost beaten')
        return true
      }
    } else {
      if (z > 948) {
        finish(false, 'Overshot the box')
        return true
      }
      held = z >= 934 && Math.abs(speed) < 0.85 ? held + dt : 0
      const distance = 934 - z
      const prompt =
        distance < 0
          ? 'Hold still'
          : distance < (speed * speed) / 37
            ? 'Brake now'
            : Math.ceil(distance) + ' m to box'
      line.textContent = 'Shift 88 · ' + (limit - elapsed).toFixed(1) + ' s · ' + prompt
      if (held >= 0.5 && elapsed <= limit) {
        finish(true, 'Precision stop')
        return true
      }
    }
    if (elapsed >= limit) {
      finish(false, 'Time up')
      return true
    }
    return false
  }
  return { open, board, update }
}
