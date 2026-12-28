import {motorMix} from './motor-mix'
import {burnout} from './burnout'
import { cityCrews } from './city-crews'
import { relay, beginRelay, relayStep, relayReward, totalGates } from './district-rush'
import {meteorRace} from './meteor'
import {meteor} from './meteor-rules'
import { roof, roofHint, roofStart } from './roof-run'
import { instantReplay } from './instant'
import { stage, yieldStartup } from './startup'
import { drivetrain } from './tachometer'
import {lantern} from './lantern-course'
import {lanternRun} from './lantern-run'
import {skyRun,skyStart} from './skyport-course'
import {skyRace} from './skyport-race'
import {highwayHeist} from './highway'
import {invasion,approach as alienStart} from './invasion-rules'
import {alienInvasion} from './invasion'
import {hunt} from './hunt-rules.ts'
import {stormHunters} from './storm-hunters'
import {death} from './death-rules'
import {deathHighway} from './death-highway'
import {raid} from './highway-rules'
import {raidHooks} from './drive'
import {freight,beginFreight,reportFreight} from './freight-run'
import { nightClubs, bayAt, stripRun } from './night-strip'
import {slalom} from './slalom'
import {worldTime} from './scene'
import { launchDeck } from './launch'
import { startupError, watchGame } from './lifecycle'
import { resetProbe } from './lighting'
import { live as outbreakLive, run as outbreak } from './outbreak-rules'
import { outbreakFrame, outbreakHud, shelter, launchOutbreak, shoot } from './outbreak'
import { arenaFrame, launchMayhem, leaveArena, pit, refreshPit } from './mayhem'
import { mayhemLive, flip, truck, cops as interceptors } from './mayhem-rules'
import { trainFrame, trainPulse, launchTrain } from './train'
import { trainLive, run as trainRun } from './train-rules'
import { blackoutFrame, blackoutPulse, launchBlackout } from './blackout'
import { live as blackoutLive } from './blackout-rules'
import { launchVolcano, volcanoFrame, volcanoPulse } from './volcano'
import { startEvacuation, floodFrame } from './surge'
import { titanFrame, titanPulse, launchTitan } from './titan'
import { hijack, skyFrame } from './skyjack'
import { launchPoint, startSkyjack } from './skyjack-rules'
import { startEscort, escortFrame, escortPulse } from './apocalypse'
import { cityTakeover } from './takeover'
import { bossPursuits } from './boss'
import { evacuation } from './rescue'
import {
  startCascade,
  cascadeWon,
  extraction,
  paradise,
  clearParadise,
  goal,
  score,
  reward,
  targets,
  delay,
  spans,
} from './paradise-rules'
import { tankers } from './paradise-view'
import { blackMarket } from './heist'
import { heistDrive } from './heist-physics'
import { underground } from './empire'
import { dive } from './submersible'
import { chaos } from './chaos-state'
import { takeOffer, bankOffer, beginChaos, chaosStep, counterEMP } from './chaos'
import { counter } from './disaster'
import { queueFlight, launchEscape, escapeStep, escapeLabel } from './escape'
import { adrenaline } from './adrenaline'
import { frameRate } from './frame-rate'
import { elevation } from './grades.ts'
import './metro.css'
import { boroughs, crossGate, stampCount } from './boroughs'
import { cityStops, gps, setGoal, guideCar, startCruise, passStop } from './city-gps'
import { visitCount } from './local-life'
import { visiting } from './visit'
import { renderer } from './scene'
import { basinEntry, guide } from './basin-loop'
import { activeRun, vault } from './vault'
import { basin } from './ember'
import { themeFor } from './realms'
import { mobile, cadence, adapt } from './mobile'
import { director, advanceShot, composeShot } from './action-camera'
import { slide } from './handling'
import { rewards } from './rewards'
import { stunt, trickLabel, startLine, avenue } from './stunts'
import './mirage.css'
import {weather,air,advanceHour,compatible} from './forecast'
import { showroom } from './showroom'
import { wreck as sinking } from './overboard'
import { surface } from './collapse'
import { heat, hotStart } from './pursuit'
import { destruction } from './demolition'
import { beginReplay, stopReplay, playReplay, replaying, replayLens, views as replayViews } from './replay'
import { impactSite, rebindCar } from './crash'
import { installCar } from './rt017'
import { board, result, showBoard, showResult, selected, next } from './tour'
import { recordLabel, progress } from './career'
import {
  climate,
  cycleWeather,
  nextHour,
  timeLabel,
  tickWeather,
  weatherSound,
  climateName,
} from './climate'
import { covered } from './blocks'
import { chart } from './atlas'
import { route, ridgeAlert } from './drive'
import { centralLight } from './signals'
import { districts, cityJobs, onRidge, ridge,trailOffset } from './metro-map'
import { destinations, portStart } from './geography'
import { trails } from './trails'
import { garage, earn, parts, price, buy, cars } from './garage'
import { skills } from './skills'
import './style.css'
import './overdrive.css'
import './tideline.css'
import './world.css'
import { worldTour } from './world-tour'
import { expedition as trip, champion, legend, spawnFor } from './league'
import { rush, routes, course, beginRush, settle, paintUnlocks, medals } from './overdrive'
import { ghost, raceHud, raceStep, showGates } from './rush-race'
import * as T from 'three'
import { studio } from './photo-mode'
import { render, player, cam, scene, quality, resize, prepareDistricts, prepareFirstView, pedestrians } from './scene'
import {
  init,
  drive, driveSession, currentCar,
  keys,
  state,
  reset,
  flight,
  repair,
  clearView,
  steering,
  recover,
  foldWings,
  barrelRoll,
  power,
  activate,
  cancelPower,
  setModel,
  pulse,
  screens,
  track,
} from './drive'
import { hud } from './hud'
import { el, event, update, end, toggle, modes, panel, notify, records, report } from './events'
import { cabin } from './interior'

const menu = el('menu') as HTMLDialogElement
window.addEventListener('weatherChange',()=>{hour=advanceHour(weather.hour,0,weather.clock);labels()})
let hour = advanceHour(weather.hour,0,weather.clock),
  view = 0,
  paint = 3,
  paused = false,
  angle = 0,
  elapsed = 0
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const colors = [
  '#ff580d',
  '#16c6ec',
  '#df2046',
  '#e4ece8',
  '#7e4efe',
  '#202129',
  '#ffb836',
  '#adff12',
  '#ff1988',
  '#65ffbb',
  '#76a1ff',
  '#ff4574',
]
const names = [
  'Solar orange',
  'Ice blue',
  'Crimson',
  'Kiln copper',
  'Ultraviolet',
  'Carbon',
  'Champion gold',
  'Plasma lime',
  'Nova pink',
  'Comet',
  'Supernova',
  'Wildfire',
]
function canPaint(i: number) {
  if (i === 11) return garage.vaultTimes.some((time, index) => index % 2 === 1 && time > 0)
  return (
    i >= 0 &&
    i < colors.length &&
    (i < 6 ||
      (i === 6
        ? records.every(Boolean)
        : i === 9
          ? champion()
          : i === 10
            ? legend()
            : i <= 6 + paintUnlocks()))
  )
}
const cameras = ['Chase', 'Cockpit', 'Cinematic', 'Wide', 'Hood']
const { cockpit, wheel, instruments } = cabin()
scene.add(cam)
cam.add(cockpit)
let audio: AudioContext | undefined, volume: GainNode, motor: ReturnType<typeof motorMix>, tyreBand:BiquadFilterNode
let siren: OscillatorNode, policeGain: GainNode, sirenPan: StereoPannerNode
let rumble: GainNode, thump: GainNode, scrub: GainNode, squeal: GainNode
let collisionSound: AudioBuffer, breakingGlass: AudioBuffer
let muted = true
function sound() {
  el('sound').innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z ' +
    (muted ? 'M16 10l5 5m0-5-5 5' : 'M16 9q3 3 0 6m3-9q6 6 0 12') +
    '"/></svg>'
  if (audio) volume.gain.value = muted || paused || visit.active ? 0 : 0.04
}
function audioToggle() {
  if (!audio) {
    audio = new AudioContext()
    collisionSound = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.46), audio.sampleRate)
    const data = collisionSound.getChannelData(0)
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * Math.exp((-7 * i) / data.length)

    // A brittle initial crack followed by smaller shards striking the pavement.
    breakingGlass = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.85), audio.sampleRate)
    const shards = breakingGlass.getChannelData(0)
    for (let i = 0; i < shards.length; i++) {
      const t = i / audio.sampleRate
      shards[i] = (Math.random() - 0.5) * Math.exp(-t * 52)
    }
    for (let j = 0; j < 68; j++) {
      const start = Math.floor(0.64 * audio.sampleRate * Math.random() ** 2)
      const pitch = 1700 + Math.random() * 5300
      for (let k = 0; k < audio.sampleRate * 0.12; k++) {
        const t = k / audio.sampleRate
        shards[start + k] += 0.061 * Math.exp(-56 * t) * Math.sin(6.283 * pitch * t)
      }
    }
    volume = audio.createGain()
    volume.connect(audio.destination)
    weatherSound(audio, volume)
    // One looping bed feeds a low roar and a shorter band of concrete impacts.
    // Both use the game's master gain so pausing and muting stop them immediately.
    const bed = audio.createBuffer(1, Math.round(audio.sampleRate * 3), audio.sampleRate)
    const samples = bed.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const source = audio.createBufferSource()
    source.buffer = bed
    source.loop = true
    function band(hz: number, width: number, tyre=false) {
      const filter = audio!.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = hz
      filter.Q.value = width
      if(tyre)tyreBand=filter
      const gain = audio!.createGain()
      gain.gain.value = 0
      source.connect(filter)
      filter.connect(gain)
      gain.connect(volume)
      return gain
    }
    rumble = band(74, 0.88)
    scrub = band(870, 2.6)
    squeal = band(1460, 14, true)
    thump = band(277, 0.56)
    source.start()
    siren = audio.createOscillator()
    policeGain = audio.createGain()
    policeGain.gain.value = 0
    siren.type = 'triangle'
    siren.connect(policeGain)
    sirenPan = audio.createStereoPanner()
    policeGain.connect(sirenPan)
    sirenPan.connect(volume)
    siren.start()
    motor=motorMix(audio,source,volume)
  }
  audio.resume()
  muted = !muted
  sound()
}
const bodyKey = 'riftorque.rt017.body'
let conceptBody = false
try {
  conceptBody = localStorage.getItem(bodyKey) === 'concept'
} catch {}
function preferences() {
  try {
    localStorage.setItem(
      'neon.city.preferences',
      JSON.stringify({
        paint,
        graphics: quality.level,
        cinema: quality.cinema,
        film: quality.film,
        mobilePreset: 1,
        assisted: steering.assisted,
        action: director.enabled,
        blood: pedestrians.bloodEnabled,
      }),
    )
  } catch {}
}
try {
  const prefs = JSON.parse(localStorage.getItem('neon.city.preferences') || '{}')
  if (Number.isInteger(prefs.paint) && canPaint(prefs.paint)) {
    paint = prefs.paint
  }
  if (typeof prefs.blood === 'boolean') pedestrians.setBlood(prefs.blood)
  if (typeof prefs.action === 'boolean') director.enabled = prefs.action
  if (Number.isInteger(prefs.graphics) && prefs.graphics >= 0 && prefs.graphics < 4) {
    quality.level = prefs.graphics
    quality.cinema = prefs.graphics === 3 && prefs.cinema === true
    resize()
  } else if (typeof prefs.film === 'boolean' && (!mobile || prefs.mobilePreset === 1)) {
    quality.film = prefs.film
    resize()
  }
  if (typeof prefs.assisted === 'boolean') steering.assisted = prefs.assisted
} catch {}
function finishPaint() {
  player.paint.color.set(
    heistDrive.loan >= 0
      ? cars[heistDrive.loan].color
      : paint === 3
        ? cars[garage.selected].color
        : colors[paint],
  )
  setModel()
}
finishPaint()
const dealer = showroom(() => {
  cancelPower()
  finishPaint()
  labels()
})
const deck = launchDeck(menu, dealer.previewCar, () => player.paint.color.getStyle())
const instant = instantReplay(renderer.domElement, () => { if (paused) pause() })
el('showCars').onclick = () => dealer.open()
dealer.dialog.addEventListener('close', () => deck.refresh())
function labels() {
  el('wantedMode').textContent = garage.wantedBest
    ? 'Most Wanted / ' + garage.wantedBest.toFixed(1) + 's'
    : 'Most Wanted / 10★'
  el('apocalypseMode').textContent =
    paradise.active && paradise.escort
      ? 'Restart Apocalypse'
      : 'Project Apocalypse' + (garage.escortBest ? ' / ' + garage.escortBest : '')
  el('time').hidden = blackoutLive() || outbreakLive()
  el('outbreakMode').textContent = outbreakLive()
    ? 'Restart Outbreak'
    : 'Zombie Apocalypse' + (garage.outbreakBest ? ' / ' + garage.outbreakBest : '')
  el('trainMode').textContent = trainLive()
    ? 'Restart Train'
    : 'The Unstoppable Train' + (garage.trainBest ? ' / ' + garage.trainBest : '')
  el('blackoutMode').textContent = blackoutLive()
    ? 'Restart Blackout'
    : 'Blackout Protocol' + (garage.blackoutBest ? ' / ' + garage.blackoutBest : '')
  el('volcanoMode').textContent =
    paradise.active && paradise.volcano
      ? 'Restart Volcano'
      : 'Volcano Apocalypse' + (garage.volcanoBest ? ' / ' + garage.volcanoBest : '')
  el('tsunamiMode').textContent =
    paradise.active && paradise.tsunami
      ? 'Restart Tsunami'
      : 'Tsunami Escape' + (garage.tsunamiBest ? ' / ' + garage.tsunamiBest : '')
  el('titanMode').textContent =
    paradise.active && paradise.titan
      ? 'Restart Titan'
      : 'Titan Pursuit' + (garage.titanBest ? ' / ' + garage.titanBest : '')
  el('skyjackMode').textContent =
    paradise.active && paradise.skyjack
      ? 'Restart Skyjack'
      : 'Skyjack' + (garage.skyBest ? ' / ' + garage.skyBest : '')
  el('cascadeMode').textContent = paradise.active && paradise.cascade ? 'Restart Cascade' : 'Cascade Run'
  el('paradiseMode').textContent =
    paradise.active &&
    !paradise.escort &&
    !paradise.cascade &&
    !paradise.skyjack &&
    !paradise.titan &&
    !paradise.tsunami &&
    !paradise.volcano &&
    !paradise.blackout &&
    !paradise.train &&
    !paradise.mayhem &&
    !paradise.outbreak
      ? 'Restart Paradise'
      : 'Destruction Paradise' + (garage.paradiseBest ? ' / ' + garage.paradiseBest : '')
  el('chaosMode').textContent = chaos.active
    ? 'Restart Chaos / 7★'
    : garage.chaosWins
      ? 'Chaos / ' + garage.chaosWins + ' wins'
      : 'Chaos Mode / 7★'
  el('last90').textContent = escapeLabel()
  el('driveMenu').textContent = rush.active ? '⚡ Overdrive / Change route' : '⚡ Overdrive / 60 s'
  if (garage.mileBest) el('mirage').textContent = 'Stunts / Best ' + garage.mileBest.toFixed(2) + ' s'
  el('showCars').textContent = 'Garage  /  ' + cars[garage.selected].name

  el('actionCam').textContent = 'Action cam / ' + (director.enabled && !reduced.matches ? 'On' : 'Off')
  el('bloodEffects').textContent = 'Blood effects / ' + (pedestrians.bloodEnabled ? 'On' : 'Off')
  el('bloodEffects').setAttribute('aria-pressed',String(pedestrians.bloodEnabled))
  el('quality').textContent = 'Graphics  /  ' + (quality.cinema ? 'Cinematic' : ['Low', 'Medium', 'High', 'Ultra'][quality.level])
  el('assist').textContent = 'Lane assist  /  ' + (steering.assisted ? 'On' : 'Off')
  el('chaosStats').textContent =
    destruction.towers +
    ' buildings  /  ' +
    destruction.objects +
    ' street objects  /  ' +
    heat.wrecks +
    ' vehicles  •  Best escape  ' +
    heat.best +
    '★'
  el('wallet').textContent = garage.credits + ' CR'
  parts.forEach((name, i) => {
    const button = el('part' + i) as HTMLButtonElement
    const level = garage.levels[i]
    button.innerHTML =
      name + ' ' + level + '/3 <span>' + (level === 3 ? 'MAX' : price(i) + ' CR') + '</span>'
    button.disabled = level === 3 || garage.credits < price(i)
  })
  el('paint').textContent = 'Paint  /  ' + (paint === 3 && garage.selected ? 'Factory' : names[paint])
  el('mode').textContent = 'Career  /  ' + progress(records).wins + ' of ' + modes.length
  el('camera').textContent = 'Camera  /  ' + cameras[view]
  el('travel').textContent = guide.active
    ? 'Ember Basin map'
    : trip.map
      ? 'World Tour / Change map'
      : 'City map & fast travel'
  el('climate').hidden = true
  el('climate').textContent = 'Weather  /  ' + climateName()
  el('time').textContent = weather.clock===1?'Time  /  Device':'Time  /  ' + timeLabel(hour)
  el('records').textContent =
    progress(records).rank +
    '   /   ' +
    modes[event.mode] +
    '   /   ' +
    recordLabel(event.mode, records[event.mode])
  el('takeMenu').textContent = takeover.label()
  el('bossMenu').textContent = boss.active()
    ? 'Retire from pursuit'
    : 'Boss Pursuits / ' + garage.bossTimes.filter(Boolean).length + ' of 3'
  el('rescueMenu').textContent = rescue.active()
    ? 'Retire from rescue'
    : 'Natural Disasters / ' + garage.rescueTimes.filter(Boolean).length + ' of 4'
  el('heistMenu').textContent = market.active()
    ? 'Retire from heist'
    : 'Black Market / ' + garage.heistTimes.filter(Boolean).length + ' of 3'
  el('empireMenu').textContent = empire.active()
    ? 'Retire from Underground'
    : 'Underground / ' + garage.crewTimes.filter(Boolean).length + ' of ' + garage.crewTimes.length
  el('reset').textContent = takeover.active()
    ? 'Retire from takeover'
    : boss.active()
      ? 'Retire from pursuit'
      : rescue.active()
        ? 'Retire from rescue'
        : paradise.active
          ? paradise.escort
            ? 'Leave Apocalypse'
            : paradise.cascade
              ? 'Leave Cascade'
              : paradise.skyjack
                ? 'Leave Skyjack'
                : paradise.titan
                  ? 'Leave Titan'
                  : paradise.tsunami
                    ? 'Leave Tsunami'
                    : paradise.volcano
                      ? 'Leave Volcano'
                      : paradise.blackout
                        ? 'Leave Blackout'
                        : paradise.train
                          ? 'Leave Train'
                          : paradise.mayhem
                            ? 'Leave Mayhem'
                            : paradise.outbreak
                              ? 'Leave Outbreak'
                              : 'Leave Paradise'
          : market.active()
            ? 'Retire from heist'
            : empire.active()
              ? 'Retire from Underground'
              : activeRun()
                ? 'Restart Vault Run'
                : 'Repair & reset  /  ' + Math.round(state.damage) + '% damage'
  deck.refresh()
}
const dataNotice = el('dataNotice') as HTMLDialogElement
el('dataAds').hidden = !window.NeonRewards
el('dataOffline').hidden = !!window.NeonRewards
el('noticeButton').onclick = () => dataNotice.showModal()
el('dataClose').onclick = () => dataNotice.close()
const adMenu = rewards(labels)
function pause() {
  if (visit.active) visit.close()
  paused = !paused
  keys.clear()
  if (paused) {
    labels()
    adMenu()
    deck.home()
    menu.showModal()
    menu.scrollTop = 0
  } else menu.close()
  sound()
}
const atlas = el('atlas') as HTMLDialogElement
function showChart() {
  if (guide.active) {
    halt()
    menu.close()
    league.basinMap()
    return
  }
  if (trip.map) return openWorlds()
  if (atlas.open) {
    closeChart()
    return
  }
  if (!paused) pause()
  menu.close()
  jobLabels()
  routing(false)
  chart(page===3 ? 0 : page)
  atlas.showModal()
}
function closeChart() {
  atlas.close()
  if (paused) pause()
}
atlas.oncancel = (e) => {
  e.preventDefault()
  closeChart()
}
el('map').onclick = el('travel').onclick = showChart
el('map').onkeydown = (e) => {
  if (e.key === 'Enter') {
    e.stopPropagation()
    showChart()
  }
}
el('back').onclick = closeChart
let regatta: ReturnType<typeof slalom> | undefined
const convoyRun=highwayHeist(scene,player.root,()=>{
  launchWorld(0,-1,false,false,undefined,true)
  hour=18.4
},halt,()=>launchWorld(0,-1,false,false))
const escapeRun=deathHighway(scene,player.root,()=>{
  launchWorld(0,-1,false,false,undefined,true)
  showTankers??=tankers(scene)
  hour=18.7
},halt,()=>launchWorld(0,-1,false,false))
const hunters=stormHunters(scene,player.root,()=>{
  launchWorld(0,-1,false,false,{x:2.55,z:1110})
  hour=17.8
},halt,()=>launchWorld(0,-1,false,false))
const aliens=alienInvasion(scene,player.root,()=>{
  launchWorld(0,-1,false,false,alienStart)
  hour=18.65
},halt,()=>launchWorld(0,-1,false,false))
const meteorRun=meteorRace(scene,player.root,()=>{
  launchWorld(0,-1,false,false,undefined,true)
  hour=18.95
},halt,()=>launchWorld(0,-1,false,false))
el('meteorMenu').onclick=()=>{
  if(retireCrew())return
  menu.close()
  meteorRun.open()
}
raidHooks.clear=()=>{meteorRun.clear();convoyRun.clear();escapeRun.clear();hunters.clear();aliens.clear()}
el('alienMenu').onclick=()=>{
  if(retireCrew())return
  menu.close()
  aliens.open()
}
el('huntMenu').onclick=()=>{
  if(retireCrew())return
  menu.close()
  hunters.open()
}
el('deathMenu').onclick=()=>{
  if(retireCrew())return
  menu.close()
  escapeRun.open()
}
el('raidMenu').onclick=()=>{
  if(retireCrew())return
  menu.close()
  convoyRun.open()
}
const clubs=nightClubs(scene,player.root,halt,unpause,(back,midnight)=>{
  launchWorld(0,-1,false,false,back?{x:-240,z:815,yaw:Math.PI}:{x:-238.47,z:945})
  hour=midnight?0:21
},gateSound,()=>empire.open(),()=>{cancelPower();finishPaint();labels()})
const sprint=skyRace(scene,player.root,()=>{
  launchWorld(0,-1,false,false,skyStart)
  hour=19.25
},halt,()=>launchWorld(0,-1,false,false,districts[6]))
const driftRun=lanternRun(spawn=>{
  launchWorld(0,-1,false,false,spawn)
  hour=19.5
},halt,()=>launchWorld(0,-1,false,false,districts[7]))
const visit = visiting(renderer, keys, {
  lantern:driftRun.begin,
  sky:sprint.launch,
  clubs:()=>clubs.open(),
  trail(){
    const z=-1580,x=ridge(z).x+trailOffset(z)
    const yaw=Math.atan2(x-ridge(z-5).x-trailOffset(z-5),5)
    launchWorld(0,-1,false,false,{x,z,yaw})
    notify('Cedar Trail · Follow the green branch to the exit',3)
  },
  freight(){
    launchWorld(0,-1,false,false,{x:642.55,z:-61})
    hour=20.25
    beginFreight()
  },
  launch(){
    regatta ??= slalom(scene,cam)
    regatta.start()
  },
  sail(dt,input){
    const result=regatta!.step(dt,input,worldTime.value)
    if(audio&&!muted){
      motor.other(39+result.speed*3.4,66+result.speed*4.2)
      policeGain.gain.value=scrub.gain.value=squeal.gain.value=0
      rumble.gain.value=result.speed*.012
      volume.gain.value=.028
    }
    render(dt,hour,false,false,false,false)
    return result
  },
  dock(){regatta?.stop()},
  switchMode(active) {
    el('hud').hidden = active
    player.root.visible = true
    cockpit.visible = false
    dragId = -1
    orbit = tilt = 0
    view = 0
    sound()
  },
  hour: () => hour,
  time(h) {
    hour = h
  },
  service(i) {
    if (i === 4 || i === 6) repair()
    if ([1, 6, 7].includes(i)) state.fuel = 100
    if (i === 2) hour = 18.5
    if (i === 5) hour = 6
  },
  ride(i, u) {
    const t = u * u * (3 - 2 * u)
    cam.fov = 62
    cam.updateProjectionMatrix()
    if (i === 0) {
      cam.position.set(4, 2 + 162 * t, 35)
      cam.lookAt(2, 2 + 88 * t, -53)
    } else {
      cam.position.set(-320 + 320 * t, 15.7, -354.8)
      cam.lookAt(cam.position.x + 42, 10, -339)
    }
    render(0, hour, false, false, false, false)
  },
  arrive() {
    reset(false, 247, districts[0])
    angle = state.yaw
    notify('Kasumi Grand Crossing · Car delivered', 3)
  },
})
const streetLeague = cityCrews(scene, start => {
  end()
  clearSeries()
  reset(false,247,start)
  angle=state.yaw
  view=orbit=tilt=0
  closeChart()
},notify)
let page = 0,
  routeMode = false
function routing(enabled: boolean) {
  el('crewPolice').hidden = page !== 3
  el('routing').hidden = page === 3
  if (page === 3) {
    routeMode=false
    streetLeague.labels()
    return
  }
  routeMode = enabled
  el('fast').setAttribute('aria-pressed', String(!enabled))
  el('routeMode').setAttribute('aria-pressed', String(enabled))
  el('cancelNav').hidden = !gps.goal
  el('routeMode').toggleAttribute(
    'disabled',
    !!(event.active || rush.active || trip.stage >= 0 || track.active || !heat.free),
  )
  el('districtRush').hidden = page !== 0 || el('routeMode').hasAttribute('disabled') || outbreakLive() || !!trip.map
  el('cruise').hidden = page !== 2 || el('routeMode').hasAttribute('disabled')
  const left = 14 - stampCount(garage.cityStamps)
  el('cruise').textContent = left && left < 14 ? 'Drive last ' + left : 'Drive all 14'
  el('mapNote').textContent =
    !enabled && !el('districtRush').hidden
      ? 'District Rush · Start at Royal Marina. Drive 4 gates, then fly to Skyport. ' +
        (garage.districtBest ? 'Best ' + garage.districtBest.toFixed(1) + ' s' : 'First win +500 CR') +
        ' · Travel ends your run.'
      : enabled && page === 2
      ? 'Drive through the light strips to earn credits. Set GPS keeps your current run.'
      : enabled
        ? 'Choose a stop to guide your drive. Damage and police pursuit stay active.'
        : 'Travel restores the city, ends events and clears your pursuit bonus.'
}
el('districtRush').onclick = () => {
  if (el('districtRush').hidden) return
  end()
  clearSeries()
  reset(false, 247, districts[2])
  angle = state.yaw
  view = orbit = tilt = 0
  beginRelay()
  ghost.district.begin(garage.districtBest)
  closeChart()
  notify('District Rush · Drive to Industrial Harbour · 45 s', 3)
}
el('cruise').onclick = () => {
  startCruise(garage.cityStamps)
  closeChart()
  notify('Cross each set of light strips · +75 CR per new stop', 3)
}
el('fast').onclick = () => routing(false)
el('routeMode').onclick = () => routing(true)
el('cancelNav').onclick = () => {
  setGoal(null)
  routing(false)
  chart(page===3 ? 0 : page)
}
function navigate(group: number, index: number) {
  if (!routeMode) return false
  setGoal(cityStops[group][index])
  closeChart()
  return true
}
function jobLabels() {
  el('mixedTab').textContent = 'Worlds · ' + stampCount(garage.cityStamps) + '/14'
  for (const [i, button] of Array.from(el('mixedPorts').children).entries()) {
    const done = !!(garage.cityStamps & (1 << i))
    button.classList.toggle('done', done)
    button.textContent = (done ? '✓ ' : '') + boroughs[i].name
  }
  el('districtTab').textContent = 'Districts  ·  ' + visitCount(garage.visits) + '/8'
  for (const [i, button] of Array.from(el('metroPorts').children).entries()) {
    button.classList.toggle('visited', !!(garage.visits & (1 << i)))
  }
  for (const job of cityJobs) {
    const b = el('metroPorts').children[job.district].querySelector('b')!
    b.textContent = garage.cityJobs & (1 << job.district) ? '✓' : '0' + (job.district + 1)
  }
}
function changeStops(next: number) {
  page = next
  routing(routeMode)
  ;['metroPorts', 'ports', 'mixedPorts', 'crewGrid'].forEach((id, i) => (el(id).hidden = i !== page))
  ;['districtTab', 'portTab', 'mixedTab', 'crewTab'].forEach((id, i) =>
    el(id).setAttribute('aria-pressed', String(i === page)),
  )
  chart(page===3 ? 0 : page)
}
el('districtTab').onclick = () => changeStops(0)
el('crewTab').onclick = () => changeStops(3)
el('portTab').onclick = () => changeStops(1)
el('mixedTab').onclick = () => changeStops(2)
boroughs.forEach((b, i) => {
  const button = document.createElement('button')
  button.textContent = b.name
  button.style.setProperty('--zone', b.ink)
  button.onclick = () => {
    if (navigate(2, i)) return
    end()
    clearSeries()
    reset(false, 247, b.spawn)
    angle = state.yaw
    view = orbit = tilt = 0
    closeChart()
    notify(b.name + '  /  Cross the light strips', 3)
  }
  el('mixedPorts').append(button)
})
districts.forEach(({ name, x, z, tip }, i) => {
  const btn = document.createElement('button')
  btn.innerHTML = '<b>0' + (i + 1) + '</b> ' + name
  btn.onclick = () => {
    if (navigate(0, i)) return
    end()
    clearSeries()
    reset(false, 247, { x, z })
    angle = state.yaw
    view = orbit = tilt = 0
    closeChart()
    const job = cityJobs.find((j) => j.district === i)
    notify(tip + (job && !(garage.cityJobs & (1 << i)) ? '  /  ' + job.reward + ' CR' : ''), 4)
  }
  el('metroPorts').append(btn)
})
destinations.forEach(({ name, s, spawn }, i) => {
  const button = document.createElement('button')
  button.textContent = i + 1 + '   /   ' + name
  button.onclick = () => {
    if (navigate(1, i)) return
    end()
    clearSeries()
    reset(s >= 0, s, spawn)
    angle = state.yaw
    view = 0
    closeChart()
    notify(name)
  }
  el('ports').append(button)
})
const series = el('driveBoard') as HTMLDialogElement
let returnToPit = false,
  completedSeries = false
function gateSound(perfect: boolean) {
  if (!audio || muted) return
  const now = audio.currentTime
  const note = audio.createOscillator(),
    gain = audio.createGain()
  const pitch = 300 + rush.chain * 70
  note.frequency.value = pitch
  note.frequency.setValueAtTime(pitch * (perfect ? 2 : 1.5), now + 0.075)
  gain.gain.value = 0.75
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
  note.connect(gain).connect(volume)
  note.start()
  note.stop(now + 0.33)
}
function clearSeries() {
  if (!rush.active) return
  rush.active = false
  showGates()
}
function pickRoute() {
  returnToPit = menu.open
  halt()
  menu.close()
  el('driveResults').hidden = true
  el('drivePicker').hidden = false
  el('driveTitle').textContent = 'Overdrive'
  el('driveRoutes').replaceChildren()
  routes.forEach((route, i) => {
    const b = document.createElement('button')
    b.id = 'driveRoute' + i
    b.style.setProperty('--accent', route.color)
    b.innerHTML =
      '<small>' +
      route.tag +
      ' / ' +
      route.targets.length +
      ' GATES</small><b>' +
      route.name +
      ' ›</b><span>' +
      route.tip +
      '</span><em>' +
      (garage.highs[i]
        ? medals[garage.medals[i]] + ' · ' + garage.highs[i].toLocaleString('en-US') + ' PTS'
        : 'Start run →') +
      '</em>'
    b.onclick = () => launchSeries(i)
    el('driveRoutes').append(b)
  })
  el('drivePaint').textContent =
    paintUnlocks() === 2
      ? 'Both paints unlocked • Choose Paint in the pit stop.'
      : paintUnlocks() === 1
        ? 'Plasma lime unlocked • Win three gold medals for Nova pink.'
        : 'Clear 6 gates and finish each route for Plasma lime. Gold needs every gate and 5 perfect hits.'
  if (!series.open) series.showModal()
}
function launchSeries(i: number) {
  completedSeries = false
  series.close()
  notify('', 0)
  end()
  reset(false, 247, { x: routes[i].street + 2.55, z: 1690 })
  if (i === 2) flight()
  beginRush(i)
  ghost.reset()
  view = angle = orbit = tilt = 0
  dragId = -1
  mileCard = false
  el('hud').hidden = false
  showGates()
  raceHud()
  unpause()
}
function endSeries(reason: string) {
  const result = settle(reason)
  if (!result) return
  halt()
  completedSeries = true
  showGates()
  returnToPit = false
  const { record, medal, payout, previous, unlock } = result
  if (record) ghost.save()
  const finished = result.finished
  el('drivePicker').hidden = true
  el('driveResults').hidden = false
  el('driveTitle').textContent = course().name
  el('driveRank').textContent = finished
    ? medals[medal] + (record ? '  /  New best' : '  /  Finish')
    : reason === 'Finish'
      ? 'Too few gates'
      : reason
  el('driveFinal').textContent = rush.score.toLocaleString('en-US') + ' PTS'
  el('driveStats').textContent =
    rush.hits +
    ' of ' +
    course().targets.length +
    ' gates   •   ' +
    rush.perfect +
    ' perfect   •   ' +
    rush.peak +
    '× peak   •   ' +
    rush.elapsed.toFixed(1) +
    ' s'
  el('driveBest').textContent = finished
    ? (previous ? 'Previous best  ' + previous.toLocaleString('en-US') + '   /   ' : '') +
      'Run bonus  +' +
      payout +
      ' CR   •   Wallet  ' +
      garage.credits +
      ' CR'
    : 'Hit at least 6 gates and finish within 60 seconds to bank the bonus. You keep your skill credits.'
  el('drivePrize').textContent = unlock
    ? 'New paint unlocked  /  ' + names[6 + unlock] + '  •  Select Paint in the pit stop.'
    : medal === 3
      ? 'Gold! Finish faster to earn 20 points per spare second.'
      : medal === 2
        ? 'Gold needs every gate and 5 perfect hits.'
        : medal === 1
          ? 'Silver needs all but one gate and 3 perfect hits.'
          : 'Bronze needs at least 6 gates and a finish.'
  series.showModal()
}
function leaveSeries() {
  series.close()
  if (returnToPit) {
    labels()
    menu.showModal()
    return
  }
  if (completedSeries) {
    restart()
    completedSeries = false
  }
  unpause()
}
el('driveCard').onclick = el('driveMenu').onclick = el('driveMore').onclick = pickRoute
el('driveAgain').onclick = () => launchSeries(rush.route)
el('driveClose').onclick = el('driveExit').onclick = leaveSeries
series.oncancel = (e) => {
  e.preventDefault()
  leaveSeries()
}

function mirage() {
  clearSeries()
  end()
  reset(false, 247, startLine)
  view = 0
  angle = orbit = tilt = 0
  el('hud').hidden = false
  if (paused) pause()
}
el('mirage').onclick = mirage
function rooftops() {
  clearSeries()
  end()
  reset(false,247,roofStart)
  view=angle=orbit=tilt=0
  el('hud').hidden=false
  if(paused)pause()
}
el('roofRun').onclick=rooftops
function manhunt() {
  clearSeries()
  end()
  reset(false, 247, { x: 2.55, z: 1450 })
  hotStart()
  view = 0
  angle = orbit = tilt = 0
  el('hud').hidden = false
  if (paused) pause()
}
el('manhunt').onclick = manhunt
const chaosEnd = el('chaosEnd') as HTMLDialogElement
let showTankers: ReturnType<typeof tankers> | undefined
el('outbreakMode').onclick = () => shelter.showModal()
el('outbreakBack').onclick = () => shelter.close()
function startOutbreak(id: number) {
  shelter.close()
  clearSeries()
  end()
  launchOutbreak(id)
  view = orbit = tilt = angle = 0
  el('hud').hidden = false
  if (paused) pause()
}
el('warden').onclick = () => startOutbreak(0)
el('valkyrie').onclick = () => startOutbreak(1)
el('mayhemMode').onclick = () => {
  refreshPit()
  pit.showModal()
}
el('truckBack').onclick = () => pit.close()
function startTruck(map: number) {
  pit.close()
  clearSeries()
  end()
  launchMayhem(map)
  view = orbit = tilt = 0
  el('hud').hidden = false
  if (paused) pause()
}
for (const i of [0, 1]) el('truckStart' + i).onclick = () => startTruck(i)
el('trainMode').onclick = () => {
  clearSeries()
  end()
  launchTrain()
  view = orbit = tilt = 0
  angle = state.yaw
  el('hud').hidden = false
  if (paused) pause()
}
el('blackoutMode').onclick = () => {
  clearSeries()
  end()
  launchBlackout()
  view = orbit = tilt = angle = 0
  el('hud').hidden = false
  if (paused) pause()
}
el('volcanoMode').onclick = () => {
  clearSeries()
  end()
  launchVolcano()
  view = orbit = tilt = 0
  angle = state.yaw
  el('hud').hidden = false
  if (paused) pause()
}
el('tsunamiMode').onclick = () => {
  clearSeries()
  end()
  startEvacuation()
  view = orbit = tilt = angle = 0
  el('hud').hidden = false
  if (paused) pause()
}
el('titanMode').onclick = () => {
  clearSeries()
  end()
  launchTitan()
  view = orbit = tilt = 0
  angle = state.yaw
  el('hud').hidden = false
  if (paused) pause()
}
el('apocalypseMode').onclick = () => launchParadise(true)
el('paradiseMode').onclick = () => launchParadise(false)
el('cascadeMode').onclick = () => launchParadise(false, true)
el('skyjackMode').onclick = () => launchParadise(false, false, true)
function launchParadise(escort: boolean, cascade = false, sky = false) {
  clearSeries()
  end()
  if (sky) reset(false, 247, launchPoint)
  else if (escort) reset(false, 247, { x: -480, z: 646.1, yaw: -Math.PI / 2 })
  else if (cascade) reset(false, 247, { x: 63, z: 642.1, yaw: -Math.PI / 2 })
  else reset(true, 206)
  if (sky) startSkyjack()
  else if (cascade) startCascade()
  else clearParadise(true)
  if (escort) startEscort()
  if (!sky) showTankers ??= tankers(scene)
  view = orbit = tilt = 0
  angle = state.yaw
  el('hud').hidden = false
  if (paused) pause()
}
function paradiseFrame(dt: number) {
  const bar = el('paradiseBar')
  showTankers?.()
  if (
    outbreakFrame(dt, chaosEnd) ||
    trainFrame(chaosEnd) ||
    blackoutFrame(dt, chaosEnd) ||
    volcanoFrame(chaosEnd) ||
    floodFrame(chaosEnd) ||
    titanFrame(dt, chaosEnd) ||
    skyFrame(chaosEnd) ||
    escortFrame(dt, chaosEnd)
  ) {
    halt()
    chaosEnd.showModal()
    return true
  }
  if (!paradise.active) {
    if (!bar.hidden) {
      bar.hidden = true
      el('hud').classList.remove('paradise')
    }
    return false
  }
  if (bar.hidden) {
    bar.hidden = false
    el('hud').classList.add('paradise')
  }
  if (!paradise.escort) bar.classList.remove('warning')
  if (
    paradise.escort ||
    paradise.skyjack ||
    paradise.titan ||
    paradise.tsunami ||
    paradise.volcano ||
    paradise.blackout ||
    paradise.train ||
    paradise.outbreak
  )
    return false
  const n = score(destruction.towers, destruction.objects)
  const lost = paradise.busted ? 'Busted' : !sinking.active && state.damage >= 100 ? 'Wrecked' : ''
  const run = paradise.cascade
  const won = run && !sinking.active && cascadeWon(player.root.position.x, player.root.position.z)
  if (lost || paradise.left <= 0 || won) {
    const pay = lost ? 0 : run ? (won ? 4500 + Math.floor(paradise.left) * 45 : 0) : reward(n)
    if (!run) garage.paradiseBest = Math.max(garage.paradiseBest, n)
    earn(pay)
    chaosEnd.dataset.mode = run ? 'cascade' : 'paradise'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = run
      ? 'CASCADE RUN / EXTRACTION'
      : 'DESTRUCTION PARADISE / BEST ' + garage.paradiseBest
    el('chaosTitle').textContent = lost || (won ? 'Bridge escaped' : pay ? 'Target cleared' : 'Time up')
    el('chaosResult').textContent =
      n +
      ' pts · ' +
      paradise.tanks +
      ' tankers · ' +
      paradise.drops +
      (paradise.drops === 1 ? ' span · ' : ' spans · ') +
      destruction.towers +
      ' towers · Best chain ×' +
      paradise.best
    el('chaosPrize').textContent = pay
      ? '+' + pay.toLocaleString('en-US') + ' CR'
      : run
        ? 'Blow the waterfront, drop 3 spans and reach the beacon'
        : 'Reach 6,000 and survive for 120s'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    paradise.active = false
    halt()
    chaosEnd.showModal()
    return true
  }
  const p = player.root.position
  const falling = spans.find((b) => b.age >= 0 && b.age < delay)
  let nearest = Infinity,
    dir = 0
  for (const t of targets)
    if (t.age < 0 && t.fuse < 0) {
      const d = p.distanceTo(t.position)
      if (d < nearest) {
        nearest = d
        dir = Math.atan2(p.x - t.position.x, p.z - t.position.z) - state.yaw
      }
    }
  if (run) {
    const port = !targets.some((t) => t.zone < 0 && (t.age >= 0 || t.fuse >= 0))
    const bay = !spans.slice(0, 3).some((s) => s.age >= 0)
    const next = port ? targets[24].position : bay ? targets[0].position : extraction
    const distance = Math.hypot(p.x - next.x, p.z - next.z)
    const arrow = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][
      Math.round(((Math.atan2(p.x - next.x, p.z - next.z) - state.yaw) * 4) / Math.PI) & 7
    ]
    const count = spans.slice(0, 3).filter((s) => s.age >= delay).length
    el('paradiseScore').textContent =
      Math.ceil(paradise.left) + 's · Port ' + paradise.waterfront + '/9 · Bridge ' + count + '/3'
    el('paradiseTip').textContent = sinking.active
      ? 'Tow costs 8s'
      : falling
        ? 'Fly! Deck falls in ' + (delay - falling.age).toFixed(1) + 's'
        : (port || bay) && nearest <= 39 && heat.cooldown <= 0
          ? 'PULSE NOW'
          : arrow +
            ' ' +
            (port
              ? 'Ram or Pulse'
              : bay
                ? 'Bridge tankers'
                : distance < 85
                  ? 'Hold near beacon'
                  : 'Escape beacon') +
            ' · ' +
            Math.round(distance) +
            ' m'
    return false
  }
  const icon = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][Math.round((dir * 4) / Math.PI) & 7]
  el('paradiseScore').textContent = Math.ceil(paradise.left) + 's · ' + n + ' / ' + goal
  el('paradiseTip').textContent = sinking.active
    ? 'Tow costs 8s'
    : falling
      ? 'Deck falls in ' + (delay - falling.age).toFixed(1) + 's • Fly or clear it'
      : !paradise.started
        ? 'Ram tankers or Pulse within 39 m'
        : paradise.window
          ? 'Chain ×' +
            paradise.chain +
            ' • ' +
            paradise.drops +
            (paradise.drops === 1 ? ' span down' : ' spans down')
          : nearest <= 39
            ? 'PULSE NOW'
            : nearest < Infinity
              ? icon + ' Tanker ' + Math.ceil(nearest) + ' m'
              : 'Use Pulse on city towers'
  bar.classList.toggle('warning', !!falling)
  return false
}
el('wantedMode').onclick = () => startWanted(0)
el('overtimeStart').onclick = () => {
  if (!chaosEnd.open) return
  const stake = takeOffer()
  if (!stake) return
  chaosEnd.close()
  startWanted(stake)
}
function startWanted(stake: number) {
  clearSeries()
  end()
  reset(false, 247, { x: 2.55, z: 1660 })
  view = angle = orbit = tilt = 0
  el('hud').hidden = false
  if (paused) pause()
  beginChaos(true, stake)
}
el('chaosMode').onclick = () => {
  mirage()
  beginChaos()
}
el('chaosRetry').onclick = () => {
  chaosEnd.close()
  if (chaosEnd.dataset.mode === 'outbreak') return startOutbreak(outbreak.kit)
  if (chaosEnd.dataset.mode === 'mayhem') return startTruck(truck.map)
  el(
    chaosEnd.dataset.mode === 'train'
      ? 'trainMode'
      : chaosEnd.dataset.mode === 'blackout'
        ? 'blackoutMode'
        : chaosEnd.dataset.mode === 'volcano'
          ? 'volcanoMode'
          : chaosEnd.dataset.mode === 'tsunami'
            ? 'tsunamiMode'
            : chaosEnd.dataset.mode === 'titan'
              ? 'titanMode'
              : chaosEnd.dataset.mode === 'skyjack'
                ? 'skyjackMode'
                : chaosEnd.dataset.mode === 'cascade'
                  ? 'cascadeMode'
                  : chaosEnd.dataset.mode === 'apocalypse'
                    ? 'apocalypseMode'
                    : chaosEnd.dataset.mode === 'paradise'
                      ? 'paradiseMode'
                      : chaosEnd.dataset.mode === 'wanted'
                        ? 'wantedMode'
                        : 'chaosMode',
  ).click()
}
el('chaosExit').onclick = () => {
  bankOffer()
  chaosEnd.close()
  restart()
  unpause()
}
chaosEnd.oncancel = (e) => {
  e.preventDefault()
  el('chaosExit').click()
}
el('disaster90').onclick = () => {
  mirage()
  launchEscape(false, true)
}
const finish90 = el('finish90') as HTMLDialogElement
el('retry90').onclick = () => {
  finish90.close()
  el(el('retry90').dataset.mode === 'disaster' ? 'disaster90' : 'last90').click()
}
el('hard90').onclick = () => {
  finish90.close()
  mirage()
  launchEscape(true)
}
el('exit90').onclick = () => {
  finish90.close()
  restart()
  unpause()
}
finish90.oncancel = (e) => {
  e.preventDefault()
  el('exit90').click()
}
el('last90').onclick = () => {
  mirage()
  launchEscape()
}
function heartbeat(high: boolean) {
  if (high) return gateSound(true)
  if (!audio || muted) return
  const t = audio.currentTime,
    bass = audio.createOscillator(),
    g = audio.createGain()
  bass.frequency.setValueAtTime(105, t)
  bass.frequency.exponentialRampToValueAtTime(42, t + 0.14)
  g.gain.setValueAtTime(0.83, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
  bass.connect(g).connect(volume)
  bass.start(t)
  bass.stop(t + 0.21)
}
function photo() {
  if (paused) pause()
  el('hud').hidden = !el('hud').hidden
}
el('photo').onclick = photo
const lensStudio = studio(()=>hour)
function openStudio(){
  if (visit.active || replaying() || !heat.free || track.active || rush.active || event.active || chaos.active || outbreakLive() || trip.stage>=0) {
    notify('Photo mode • free drive only')
    return
  }
  if (paused) pause()
  lensStudio.open()
}
el('openStudio').onclick=openStudio
el('hintToggle').onclick=()=>{
  const hidden=el('hud').classList.toggle('compactHints')
  el('hintToggle').textContent=hidden?'Show keys':'Hide keys'
}
document.addEventListener('pointerdown', () => {
  if (life.blocked()) return
  if (lensStudio.active) return
  if (el('hud').hidden && !visit.active && !replaying()) photo()
})
function changeFlight() {
  if (trip.stage >= 0) {
    notify('Street race • flight locked')
    return
  }
  if (rush.active) return
  if (event.active) {
    notify(
      event.mode === 3 || event.mode === 5 || event.mode === 8
        ? 'Use altitude controls'
        : 'Flight locked in street events',
    )
    return
  }
  if (!queueFlight()) notify(flight())
}
parts.forEach(
  (_, i) =>
    (el('part' + i).onclick = () => {
      buy(i)
      labels()
    }),
)
el('tow').onclick = () => {
  if (!paused) recover()
}
function fold() {
  if (paused || event.active || rush.active) return
  const message = foldWings()
  if (message) notify(message, 1.15)
}
function special() {
  if (paused) return
  if (event.active && [9, 11].includes(garage.selected)) return notify('Flight power locked in events')
  const result = activate()
  if (result) notify(result, 1.1)
}
el('special').onclick = special
el('fold').onclick = fold
function rollInput() {
  if (paused) return
  const tip = barrelRoll()
  if (tip) notify(tip, 1.1)
}
el('airRoll').onpointerdown = (e) => {
  e.preventDefault()
  rollInput()
}
el('airRoll').onclick = (e) => {
  if (e.detail === 0) rollInput()
}
// A second finger on Fly while holding gas may never emit a click.
el('fly').onpointerdown = (e) => {
  if (e.button !== 0 || paused) return
  e.preventDefault()
  changeFlight()
}
el('fly').onclick = (e) => {
  if (!paused && e.detail === 0) changeFlight()
}
function shockwave() {
  if(meteor.active){meteorRun.guard();return}
  if(invasion.active){aliens.pulse();return}
  if(hunt.active){hunters.shield();return}
  if(convoyRun.pulse())return
  if (shoot()) return
  if (mayhemLive()) {
    flip()
    return
  }
  if (
    trainPulse() ||
    blackoutPulse() ||
    volcanoPulse() ||
    titanPulse() ||
    market.grab() ||
    escortPulse() ||
    hijack()
  )
    return
  if (pulse()) {
    takeover.counter()
    boss.counter()
    counterEMP()
    counter()
    pulseView =
      view === 0 && Math.abs(state.speed) < 1 && !state.flying && !reduced.matches && dragId === -1
  }
}
el('pulse').onpointerdown = (e) => {
  e.preventDefault()
  if (!paused && outbreakLive()) {
    el('pulse').setPointerCapture(e.pointerId)
    keys.add('KeyB')
  }
  if (!paused) shockwave()
}
el('pulse').onlostpointercapture = () => keys.delete('KeyB')
el('pulse').onclick = (e) => {
  if (!paused && e.detail === 0) shockwave()
}
el('quickFix').onclick = () => {
  if(meteor.active||invasion.active||death.active||hunt.active)return
  if (paradise.active || chaos.active) return
  if (adrenaline.active) return
  if (!activeRun() && trip.stage < 0 && !event.active && !report.pending && !rush.active) {
    repair()
    notify('Repaired')
  }
}
el('assist').onclick = () => {
  steering.assisted = !steering.assisted
  preferences()
  labels()
}
el('view').onclick = () => changeView()
function restart() {
  if(invasion.active)return aliens.begin()
  if(hunt.active)return hunters.begin()
  if(meteor.active)return meteorRun.begin()
  if(death.active)return escapeRun.begin()
  if(raid.active)return convoyRun.begin()
  if (activeRun()) return league.launchRun(vault.map)
  if (trip.map || trip.stage >= 0) return launchWorld(trip.map, trip.stage, trip.hard, guide.active)
  clearSeries()
  end()
  reset(player.root.position.x > 652, 247, portStart)
  angle = state.yaw
  notify('Car repaired')
}
function changeView() {
  if (mayhemLive()) {
    view = view === 0 ? 3 : 0
    return
  }
  view = (view + 1) % cameras.length
  labels()
  notify(cameras[view])
}
let mileCard = false
function start() {
  if (roof.active || (roof.exit && roof.display>0)) return rooftops()
  if (meteor.active || invasion.active || hunt.active || death.active || raid.active || lantern.active || skyRun.active || freight.active || stripRun.active || paradise.active || adrenaline.active) return
  if (trip.map || trip.stage >= 0) return
  if (rush.active) return
  if (mileCard && !event.active && !heat.level && !report.pending) {
    mirage()
    return
  }
  if (report.pending) return
  if (!event.active) {
    keys.clear()
    orbit = tilt = 0
    dragId = -1
  }
  toggle()
  angle = state.yaw
}
el('camera').onclick = changeView
function halt() {
  paused = true
  keys.clear()
  sound()
}
function unpause() {
  paused = false
  keys.clear()
  last = performance.now()
  sound()
}
let basinArrival = false
let arrivalAge = 0
const vista = new T.Vector3()
function launchWorld(
  map: number,
  id: number,
  hard: boolean,
  roam: boolean,
  start?: { x: number; z: number; yaw?: number; altitude?:number },
  bridge=false,
) {
  menu.close()
  atlas.close()
  end()
  clearSeries()
  notify('', 0)
  reset(
    bridge,
    247,
    start ?? (roam ? basinEntry : map || id >= 0 ? spawnFor(map) : portStart),
    map,
    id,
    hard,
  )
  if (id === 0 || id === 1) steering.reserveLane = steering.circuit = true
  quayView = survey = policeView = 0
  el('map').setAttribute(
    'aria-label',
    roam ? 'Open Ember Basin map' : map ? 'Open World Tour' : 'Open city map',
  )
  basinArrival = roam
  arrivalAge = 0
  hour = weather.id===12 && weather.clock===0 ? (themeFor(map)?.hour ?? [18.5,16,7][map]) : weather.hour
  view = orbit = tilt = 0
  angle = state.yaw
  dragId = -1
  mileCard = false
  el('hud').hidden = false
  unpause()
}
export const league = worldTour(
  launchWorld,
  () => {
    if (trip.stage < 0 && !event.active) steering.reserveLane = steering.circuit = false
    unpause()
  },
  gateSound,
)
export const empire = underground(
  launchWorld,
  () => {
    labels()
    menu.showModal()
  },
  () => launchWorld(trip.map, -1, false, false),
  () => {
    cancelPower()
    paint = 3
    finishPaint()
    preferences()
  },
  gateSound,
)
export const market = blackMarket(
  launchWorld,
  finishPaint,
  () => {
    labels()
    menu.showModal()
  },
  gateSound,
)
export const takeover = cityTakeover(
  launchWorld,
  () => {
    labels()
    menu.showModal()
  },
  gateSound,
  notify,
)
el('companyMenu').onclick = () => {
  if (retireCrew()) return
  menu.close()
  takeover.company()
}
el('takeMenu').onclick = () => {
  if (retireCrew()) return
  menu.close()
  takeover.open()
}
export const boss = bossPursuits(
  launchWorld,
  () => {
    labels()
    menu.showModal()
  },
  gateSound,
)
el('combat')
  .querySelectorAll('button')
  .forEach((button, i) => {
    button.onpointerdown = (ev) => {
      ev.preventDefault()
      if (!paused) boss.fire(i)
    }
    button.onclick = (ev) => {
      if (!paused && ev.detail === 0) boss.fire(i)
    }
  })
el('bossMenu').onclick = () => {
  if (retireCrew()) return
  menu.close()
  boss.open()
}
export const rescue = evacuation(
  launchWorld,
  () => {
    labels()
    menu.showModal()
  },
  gateSound,
)
el('rescueMenu').onclick = () => {
  if (retireCrew()) return
  menu.close()
  rescue.open()
}
function retireCrew() {
  if (takeover.active()) {
    menu.close()
    halt()
    return takeover.quit()
  }
  if (boss.active()) {
    menu.close()
    halt()
    return boss.quit()
  }
  if (rescue.active()) {
    menu.close()
    halt()
    return rescue.quit()
  }
  if (market.active()) {
    menu.close()
    halt()
    return market.quit()
  }
  if (!empire.active()) return false
  menu.close()
  halt()
  return empire.quit()
}
el('heistMenu').onclick = () => {
  if (retireCrew()) return
  menu.close()
  market.open()
}
el('tunnelMenu').onclick=()=>{
  if(retireCrew())return
  menu.close()
  clubs.open('',true)
}
el('empireMenu').onclick = () => {
  if (retireCrew()) return
  menu.close()
  empire.open()
}
function openWorlds(workshop = false) {
  halt()
  menu.close()
  atlas.close()
  league.open(trip.map, workshop)
}
el('worldMenu').onclick = el('worldCard').onclick = el('worldAtlas').onclick = () => openWorlds()
el('mods').onclick = () => openWorlds(true)
function finishReplay() {
  stopReplay()
  halt()
  el('playback').hidden = true
  el('hud').hidden = false
  showResult()
}
function syncReplayControls() {
  el('replayAngle').hidden = reduced.matches || !director.enabled
  el('replayAngle').textContent = 'Camera · ' + replayViews[replayLens.angle]
  el('replayRate').setAttribute('aria-pressed', String(replayLens.half))
}
el('replayAngle').onclick = () => {
  replayLens.angle = (replayLens.angle + 1) % replayViews.length
  syncReplayControls()
}
el('replayRate').onclick = () => {
  replayLens.half = !replayLens.half
  syncReplayControls()
}
el('skip').onclick = finishReplay
el('watch').onclick = () => {
  if (!beginReplay(screens)) return
  syncReplayControls()
  result.close()
  cockpit.visible = false
  el('hud').hidden = true
  el('playback').hidden = false
  unpause()
}
function run(id: number) {
  clearSeries()
  mileCard = false
  result.close()
  board.close()
  menu.close()
  if (event.active) end()
  if (roof.active || roof.exit || paradise.active || chaos.active || adrenaline.active || trip.map || trip.stage >= 0) reset()
  event.mode = id
  panel()
  unpause()
  start()
}
function freeDrive() {
  heat.free = true
  result.close()
  if (event.mode === 7 || state.damage >= 100) restart()
  unpause()
}
let backTo: 'pit' | 'free' | 'finish' = 'free'
function career() {
  if (report.pending) return
  backTo = menu.open ? 'pit' : result.open ? 'finish' : 'free'
  halt()
  menu.close()
  result.close()
  showBoard()
}
function back() {
  board.close()
  if (backTo === 'pit') menu.showModal()
  else if (backTo === 'finish') result.showModal()
  else unpause()
}
el('mode').onclick = el('tourButton').onclick = el('choose').onclick = career
el('tourClose').onclick = back
el('retry').onclick = () => run(event.mode)
el('nextRun').onclick = () => run(next())
el('launch').onclick = () => run(selected())
el('free').onclick = freeDrive
board.oncancel = (e) => {
  e.preventDefault()
  back()
}
result.oncancel = (e) => {
  e.preventDefault()
  freeDrive()
}
el('sound').onclick = audioToggle
el('pause').onclick = el('resume').onclick = pause
el('paint').onclick = () => {
  do {
    paint = (paint + 1) % colors.length
  } while (!canPaint(paint))
  preferences()
  finishPaint()
  labels()
}
el('climate').onclick = () => {
  cycleWeather()
  labels()
}
el('actionCam').onclick = () => {
  if (reduced.matches) {
    el('actionCam').textContent = 'Reduced motion'
    return
  }
  director.enabled = !director.enabled
  preferences()
  labels()
}
el('bloodEffects').onclick=()=>{
  pedestrians.setBlood(!pedestrians.bloodEnabled)
  preferences()
  labels()
}
const bodyDialog = el('bodyChoice') as HTMLDialogElement
el('carBody').textContent = conceptBody ? 'Car body / Concept' : 'Car body / Classic'
el('carBody').onclick = () => {
  el('bodyQuestion').textContent = conceptBody ? 'Switch to Classic?' : 'Switch to Concept?'
  bodyDialog.showModal()
}
el('keepBody').onclick = () => bodyDialog.close()
el('changeBody').onclick = () => {
  try {
    localStorage.setItem(bodyKey, conceptBody ? 'classic' : 'concept')
  } catch {
    el('bodyQuestion').textContent = 'Unable to save car choice'
    return
  }
  location.reload()
}
el('quality').onclick = () => {
  const next = quality.cinema ? 0 : quality.level + 1
  quality.cinema = next === 4
  quality.level = Math.min(3, next)
  preferences()
  resize()
  labels()
}
el('time').onclick = () => {
  if(weather.clock===1)weather.clock=0
  hour = nextHour(hour)
  labels()
}
el('reset').onclick = () => {
  if (retireCrew()) return
  restart()
  if (paused) pause()
}
el('mission').onclick = start
menu.oncancel = (e) => {
  e.preventDefault()
  if (!deck.back()) pause()
}
const aliases: Record<string, string> = {
  ArrowUp: 'KeyW',
  ArrowDown: 'KeyS',
  ArrowRight: 'KeyD',
  ArrowLeft: 'KeyA',
  ShiftRight: 'ShiftLeft',
}
window.addEventListener('keydown', (e) => {
  if (lensStudio.active) return
  const code = aliases[e.code] || e.code
  if (
    takeover.hub.open ||
    boss.hub.open ||
    rescue.hub.open ||
    market.hub.open ||
    driftRun.board.open ||
    sprint.board.open ||
    aliens.board.open ||
    hunters.board.open ||
    meteorRun.board.open || escapeRun.board.open ||
    convoyRun.board.open ||
    clubs.board.open ||
    empire.hub.open ||
    finish90.open ||
    chaosEnd.open ||
    e.repeat
  )
    return
  if (visit.active) {
    if (
      e.key === 'Tab' ||
      (e.key === 'Enter' &&
        document.activeElement instanceof HTMLButtonElement &&
        el('visit').contains(document.activeElement))
    )
      return
    e.preventDefault()
    visit.key(code)
    return
  }
  if (replaying()) {
    e.preventDefault()
    if (code === 'Escape' || code === 'Enter') finishReplay()
    else if (!e.repeat && code === 'KeyC' && !el('replayAngle').hidden) el('replayAngle').click()
    else if (!e.repeat && code === 'Space') el('replayRate').click()
    return
  }
  if (
    dataNotice.open ||
    league.hub.open ||
    board.open ||
    result.open ||
    dealer.dialog.open ||
    series.open
  )
    return
  if (pit.open || shelter.open) return
  if (menu.open && code === 'Escape' && deck.back()) {
    e.preventDefault()
    return
  }
  if (
    mayhemLive() &&
    ![
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'KeyB',
      'KeyC',
      'KeyM',
      'Escape',
      'ShiftLeft',
      'Space',
      'KeyR',
    ].includes(code)
  )
    return
  if (code === 'KeyU' && !report.pending) return openWorlds()
  if (code === 'KeyO' && !atlas.open && !report.pending) {
    pickRoute()
    return
  }
  if (code === 'KeyV' && !atlas.open) {
    career()
    return
  }
  if (report.pending) {
    e.preventDefault()
    return
  }
  if (atlas.open) {
    if (code === 'Escape' || code === 'KeyG') {
      e.preventDefault()
      closeChart()
    }
    return
  }
  if (code === 'KeyN') {
    el('last90').click()
    return
  }
  if (code === 'KeyP') {
    manhunt()
    return
  }
  if (code === 'KeyJ' && e.shiftKey) return rooftops()
  if (code === 'KeyJ') {
    mirage()
    return
  }
  if (code === 'KeyG') {
    showChart()
    return
  }
  if (code === 'KeyI' && !instant.launch.hidden && !report.pending && !atlas.open && (!paused || menu.open)) {
    if (!paused) pause()
    instant.open()
    return
  }
  if (code === 'KeyH' && e.shiftKey && !paused) { openStudio(); return }
  if (code === 'KeyH') {
    photo()
    return
  }
  if (code === 'Escape') {
    el('hud').hidden = false
    e.preventDefault()
    pause()
    return
  }
  if (paused) return
  if (sinking.active) {
    if (code === 'KeyR') recover()
    return
  }
  if (boss.active() && /^Digit[123]$/.test(code)) {
    boss.fire(Number(code.slice(-1)) - 1)
    return
  }
  if (code === 'KeyE' && !state.flying) return visit.start()
  if (code === 'Space' && state.flying) {
    e.preventDefault()
    rollInput()
    return
  }
  if (code === 'Space' || code === 'Enter') e.preventDefault()
  keys.add(code)
  if (code === 'KeyB') shockwave()
  if (code === 'KeyF') changeFlight()
  if (code === 'KeyZ') fold()
  if (code === 'KeyT') special()
  if (code === 'KeyX' && state.damage > 0) el('quickFix').click()
  if (code === 'KeyR' && !retireCrew()) restart()
  if (code === 'KeyC') changeView()
  if (code === 'KeyM') audioToggle()
  if (code === 'Enter' && !heat.level && !state.folded) start()
})
window.addEventListener('keyup', (e) => keys.delete(aliases[e.code] || e.code))
document.querySelectorAll<HTMLElement>('[data-key]').forEach((b) => {
  b.onpointerdown = (e) => {
    if (life.blocked() || paused) return
    b.setPointerCapture(e.pointerId)
    keys.add(b.dataset.key!)
  }
  b.onlostpointercapture = () => keys.delete(b.dataset.key!)
  b.oncontextmenu = (e) => e.preventDefault()
})
const look = new T.Vector3()
// Swipe the clear part of the screen to look around the car.
const canvas3D = document.querySelector<HTMLCanvasElement>('body>canvas')!
let orbit = 0,
  tilt = 0,
  dragId = -1,
  previousX = 0,
  previousY = 0
canvas3D.onpointerdown = (e) => {
  if (view === 1 || paused || report.pending) return
  canvas3D.setPointerCapture(e.pointerId)
  dragId = e.pointerId
  previousX = e.clientX
  previousY = e.clientY
}
canvas3D.onpointermove = (e) => {
  if (e.pointerId !== dragId) return
  orbit += ((e.clientX - previousX) * 4) / innerWidth
  tilt = T.MathUtils.clamp(tilt + ((e.clientY - previousY) * 9) / innerHeight, -1, 6)
  previousX = e.clientX
  previousY = e.clientY
}
canvas3D.onlostpointercapture = () => (dragId = -1)
let quayView = 0
let policeView = 0,
  survey = 0,
  pulseView = false
let lastSpeed = 0,
  lag = 0, bend = 0
function camera(dt: number) {
  const longitudinal = (state.speed - lastSpeed) / Math.max(0.005, dt)
  lastSpeed = state.speed
  lag = T.MathUtils.damp(
    lag,
    view === 0 && !reduced.matches ? T.MathUtils.clamp(longitudinal / 24, -1, 1) : 0,
    5,
    dt,
  )
  if(stripRun.showcase>0){
    const p=player.root.position
    const u=reduced.matches?.5:T.MathUtils.smoothstep(3-stripRun.showcase,0,3)
    player.root.visible=true
    cockpit.visible=false
    cam.position.set(3.65-3.1*u,p.y+1.45+u,p.z+5.45)
    cam.lookAt(0,p.y+1.42,p.z-.55)
    cam.fov=54
    cam.updateProjectionMatrix()
    return
  }
  if (stripRun.active && stripRun.countdown>0 && !reduced.matches && view===0) {
    player.root.visible=true
    cockpit.visible=false
    const u=T.MathUtils.smoothstep(3-stripRun.countdown,0,2.85)
    if(heistDrive.below){
      const p=player.root.position
      cam.position.set(-5+5*u,p.y+1.15+1.6*u,p.z+5+2*u)
      cam.lookAt(-2+2*u,p.y+1,p.z-8*u)
    }else{
    cam.position.set(-243.4+4.93*u,.94+1.57*u,949.5+2.5*u)
    cam.lookAt(-240+1.53*u,.95,944-8*u)
    }
    cam.fov=53+9*u
    cam.updateProjectionMatrix()
    return
  }
  if (trainLive() && trainRun.aboard && view === 0) {
    cockpit.visible = false
    player.root.visible = true
    const p = player.root.position
    const side = reduced.matches ? 6 : 7 + Math.sin(elapsed * 1.2) * 1.8
    const braking = reduced.matches ? 0 : T.MathUtils.smoothstep(trainRun.brake, 0, 1.85)
    cam.position.set(p.x - 12 + braking * 17, p.y + 5.6, p.z + side + braking * 7 + trainRun.fall * 6)
    cam.lookAt(p.x + 4 - braking * 5, p.y + 0.45, p.z)
    cam.fov = 60
    cam.updateProjectionMatrix()
    return
  }
  if (dive.active) {
    const p = player.root.position
    cockpit.visible = false
    player.root.visible = true
    angle = state.yaw
    cam.position.set(p.x + 8 * Math.sin(angle), p.y + 2.6, p.z + 8 * Math.cos(angle))
    cam.lookAt(p.x, p.y + 0.75, p.z)
    cam.fov = 63
    cam.updateProjectionMatrix()
    return
  }
  if (sinking.active) {
    cockpit.visible = false
    player.root.visible = true
    angle = state.yaw
    const p = player.root.position,
      a = sinking.angle
    const jolt = reduced.matches ? 0 : state.shake * Math.sin(elapsed * 56) * 0.46
    cam.position.set(
      p.x + Math.sin(a) * 10.2,
      (paradise.active ? Math.max(3.5, p.y + 9.5) : Math.max(-12.8, p.y + 3.8)) + jolt,
      p.z + Math.cos(a) * 10.2,
    )
    cam.lookAt(p.x, Math.max(-16.1, p.y + 0.74), p.z)
    cam.fov = 57
    cam.updateProjectionMatrix()
    return
  }
  if (
    (heat.level ||
      heat.mission ||
      (paradise.active && (paradise.escort || paradise.tsunami || paradise.volcano))) &&
    keys.has('KeyL')
  ) {
    const p = player.root.position,
      yaw = state.yaw
    cockpit.visible = false
    player.root.visible = true
    if (paradise.active && (paradise.escort || paradise.tsunami || paradise.volcano)) {
      cam.position.set(p.x - 5 * Math.sin(yaw), p.y + 7, p.z - 5 * Math.cos(yaw))
      cam.lookAt(p.x + 27 * Math.sin(yaw), p.y + 1, p.z + 27 * Math.cos(yaw))
      cam.fov = 58
      cam.updateProjectionMatrix()
      return
    }
    cam.position.set(p.x - 6 * Math.sin(yaw), p.y + 2.81, p.z - 6 * Math.cos(yaw))
    clearView(cam.position)
    cam.lookAt(p.x + 6 * Math.sin(yaw), p.y + 1.18, p.z + 6 * Math.cos(yaw))
    cam.fov = 62
    cam.updateProjectionMatrix()
    return
  }
  if (
    (keys.size && !(keys.size === 1 && keys.has('KeyB'))) ||
    Math.abs(state.speed) > 1 ||
    state.flying ||
    dragId !== -1 ||
    view !== 0 ||
    heat.cooldown < 1.3
  )
    pulseView = false
  survey = T.MathUtils.damp(survey, pulseView ? 1 : 0, pulseView ? 2.25 : 6, dt)
  if (view !== 0 || !heat.free) survey = 0
  policeView = T.MathUtils.damp(
    policeView,
    (heat.level || heat.mission) && heat.closest < 26 ? 1 : 0,
    3.2,
    dt,
  )
  if (dragId === -1) {
    orbit = T.MathUtils.damp(orbit, 0, 4, dt)
    tilt = T.MathUtils.damp(tilt, 0, 4, dt)
  }
  const p = player.root.position
  angle = T.MathUtils.damp(
    angle,
    state.yaw - (view === 0 && !reduced.matches ? slide.slip * 0.51 : 0),
    view === 1 ? 50 : 8,
    dt,
  )
  // Lead into the corner along the car's actual turn. Keep manual orbit,
  // stunts and cockpit views independent of the chase camera.
  const lead = view === 0 && !reduced.matches && !state.flying && !stunt.duration &&
    dragId === -1 && !director.strength && Math.abs(orbit)<.03
  bend = T.MathUtils.damp(bend, lead
    ? T.MathUtils.clamp(slide.yawRate,-1.3,1.3)*T.MathUtils.smoothstep(state.speed,5,24)
    : 0, lead ? 5 : 12, dt)
  const still =
    view === 0 &&
    !reduced.matches &&
    !state.flying &&
    !event.active &&
    !rush.active &&
    !heat.level &&
    dragId === -1 &&
    Math.abs(p.x - portStart.x) < 9 &&
    Math.abs(p.z - portStart.z) < 10
  quayView = still ? T.MathUtils.damp(quayView, 1, 4, dt) : T.MathUtils.damp(quayView, 0, 8, dt)
  const marina =
    !trip.map &&
    !state.flying &&
    view === 0 &&
    !reduced.matches &&
    dragId === -1 &&
    Math.abs(orbit) < 0.01
      ? Math.max(0, 1 - Math.hypot(p.x - 646.4, p.z - 446) / 12) *
        Math.max(0, 1 - Math.abs(state.speed) / 7)
      : 0
  const coastView =
    paradise.active && paradise.tsunami && view === 0 && !reduced.matches && dragId === -1
      ? 1 - state.lift
      : 0
  const a =
    (view === 4 ? state.yaw : angle) -
    coastView * 0.33 -
    marina * 0.85 -
    quayView * 0.292 +
    orbit -
    survey * 1.04 +
    (view === 2 ? Math.sin(elapsed * 0.52) * 2.9 : 0)
  const drop = state.folded ? Math.min(1, Math.max(0, -state.climb / 24)) : 0
  const flightPhase = roof.duration ? roof.air/roof.duration : stunt.duration ? stunt.elapsed/stunt.duration : 0
  const air =
    flightPhase && view === 0 && !reduced.matches && director.enabled
      ? Math.sin(Math.PI * flightPhase)
      : 0
  const flight = state.lift
  const vibration = reduced.matches ? 0 : surface.rumble
  const kick = reduced.matches ? 0 : director.strength * state.shake * 0.35
  const getaway=raid.active && director.enabled && !reduced.matches && view===0 && dragId===-1 ? raid.shot : 0
  const gravel = vibration * (Math.sin(elapsed * 49) * 0.046 + Math.sin(elapsed * 77) * 0.019)
  const d =
    [
      (quality.cinema ? 6.7 : 6.97) +
        getaway * 6 + coastView * 2.3 +
        0.49 * lag +
        marina * 5.8 +
        Math.min(1, Math.abs(state.speed) / 55) * 0.58 +
        air * 3.6 +
        survey * 7.7 +
        policeView * 6.3 +
        flight * (innerWidth < innerHeight ? 7 : 2.36) +
        (innerWidth < innerHeight ? 1.16 : 0),
      -0.06,
      7.8 + 4 * flight,
      10 + flight * 4,
      -1.16,
    ][view] + (view === 1 ? 0 : kick * 7)
  const h = [
    (quality.cinema ? 2.25 : 2.55) + 0.12 * lag + Math.min(1, Math.abs(state.speed) / 55) * 0.53 + survey * 3.1 + policeView * 3.65,
    1.09,
    1.5 + Math.cos(elapsed * 0.7) * 0.5,
    4.5,
    1.07 + player.body.position.y + player.body.rotation.x * 0.85,
  ][view]
  const shake = reduced.matches ? 0 : state.shake * (Math.random() - 0.5) * 0.35
  cam.position.set(
    p.x + d * Math.sin(a),
    p.y +
      h +
      getaway * 4 + marina * 7 +
      coastView * 1.45 +
      tilt +
      shake +
      gravel +
      air * 1.3 +
      (view === 1 ? 0 : drop * 5.6) +
      (view === 1 ? 0 : flight * 2.65 + kick * 4),
    p.z + d * Math.cos(a),
  )
  look.set(
    p.x - 4 * Math.sin(a) - (lead ? .93 * bend * Math.cos(a) : 0),
    p.y +
      survey * (4.6 + surface.rumble * 3.2) +
      (view === 4
        ? 0.89 + 3.4 * player.body.rotation.x
        : view === 1
          ? 0.91
          : view === 3
            ? 1.3
            : (quality.cinema && view === 0 ? 1.88 - .54 * flight : 1.02) + flight * 0.32) +
      state.climb * 0.034 -
      drop * 2.8,
    p.z - 4 * Math.cos(a) + (lead ? .93 * bend * Math.sin(a) : 0),
  )
  if (!trip.map && !state.flying && onRidge(p.x, p.z)) {
    const ground = ridge(p.z).y
    cam.position.y += ridge(cam.position.z).y - ground
    look.y += ridge(look.z).y - ground
  }
  if (trip.map && !state.flying) {
    cam.position.y += elevation(trip.map, cam.position.x) - elevation(trip.map, p.x)
    look.y += elevation(trip.map, look.x) - elevation(trip.map, p.x)
  }
  composeShot(cam.position, look, p, state.yaw)
  if (view !== 1 && view !== 4) clearView(cam.position)
  if (basinArrival) {
    arrivalAge += dt
    if (
      trip.map !== 1 ||
      state.flying ||
      keys.size ||
      view !== 0 ||
      dragId !== -1 ||
      reduced.matches ||
      arrivalAge >= 5
    )
      basinArrival = false
    else {
      const amount = 1 - T.MathUtils.smoothstep(arrivalAge, 2.15, 5)
      cam.position.lerp(vista.set(-294 + arrivalAge * 5, 36, 423), amount)
      look.lerp(vista.set(-132, 9, 335), amount)
    }
  }
  if(invasion.active && view===0){
    // Keep the roof of the carrier in view and the car in the lower third.
    cam.position.y-=2.8
    look.y+=1.65
  }
  cam.lookAt(look)
  cam.rotateZ(
    director.side * director.strength * 0.067 +
      air * 0.042 +
      gravel * 0.115 +
      shake * 0.76 -
      state.steer * (Math.min(0.026, Math.abs(state.speed) * 0.001) + 0.06 * flight),
  )
  cam.fov = T.MathUtils.damp(
    cam.fov,
    (view === 0 ? (quality.cinema ? 57.5 : 51) + flight * 6 : 58) +
      getaway * 5 + coastView * 9 +
      air * 6 +
      (view === 0 ? policeView * 6 : 0) +
      6.2 * T.MathUtils.smoothstep(Math.abs(state.speed), 4, 69) +
      (state.boost ? 9 : 0) +
      (innerWidth < innerHeight ? 13 : 0),
    5,
    dt,
  )
  cam.fov = T.MathUtils.lerp(cam.fov, innerWidth < innerHeight ? 71 : 53, director.strength)
  cam.updateProjectionMatrix()
  player.root.visible = view !== 1
  cockpit.visible = view === 1
  // Keep the driver’s knuckles outside the speed readout at full lock.
  wheel.rotation.z = state.steer * 0.64
  if (view === 1) {
    let flatMask=0
    for(let i=0;i<player.wheels.length;i++)
      if(player.wheels[i].userData.flat) flatMask|=1<<i
    instruments(state.speed,state.fuel,state.damage,state.boost,state.flying,
      blackoutLive() || outbreakLive() ? 0 : hour,climate.precipitation.value,flatMask)
  }
}
const present = cadence(30),
  fastFrames = cadence(60)
let shotWasVisible = false
let last = 0
// Optional local benchmark hook. Sample only the normal driving pass, never menus or replay.
const driveProbe = (window as Window & {
  __driveProbe?: (r: typeof renderer, camera: typeof cam) =>
    (x: number, z: number, level: number) => void
}).__driveProbe?.(renderer, cam)
const meter = frameRate()
const life = watchGame({
  canvas: renderer.domElement,
  paused: () => paused,
  audio: () => audio,
  release() {
    visit.clear()
    keys.clear()
    dragId = -1
  },
  resetTime() {
    last = performance.now()
    meter(0)
  },
  restored() {
    resetProbe()
    resize()
  },
})
function frame(now: number) {
  requestAnimationFrame(frame)
  if (lensStudio.active && !life.blocked()) {
    meter(0)
    last=now
    lensStudio.frame()
    return
  }
  if (paused || life.blocked()) {
    meter(0)
    last = now
    return
  }
  if (!(quality.level > 1 ? fastFrames : present)(now)) return
  const interval = now - last
  const delta = Math.max(0, Math.min(0.08, interval * 0.001))
  last = now
  if (visit.active) {
    meter(0)
    visit.update(delta)
    return
  }
  if (quality.level === 1 && adapt(interval)) resize()
  if (mayhemLive()) {
    const done = arenaFrame(delta, view, chaosEnd)
    if (audio && !muted) {
      const now = audio.currentTime
      motor.other(29 + Math.abs(truck.v) * 3,50 + Math.abs(truck.v) * 4)
      rumble.gain.value = truck.air ? 0 : 0.22
      scrub.gain.value = squeal.gain.value = 0
      thump.gain.setTargetAtTime(truck.shock * 2.7, now, 0.035)
      policeGain.gain.value = interceptors.some(
        (c) => c.on && Math.hypot(truck.x - c.x, truck.z - c.z) < 38,
      )
        ? 0.14
        : 0
      siren.frequency.value = 640 + 200 * Math.sin(now * 6)
    }
    meter(now)
    if (done) {
      halt()
      chaosEnd.showModal()
    }
    return
  }
  if (el('hud').classList.contains('mayhem')) {
    leaveArena()
    if (audio) {
      thump.gain.value = 0
      rumble.gain.value = 0
      policeGain.gain.value = 0
    }
  }
  if (replaying()) {
    if (audio) policeGain.gain.value = 0
    meter(0)
    const r = playReplay(delta, screens, reduced.matches || !director.enabled)
    el('replaySpeed').textContent = (r.hit ? track.kmh : Math.round(Math.abs(r.speed) * 3.6)) + ' KM/H'
    if (audio && !muted)
      motor.other(35 + Math.abs(r.speed) * 1.5,56+Math.abs(r.speed)*2.3)
    render(r.dt, hour, climate.precipitation.value > 0.05, r.boost, false, false)
    if (r.finished) finishReplay()
    return
  }
  const dt = advanceShot(
    delta,
    heat.free && view === 0 && !reduced.matches && !sinking.active && dragId === -1 && !keys.has('KeyL'),
  )
  if (director.strength || shotWasVisible) {
    el('hud').style.setProperty('--shot', director.strength.toFixed(3))
    shotWasVisible = director.strength > 0
  }
  elapsed += dt
  // Preserve scripted times and the atmosphere of non-Earth worlds.
  const timed=stripRun.active||!heat.free||rush.active||event.active||track.active||trip.stage>=0||chaos.active||paradise.active||outbreakLive()
  const scripted=timed||hunt.active||meteor.active||raid.active||death.active||invasion.active||skyRun.active||lantern.active||freight.active||roof.active
  hour=advanceHour(hour,dt,scripted||!compatible(trip.map)?0:weather.clock)
  const { x, y, z } = player.root.position
  const localHour = blackoutLive() || outbreakLive() ? 0 : hour
  air.interior=view===1;air.speedMS=Math.abs(state.speed)
  tickWeather(dt,localHour,!trip.map && (y<7&&covered(x,z)),trip.map,timed)
  const rain = climate.precipitation.value > 0.05
  drive(dt)
  if(aliens.update(dt,event.active||rush.active||sinking.active))return
  if(hunters.update(dt,event.active||rush.active||sinking.active))return
  if(meteorRun.update(dt,event.active||rush.active))return
  if(escapeRun.update(dt,event.active||rush.active))return
  if(convoyRun.update(dt,event.active||rush.active||sinking.active))return
  if(ridgeAlert.pending){ridgeAlert.pending=false;notify('Rockfall ahead · Slow down',3)}
  if(freight.active){
    const message=reportFreight(player.root.position,state.flying || state.damage>=100 || rush.active || event.active || sinking.active)
    if(message)notify(message,4)
  }
  if(driftRun.update(dt,player.root.position,state.flying||state.damage>=100||heat.level>0||event.active||rush.active))return
  if(sprint.update(dt,!state.flying||state.folded||state.damage>=100||event.active||rush.active))return
  if (clubs.update(dt,state.speed,state.flying || state.damage>=100 || heat.level>0 || event.active || rush.active)) return
  streetLeague.tick(dt,player.root.position,state.speed,
    state.flying || state.damage>=100 || sinking.active || !!trip.map || trip.stage>=0 ||
    !heat.free || rush.active || event.active || track.active || outbreakLive() || !!heat.mission)
  if (relay.index >= 0) {
    const result = relayStep(dt, player.root.position, state.flying,
      !!trip.map || trip.stage >= 0 || outbreakLive() || !heat.free || rush.active ||
      event.active || track.active || sinking.active || state.damage >= 100 || !!heat.mission)
    if (relay.index < 0) ghost.district.hide()
    else ghost.district.tick(relay.elapsed, state.flying && !state.folded)
    if (result) {
      const split = result.boost || result.time !== undefined ? ghost.district.split(relay.elapsed) : ''
      if (result.boost) state.fuel = 100
      if (result.time !== undefined) {
        const best = garage.districtBest
        const { record, payout } = relayReward(best, result.time)
        if (record) {
          garage.districtBest = result.time
          ghost.district.save(result.time)
        }
        earn(payout)
        notify(result.time.toFixed(1) + 's · ' + split + (record ? ' · Best' : '') + ' · +' + payout + ' CR', 5)
      } else notify(split ? split + ' · ' + result.message : result.message, 3)
    }
  }
  if (paradiseFrame(dt)) return
  if (
    !outbreakLive() &&
    !trip.map &&
    heat.free &&
    !rush.active &&
    !event.active &&
    !track.active &&
    !sinking.active
  ) {
    const car = player.root.position
    const reached = guideCar(car, state.yaw, state.flying, dt, relay.index < 0 && !streetLeague.active)
    if (reached) notify('Arrived · ' + reached)
    const b = crossGate(car.x, car.y, car.z, state.speed, dt)
    if (b) {
      const bit = 1 << (b.id - 1)
      const first = !(garage.cityStamps & bit)
      garage.cityStamps |= bit
      const count = stampCount(garage.cityStamps)
      const pay = first ? (count === 14 ? 425 : 75) : 0
      if (pay) earn(pay)
      state.fuel = 100
      const finished = passStop(b.id)
      notify(
        (finished ? 'Drive complete' : b.name) +
          ' · ' +
          count +
          '/14  /  ' +
          (pay ? '+' + pay + ' CR' : 'Boost refilled'),
        3,
      )
    }
    if(!state.flying && car.y<1 && !heat.level && !heat.mission && !stripRun.active && Math.abs(state.speed)<.85){
      const bay=bayAt(car.x,car.z)
      if(bay && !(garage.nightBays&bay)){
        garage.nightBays|=bay
        state.fuel=100
        if(bay===2){earn(60);notify('Shift 88 found · +60 CR · Boost refilled',3)}
        else earn(0)
      }
    }
    const completed = route.visit(player.root.position, state.flying, state.speed, dt,
      centralLight(false)==='green', !heat.level && !heat.mission && !stunt.duration)
    if (completed >= 0 && !(garage.cityJobs & (1 << completed))) {
      const job = cityJobs.find((j) => j.district === completed)!
      garage.cityJobs |= 1 << completed
      earn(job.reward)
      notify(job.name + '  /  +' + job.reward + ' CR', 4)
    }
  } else route.reset()
  if (trip.map === 1) {
    surface.shock = Math.max(surface.shock, basin.shock)
    basin.shock = 0
  }
  update(delta)
  const duel = takeover.active() || boss.active() || rescue.active() || empire.active() || market.active()
  if (
    takeover.tick(dt) ||
    boss.tick(dt) ||
    rescue.tick(dt) ||
    market.tick(dt) ||
    empire.tick(dt) ||
    (!duel && league.tick(dt))
  ) {
    halt()
    el('hud').hidden = false
    return
  }
  skills(dt)
  if (chaosStep(delta, heartbeat)) {
    halt()
    chaosEnd.showModal()
    return
  }
  if (escapeStep(delta, heartbeat)) {
    halt()
    finish90.showModal()
    return
  }
  if (rush.active) {
    const reason = raceStep(dt, gateSound)
    if (reason) {
      endSeries(reason)
      return
    }
  }
  const showDrive =
    !trip.map &&
    trip.stage < 0 &&
    heat.free &&
    !rush.active &&
    !event.active &&
    !state.flying &&
    !report.pending &&
    !heat.level &&
    heat.banner <= 0 &&
    !sinking.active &&
    state.damage < 100 &&
    Math.abs(state.speed) < 1 &&
    ((Math.abs(z - 57) < 12 && Math.abs(x) < 12) ||
      (Math.abs(z - portStart.z) < 12 && Math.abs(x - portStart.x) < 9))
  const card = el('driveCard')
  if (card.hidden === showDrive) card.hidden = !showDrive
  el('worldCard').hidden = !(
    showDrive ||
    (trip.map &&
      !activeRun() &&
      trip.stage < 0 &&
      !state.flying &&
      !heat.level &&
      Math.abs(state.speed) < 1)
  )
  const roofCard=roof.active || (roof.exit && roof.display>0)
  const onMile =
    !trip.map &&
    trip.stage < 0 &&
    !rush.active &&
    heat.free &&
    !state.flying &&
    !event.active &&
    Math.abs(x - avenue) < 13 &&
    z >= 340 &&
    z <= 1750
  if (roofCard) {
    el('type').textContent=roof.index+' / 2  ·  '+roof.total+' CR'
    el('name').textContent='Skyline Relay'
    el('desc').textContent=mobile?'Tap to retry':'Enter to retry'
  } else if (onMile) {
    el('type').textContent =
      (stunt.time > 0 ? stunt.time.toFixed(1) + ' S' : 'STUNTS') + '  /  ' + stunt.chain + ' OF 4'
    el('name').textContent = 'Mirage Mile'
    el('desc').textContent = mobile ? 'Tap to retry' : 'Enter to retry'
  } else if (mileCard && !event.active) panel()
  mileCard = onMile || roofCard
  const tip = roofCard ? roofHint(z) :
    !paradise.escort && !gps.goal && !trip.map && heat.free && !state.flying
      ? trickLabel(x, z, state.speed)
      : ''
  if (el('trick').textContent !== tip) el('trick').textContent = tip
  camera(dt)
  trails(dt, !sinking.active && climate.wetness.value > 0.36, cam, trip.map)
  if (audio && !muted) {
    const slip=Math.max(slide.intensity,burnout.spin)
    tyreBand.frequency.setTargetAtTime(1050+480*slip+90*Math.sin(elapsed*17),audio.currentTime,.025)
    scrub.gain.setTargetAtTime(slip * 2.6 + basin.dust * 1.84 + (!state.flying && !trip.map ? climate.wetness.value * Math.min(.47, Math.abs(state.speed)*.012) * (air.interior ? .42 : 1) : 0), audio.currentTime, 0.06)
    squeal.gain.setTargetAtTime(
      slip ** 2 * (3.7 - climate.wetness.value) * (air.interior?.55:1),
      audio.currentTime,
      0.045,
    )
    rumble.gain.setTargetAtTime(
      surface.rumble * (4.7 + Math.sin(elapsed * 14)) +
        basin.dust * 2.7 +
        (basin.loose ? Math.min(3, Math.abs(state.speed) * 0.08) : 0),
      audio.currentTime,
      0.084,
    )
    if (surface.shock > 0) {
      thump.gain.cancelScheduledValues(audio.currentTime)
      thump.gain.setValueAtTime(3.6 * surface.shock, audio.currentTime)
      thump.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.57)
    }
    const range = heat.level || heat.mission ? Math.max(0, 1 - heat.range / 170) : 0
    sirenPan.pan.setTargetAtTime(-Math.sin(heat.bearing) * 0.86, audio.currentTime, 0.08)
    siren.frequency.setTargetAtTime(
      (770 + 260 * Math.sin(elapsed * (heat.level >= 4 ? 9 : 4.8))) * (1 + heat.closing / 343),
      audio.currentTime,
      0.04,
    )
    policeGain.gain.setTargetAtTime(range * (heat.seen ? 0.48 : 0.16), audio.currentTime, 0.15)
    const off=sinking.active || state.damage>=100
    if(state.flying&&!off){
      const hz=(45+Math.min(150,Math.abs(state.speed)*2))*(.57+.43*director.rate)
      motor.other(hz,hz*(state.boost?3:1.51))
    }else motor.update({
      ...drivetrain(Math.abs(state.speed)*3.6,state.speed<0,false,burnout.spin),
      car:currentCar(),speed:state.speed,gas:keys.has(state.speed<-.5?'KeyS':'KeyW')||state.boost,
      boost:state.boost,spin:burnout.spin,interior:air.interior,
      tunnel:!trip.map&&y<7&&covered(x,z),damage:state.damage,
      rate:director.rate,session:driveSession,off
    })
  }
  surface.shock = 0
  if(heat.blast){
    if(audio&&!muted){
      const now=audio.currentTime, thump=audio.createOscillator(), envelope=audio.createGain()
      thump.frequency.setValueAtTime(114,now)
      thump.frequency.exponentialRampToValueAtTime(33,now+.24)
      envelope.gain.setValueAtTime(.001,now)
      envelope.gain.exponentialRampToValueAtTime(Math.max(.001,.44*heat.blast),now+.014)
      envelope.gain.exponentialRampToValueAtTime(.001,now+.65)
      thump.connect(envelope).connect(volume)
      thump.start(now)
      thump.stop(now+.68)
    }
    heat.blast=0
  }
  if (state.impact || heat.noise) {
    if (state.impact && !report.pending)
      notify(
        (impactSite.side ? 'Wing strike' : impactSite.kind) +
          '  /  ' +
          impactSite.speed +
          ' km/h  /  ' +
          Math.round(state.damage) +
          '% damage',
        1.6,
      )
    if (audio && !muted) {
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain()
      if (impactSite.shattered) {
        const breakSound = audio.createBufferSource()
        breakSound.buffer = breakingGlass
        breakSound.playbackRate.value = 0.88 + Math.random() * 0.2
        breakSound.connect(volume)
        breakSound.start()
      }
      filter.frequency.value = heat.noise ? 470 : impactSite.kind === 'Shop interior' ? 610 : 1300
      filter.frequency.exponentialRampToValueAtTime(92, audio.currentTime + 0.4)
      gain.gain.value = Math.min(0.6, Math.max(state.impact * 0.02, heat.noise * 0.56))
      source.buffer = collisionSound
      source.connect(filter)
      filter.connect(gain)
      gain.connect(audio.destination)
      source.start()
    }
    if (navigator.vibrate)
      navigator.vibrate(Math.min(120, Math.round(state.impact * 3 + heat.noise * 90)))
    heat.noise = 0
    impactSite.shattered = false
    state.impact = 0
  }
  render(dt, localHour, rain, state.boost, keys.has('KeyS'), view === 1, state.speed)
  instant.capture(Math.min(150,interval),state.speed,driveSession,
    heat.free && !track.active && !event.active && !rush.active && trip.stage<0 && !report.pending)
  driveProbe?.(player.root.position.x, player.root.position.z, quality.level)
  // In cockpit view the dashboard already shows speed, nitro and damage.
  el('hud').classList.toggle('dashInUse',cockpit.visible && quality.level>0 && cam.aspect>=1.3)
  el('hud').classList.toggle('cinema',quality.cinema && !trip.map)
  el('performance').hidden = !quality.cinema
  meter(now)
  hud(localHour)
  outbreakHud()
  if (chaos.active) {
    el('bounty').textContent = chaos.wanted
      ? 'MOST WANTED / ' + chaos.level + '★'
      : 'CHAOS / ' + chaos.tricks + ' STUNTS'
    if (!heat.capture && !heat.seen && !heat.warning) {
      el('pursuit').textContent = heat.jam
        ? 'Tracking blocked'
        : chaos.lit
          ? 'Searchlight lock'
          : 'Patrols regrouping'
      el('dispatch').textContent = 'SEARCHING'
    }
  }
  if (adrenaline.active) {
    el('bounty').textContent = 'LOCKDOWN  /  ' + heat.level + ' OF 6'
    if (!heat.capture && !heat.seen && !heat.warning) el('pursuit').textContent = 'Patrols searching'
    if (!heat.capture && !heat.seen) el('dispatch').textContent = 'RADAR CLEAR'
  }
  const jobId = route.guide.district
  const job = jobId >= 0 && !(garage.cityJobs & (1 << jobId)) ? cityJobs[jobId] : undefined
  el('cityNav').hidden =
    (!gps.goal && !job && !streetLeague.escape.prize) || !!trip.map || sinking.active || event.active || rush.active || track.active || !heat.free
  el('hud').classList.toggle('navigating', !el('cityNav').hidden)
  if (streetLeague.escape.prize) {
    el('turnHint').textContent = 'Lose police · '+streetLeague.escape.seconds+'s'
    el('nextPlace').textContent = '+'+streetLeague.escape.prize+' CR · Stay grounded'
  } else if (gps.goal) {
    const racing = relay.index >= 0
    el('turnHint').textContent = racing
      ? (relay.index + 1) + '/' + totalGates + ' · ' + Math.ceil(relay.left) + 's · ' +
        (gps.goal.air && gps.remaining < 70 ? 'Fly 68–108 m' : state.flying && !gps.goal.air ? 'Land' : gps.turn)
      : streetLeague.active ? streetLeague.status + ' · ' + gps.turn : gps.turn
    el('nextPlace').textContent = gps.goal.name + ' · ' + gps.remaining + ' m'
  } else if (job) {
    el('turnHint').textContent = job.name
    el('nextPlace').textContent = route.guide.text
  }
  visit.nearby(
    player.root.position,
    !meteor.active && !invasion.active && !hunt.active && !death.active && !raid.active && !lantern.active && !freight.active && !stripRun.active && !trip.map &&
      trip.stage < 0 &&
      heat.free &&
      !heat.level &&
      !heat.mission &&
      !event.active &&
      !rush.active &&
      !report.pending &&
      !sinking.active &&
      !track.active &&
      !state.flying &&
      Math.abs(state.speed) < 0.85 &&
      !stunt.duration,
  )
  league.paint()
  empire.paint()
  market.paint()
  rescue.paint()
  boss.paint()
  takeover.paint()
  el('hud').classList.toggle('impactShot', report.pending && track.active)
  if (report.pending && (report.delay -= delta) <= 0) {
    report.pending = false
    halt()
    el('hud').hidden = false
    showResult()
  }
}
// Some WebViews report only a mouse when an external pointer is paired.
// Honor the same phone detection as the renderer, including in the offline APK.
if (mobile && !matchMedia('(any-pointer: coarse)').matches) {
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue
    for (const rule of Array.from(sheet.cssRules)) {
      if (rule instanceof CSSMediaRule && rule.conditionText.includes('any-pointer'))
        rule.media.mediaText = rule.conditionText.replace(
          /\(any-pointer:\s*coarse\)/g,
          '(min-width: 0px)',
        )
    }
  }
}
const carReady = conceptBody
  ? installCar(player, !mobile && quality.level >= 2)
      .then(rebindCar)
      .catch((error) => {
        console.error('Vehicle import failed', error)
        el('carBody').textContent = 'Car body / Classic (fallback)'
      })
  : Promise.resolve()
prepareDistricts()
  .then(init)
  .then(async () => {
    stage(4, 'Streaming city blocks')
    await carReady
    await prepareFirstView()
  })
  .then(async () => {
    sound()
    if (new URLSearchParams(location.search).get('event') === 'disaster') el('disaster90').click()
    angle = state.yaw
    last = performance.now()
    frame(last)
    stage(8, 'Opening garage')
    await yieldStartup()
    el('load').remove()
    if (!location.search.includes('event=disaster') && !paused && !document.querySelector('dialog[open]'))
      pause()
    life.ready()
  })
  .catch(startupError)
