import {block,chain,crashSpeed} from './breakline.ts'
import { wreckState,startWreckFrame,endWreckFrame,renderWreck } from './patrol-wreck'
import { followLimit } from './street-response'
import {airPatrol} from './air-patrol'
import {beginShot} from './action-camera'
import { paradise } from './paradise-rules'
import { wantedRun } from './wanted-rules'
import { chaos } from './chaos-state'
import { elevation } from './grades.ts'
import { basin, basinRoads } from './ember'
import { inGorge } from './basin-map'
import { expedition as trip } from './league'
import * as T from 'three'
import { basic, car, glow, canvas, texture } from './car'
import { batch } from './vehicle'
import { trick } from './overdrive'
import { earn } from './garage'
import { adrenaline } from './adrenaline'
import { climate } from './climate'
import { edge } from './blocks'
import { at, nearest, shore } from './geography'

export const airSupport=airPatrol()
import type { PoliceResult } from './crew-chase'
export const heat = {
  crew: false,
  dispatchPoints: 0,
  result: '' as PoliceResult,
  blast:0,
  airLock:false,
  free: true,
  mission: 0,
  jam: 0,
  tactic: '',
  warning: '',
  rolling: false,
  hitTimer: 0,
  bearing: 0,
  closing: 0,
  range: Infinity,
  level: 0,
  points: 0,
  pedestrianHeat: 0,
  incident: 0,
  capture: 0,
  search: 0,
  closest: Infinity,
  cooldown: 0,
  reward: 0,
  active: 0,
  combo: 0,
  comboTime: 0,
  outcome: '',
  banner: 0,
  noise: 0,
  roadblock: 0,
  wrecks: 0,
  seen: false,
  best: 0,
}
try {
  heat.best = Number(localStorage.getItem('neon.city.getaway')) || 0
} catch {}
export const thresholds = [1, 55, 140, 235, 365]
function raiseHeat(points: number) {
  heat.points += points
  heat.level = chaos.active ? chaos.level : thresholds.filter((n) => heat.points >= n).length
  heat.search = 0
  heat.banner = 0
}
export function pedestrianAlert(speed: number) {
  if (!heat.free) return
  const severity = speed > 8 ? 55 : 18
  heat.pedestrianHeat += severity
  heat.incident = 2.2
  raiseHeat(severity)
}
export function crime(points: number, objects = 1) {
  if (
    !heat.free ||
    (paradise.active &&
      (paradise.escort ||
        paradise.titan ||
        paradise.tsunami ||
        paradise.volcano ||
        paradise.blackout ||
        paradise.train ||
        paradise.outbreak))
  )
    return
  heat.combo = heat.comboTime > 0 ? heat.combo + objects : objects
  heat.comboTime = 4
  raiseHeat(points)
  // Civilian collisions escalate the pursuit without padding the payout.
  const eligible = heat.points - heat.pedestrianHeat - heat.dispatchPoints
  heat.reward = Math.round(eligible * 1.5) + thresholds.filter((n) => eligible >= n).length * 45
}
const cube = new T.BoxGeometry()
function policeMark(index: number) {
  const c = canvas(768, 384)
  c.fillStyle = '#172335'

  c.fillStyle = '#172335'

  c.fillStyle = '#cba558'

  c.beginPath()
  c.moveTo(30, 22)
  c.lineTo(124, 22)
  c.lineTo(115, 83)
  c.lineTo(77, 109)
  c.lineTo(39, 83)
  c.fill()
  c.fillStyle = '#162436'
  c.font = 'bold 72px sans-serif'
  c.fillText('★', 45, 83)
  c.font = 'italic 900 109px sans-serif'
  c.fillText('POLICE', 152, 103)
  c.font = 'bold 46px monospace'
  c.fillText('N–0' + (index + 1), 630, 82)
  c.fillStyle = '#182337'
  c.font = 'bold 24px monospace'
  c.fillText('N E O N   C I T Y    /    P A T R O L', 158, 142)
  c.fillStyle='#151e29'
  c.fillRect(0,160,768,224)
  c.fillStyle='#e7edf2'
  c.font='900 75px sans-serif'
  c.textAlign='center'
  c.fillText('POLICE    •    0'+(index+1),384,237)
  c.fillRect(0,264,768,120)
  c.fillStyle='#142133'
  c.font='bold 100px monospace'
  c.fillText('NC   70'+(index+1),384,360)
  const map=texture(c)
  map.anisotropy=4
  return new T.MeshStandardMaterial({map,alphaTest:.42,roughness:.36,emissiveMap:map,emissive:0x484848})
}
const basicLamp = basic('#e7faff')
const aircraft = basic('#45f5ff')
export function responder(index: number, callSign = index + 1) {
  const hunter = index >= 7
  const suv = index >= 3 && !hunter,
    roof = suv ? 1.64 : 1.31
  const { root, body, wheels } = car(
    hunter ? (index === 7 ? '#fe8726' : '#ae56ef') : suv ? '#1d2938' : '#121d2b',
    false,
    suv ? 1 : 2,
    true,
    !hunter,
  )
  const badge = hunter ? null : policeMark(callSign - 1)
  const black = new T.MeshStandardMaterial({ color: '#11161c', roughness: 0.5 })
  function box(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent = body,
  ) {
    const m = new T.Mesh(cube, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  const chrome = new T.MeshStandardMaterial({ color: '#9ba7ad', metalness: 0.48, roughness: 0.34 })
  box(black, 0, roof + 0.087, 0.1, 1.37, 0.045, 0.26)
  box(black, 0, roof + 0.198, 0.1, 1.35, 0.023, 0.24)
  box(black, 0, 0.415, -2.285, 1.16, 0.315, 0.07)
  for (let j = 0; j < 5; j++) box(chrome, 0, 0.295 + j * 0.055, -2.326, 1.03, 0.014, 0.014)
  box(black, 0, 0.37, -2.395, 1.04, 0.055, 0.06)
  box(black, 0, roof + 0.13, 0.48, 0.019, 0.26, 0.019).rotation.x = 0.32
  for (const sign of [-1, 1]) {
    box(black, sign * 0.44, roof + 0.05, 0.1, 0.106, 0.076, 0.19)
    box(black, sign * 0.435, 0.445, -2.36, 0.053, suv ? 0.62 : 0.48, 0.13).rotation.x = 0.11
    box(chrome, sign * 0.705, 0.495, -2.299, 0.45, 0.014, 0.03)
    for (let j = 0; j < 3; j++) box(basicLamp, sign * (0.56 + j * 0.122), 0.55, -2.302, 0.079, 0.054, 0.02)
    box(chrome, sign * 0.984, 0.743, 0.24, 0.054, 0.03, 0.154)
    box(black, sign * 0.838, 0.85, 0.21, 0.053, 0.054, 1.58)
  }
  const wash = new T.Mesh(
    new T.PlaneGeometry(13, 10),
    new T.MeshBasicMaterial({
      map: glow,
      color: '#fb183e',
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  wash.rotation.x = -Math.PI / 2
  wash.position.set(0, 0.042, 0.55)
  root.add(wash)
  const wings = new T.Group()
  wings.visible=false
  root.add(wings)
  if(badge){
    // All markings share a single atlas, including the unit number and plates.
    const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
    function decal(x:number,y:number,z:number,w:number,h:number,yaw:number,top:number,bottom:number){
      const start=xyz.length/3
      for(const j of [0,1])for(const i of [0,1]){
        const u=(i-.5)*w
        xyz.push(x+u*Math.cos(yaw),y+(.5-j)*h,z-u*Math.sin(yaw))
        uv.push(.002+i*.996,1-(j?bottom-2:top+2)/384)
      }
      indices.push(start,start+2,start+1,start+1,start+2,start+3)
    }
    for(const s of [-1,1]){
      decal(s*1.023,.56,.024,1.75,.308,s*Math.PI/2,0,160)
      decal(0,.475,s>0?2.334:-2.465,.54,.138,s>0?0:Math.PI,264,384)
    }
    decal(0,.653,2.335,1.04,.166,0,160,264)
    const sheet=new T.BufferGeometry()
    sheet.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    sheet.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    sheet.setIndex(indices)
    sheet.computeVertexNormals()
    const decalMesh=new T.Mesh(sheet,badge)
    decalMesh.name="patrol-markings"
    root.add(decalMesh)
    box(black,0,.475,2.315,.61,.18,.028)
    box(black,0,.475,-2.44,.61,.175,.035)
    for(const s of [-1,1]){
      // Roof rails, sill trim, window surrounds and equipment housings.
      box(chrome,s*.899,.852,.175,.03,.024,1.94)
      box(black,s*.869,(roof+.82)*.5,.185,.059,roof-.82,.103)
      box(chrome,s*.802,roof-.066,.154,.026,.022,suv?1.56:.91)
      box(black,s*1.015,.518,.17,.017,.59,.012)
      box(chrome,s*1.018,.773,-.11,.026,.034,.176)
      box(chrome,s*1.018,.773,.789,.026,.034,.176)
      box(black,s*.736,.72,2.315,.445,.171,.037)
      for(let j=0;j<5;j++)box(chrome,s*(.55+j*.088),.246,2.307,.046,.06,.023).rotation.z=-s*.54
      for(let j=0;j<6;j++)box(black,s*.555,.832-j*.01,-1.52-j*.054,.222,.013,.028).rotation.x=-.2
      box(black,s*.727,.551,-2.31,.425,.117,.046)
      for(let j=0;j<3;j++)box(basicLamp,s*(.597+j*.123),.564,-2.338,.087,.044,.013)
      box(basicLamp,s*.72,.502,-2.341,.39,.014,.012)
      box(black,s*.672,.282,-2.301,.22,.089,.034)
      box(basicLamp,s*.672,.282,-2.325,.13,.031,.016)
      box(chrome,s*.436,.39,-2.438,.03,.28,.013)
      box(black,s*.493,roof+.049,.28,.174,.078,.35)
    }
  }
  // Tubular push bar, embedded running lamps and fluted grille.
  function rail(m:T.Material,r:number,points:number[][]){
    body.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(
      points.map(v=>new T.Vector3(v[0],v[1],v[2]))),12,r,6,false),m))
  }
  rail(chrome,.024,[[-.94,.409,-2.197],[-.51,.403,-2.401],[0,.412,-2.423],[.51,.403,-2.401],[.94,.409,-2.197]])
  for(let i=-6;i<=6;i++)box(black,i*.067,.431,-2.34,.016,.223,.016)
  for(const s of [-1,1]){
    rail(black,.039,[[s*.52,.204,-2.318],[s*.5,.39,-2.425],[s*.5,.637,-2.406],[s*.43,.664,-2.292]])
    rail(basicLamp,.011,[[s*.538,.619,-2.343],[s*.875,.619,-2.343],[s*.952,.611,-2.223],[s*1.002,.644,-2.065]])
    box(chrome,s*.404,roof+.148,.231,.442,.039,.024)
    box(black,s*.92,.791,-.917,.078,.056,.182)
    box(chrome,s*.934,.784,-.914,.085,.014,.129)
    for(let j=0;j<3;j++){
      const lens=new T.Mesh(new T.TorusGeometry(.038,.006,5,14),chrome)
      lens.position.set(s*(.597+.123*j),.563,-2.35)
      body.add(lens)
    }
    if(suv){
      rail(chrome,.017,[[s*.764,.884,2.095],[s*.726,1.445,1.918],[s*.673,1.576,1.81]])
      box(chrome,s*.669,1.719,.575,.022,.024,1.784)
      box(black,s*.763,1.573,1.847,.103,.063,.202)
    }
  }
  if(suv){
    box(black,0,1.573,1.866,1.56,.072,.186)
    box(chrome,0,1.004,2.024,1.34,.023,.024)
    box(black,0,1.05,2.038,.671,.024,.024).rotation.z=-.085
    box(basic('#ff3321'),0,1.558,1.963,.656,.023,.011)
  }
  const contact=new T.Mesh(new T.PlaneGeometry(4.2,7.9).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:glow,color:0x010209,transparent:true,opacity:.95,depthWrite:false}))
  contact.position.y=.034
  root.add(contact)
  const lamps = [-1, 1].map((s) => {
    box(black, s * 1.69, 0.72, 0.6, 1.84, 0.13, 1, wings).rotation.y = s * -0.36
    box(aircraft, s * 2.46, 0.72, 0.9, 0.13, 0.17, 0.96, wings)
    const lamp = new T.Group(),
      color = hunter ? (index === 7 ? '#ff920d' : '#bd6fff') : s > 0 ? '#166bff' : '#ff1035'
    lamp.position.set(s * 0.35, roof + 0.15, 0.1)
    root.add(lamp)
    const led = basic(color)
    for (let i=-3;i<=3;i++){
      box(led,i*.092,0,0,.082,.072,.236,lamp)
      box(basicLamp,i*.092,0,-.121,.046,.017,.012,lamp)
    }
    box(led, s * 0.006, 0.59 - roof - 0.15, -2.47, 0.126, 0.051, 0.026, lamp)
    box(led, s * 0.21, 0.69 - roof - 0.15, 2.267, 0.17, 0.04, 0.02, lamp)
    const halo = new T.Sprite(
      new T.SpriteMaterial({ map: glow, depthWrite: false, color, blending: T.AdditiveBlending }),
    )
    halo.scale.setScalar(2.25)
    lamp.add(halo)
    return lamp
  })
  root.traverse((m) => {
    if (m instanceof T.Mesh) m.layers.enable(2)
  })
  root.visible = false
  const brakes = basic('#ff3024')
  for(const s of [-1,1]){
    box(brakes,s*.739,.783,2.345,.408,.024,.016)
    for(let j=0;j<4;j++)box(brakes,s*(.596+j*.097),.73,2.345,.059,.052,.013).rotation.z=s*.23
  }
  if (hunter) {
    box(black, 0, 1.29, 1.96, 2.4, 0.11, 0.43)
    for (const s of [-1, 1]) box(black, s * 0.75, 1.08, 1.96, 0.085, 0.45, 0.24)
    root.name = index === 7 ? 'Viper' : 'Spectre'
  }
  for(const lamp of lamps)batch(lamp)
  for (const wheel of wheels) batch(wheel.children[0] as T.Group)
  batch(body)
  return {
    root,
    wreck:wreckState(body,root),
    recover:0,
    passed:false,
    lastAhead:0,
    passYaw:0,
    hunter,
    contact,
    wheels,
    wings,
    lamps,
    wash,
    brakes,
    sense: 0,
    aim: new T.Vector3(),
    pace: 0,
    attack: 0,
    side: 0,
    turn: 0,
    climb: 0,
    sees: false,
    slide: 0,
    velocity: new T.Vector3(),
    dist: 0,
    speed: 0,
    wait: 0,
    active: false,
    plating: 0,
    gap: Infinity,
  }
}
const squad = [...Array.from({ length: 6 }, (_, i) => responder(i)), responder(7), responder(8)]
const barricade = [responder(5, 7), responder(6, 8)]
export const units = [...squad, ...barricade]
export const activeBlock = () => barricade.find(u => u.active)?.root.position
type Unit = (typeof units)[number]
export const escapeSeconds = () => 5 + heat.level * 1.6
export const arrestSeconds = () => 4.5 - Math.min(7, heat.level) * 0.42
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const path: { p: T.Vector3; s: number }[] = []
const dir = new T.Vector3(),
  target = new T.Vector3()
let time = 0,
  travel = 0,
  intercept = 0,
  pitDelay = 0,
  movingNext = false
// A five-star blockade leaves the outside half of the opposite lane open.
export const strip = { root: new T.Group(), ns: true, flat: 0, distance: Infinity }
const stripRed = basic('#ff5035'),
  stripMetal = basic('#afbbc5'),
  stripBase = basic('#141820')
for (let i = 0; i < 12; i++) {
  const segment = new T.Mesh(cube, stripBase)
  segment.position.set(i * 0.5 - 2.75, 0.086, 0)
  segment.scale.set(0.49, 0.14, 0.63)
  strip.root.add(segment)
  const pad = new T.Mesh(cube, stripRed)
  pad.scale.set(0.35, 0.045, 0.58)
  pad.position.set(segment.position.x, 0.166, 0)
  strip.root.add(pad)
  for (const sign of [-1, 1]) {
    const tooth = new T.Mesh(new T.ConeGeometry(0.09, 0.34, 5), stripMetal)
    tooth.position.set(segment.position.x + sign * 0.12, 0.31, sign * 0.12)
    strip.root.add(tooth)
  }
}
batch(strip.root)
strip.root.visible = false
export function resetPolice() {
  chain.reset()
  block.active=false
  startWreckFrame(0)
  endWreckFrame()
  heat.blast=0
  airSupport.reset()
  heat.airLock=false
  strip.root.visible = false
  strip.flat = 0
  strip.distance = Infinity
  Object.assign(heat, {
    crew: false,
    dispatchPoints: 0,
    result: '',
    mission: 0,
    jam: 0,
    tactic: '',
    warning: '',
    rolling: false,
    hitTimer: 0,
    bearing: 0,
    closing: 0,
    range: Infinity,
    level: 0,
    points: 0,
    pedestrianHeat: 0,
    incident: 0,
    capture: 0,
    search: 0,
    closest: Infinity,
    cooldown: 0,
    reward: 0,
    active: 0,
    combo: 0,
    comboTime: 0,
    outcome: '',
    banner: 0,
    noise: 0,
    wrecks: 0,
    seen: false,
  })
  pass.hint = 0
  known = -Infinity
  pitDelay = 0
  movingNext = false
  path.length = travel = heat.roadblock = intercept = 0
  units.forEach((u) => {
    u.root.visible = u.active = false
    if(u.slide>0)u.wreck.restore()
    u.wings.visible=false
    u.passed=false
    u.lastAhead=0
    u.recover = u.attack = u.side = 0
    u.wait = u.speed = u.slide = u.sense = u.climb = u.turn = 0
    u.sees = false
    u.root.rotation.set(0, 0, 0)
    u.gap = Infinity
  })
}
export function disableUnit(u: Unit, origin?: T.Vector3, force=18) {
  if (!u.active) return
  if (chaos.active && u.plating) {
    u.plating = 0
    u.speed *= 0.38
    u.attack = 0
    chaos.notice = 'ARMOUR BROKEN  /  HIT AGAIN'
    chaos.noticeTime = 1.4
    return
  }
  u.active = false
  u.attack = 0
  u.recover=0
  const w=u.wreck
  w.hit(u.root,origin,force)
  if(u.wings.visible)w.ground=elevation(trip.map,u.root.position.x)
  u.slide = Number.isFinite(w.delay)?4:2.6
  u.lamps[0].visible=u.lamps[1].visible=u.wash.visible=false
  u.velocity.set(
    -Math.sin(u.root.rotation.y)*u.speed*.62,
    Math.max(0,w.power-.4)*4,
    -Math.cos(u.root.rotation.y)*u.speed*.62,
  )
  if(origin)u.velocity.addScaledVector(dir.subVectors(u.root.position, origin).setY(0).normalize(),9*w.power)
  u.wait = Math.max(u.slide+.5, 8 - heat.level * .7)
  heat.wrecks++
  crime(22)
}
function finish(busted: boolean, speed: number) {
  const side = Math.sign(heat.bearing) || 1
  const reward = heat.reward+chain.bonus,
    stars = heat.level,
    cd = heat.cooldown,
    wrecks = heat.wrecks
  resetPolice()
  heat.cooldown = cd
  heat.wrecks = wrecks
  heat.banner = 4
  heat.result = busted ? 'busted' : 'escaped'
  heat.outcome = busted ? 'Busted  /  Bonus lost' : reward ? 'Escaped  /  +' + reward + ' CR' : 'Escaped'
  if (!busted) {
    if (stars >= 4 && !trip.map && Math.abs(speed) > 12) beginShot('escape', side)
    trick('Escape', 100 * stars)
    earn(reward)
    if (stars > heat.best) {
      heat.best = stars
      try {
        localStorage.setItem('neon.city.getaway', String(stars))
      } catch {}
    }
  }
}
function sample(s: number, end: T.Vector3, out: T.Vector3) {
  let lo = 0,
    hi = path.length
  while (lo + 1 < hi) {
    const m = (lo + hi) >> 1
    if (path[m].s <= s) lo = m
    else hi = m
  }
  const a = path[lo],
    b = path[lo + 1]
  out
    .copy(a.p)
    .lerp(b?.p ?? end, T.MathUtils.clamp((s - a.s) / Math.max(0.001, (b?.s ?? travel) - a.s), 0, 1))
}
type Sight = (from: T.Vector3, to: T.Vector3) => boolean
type Obstacle = { root: T.Group }
const clamp = T.MathUtils.clamp
const knownPoint = new T.Vector3(),
  probe = new T.Vector3(),
  next = new T.Vector3()
let known = -Infinity,
  knownYaw = 0,
  knownSpeed = 0
function remember(p: T.Vector3, yaw: number, speed: number) {
  knownPoint.copy(p)
  known = travel
  knownYaw = yaw
  knownSpeed = speed
}
// The recorded route supplies waypoints around blind corners. Each cruiser
// steers its own wheelbase, with a separate perception interval and brake limit.
function plan(u: Unit, i: number, level: number, visible: Sight, traffic: Obstacle[]) {
  const r = u.root,
    q = r.position
  const gap = q.distanceTo(knownPoint),
    lost = heat.search > 0.24
  const side = i % 2 ? 1 : -1
  const air = knownPoint.y > 3 || q.y > 2
  const flank = u.hunter || i === 1 || i === 2 || (level === 6 && i === 5)
  const canCut = gap < 78 && visible(q, knownPoint)
  const look = clamp(6 + u.speed * 0.36, 6, 19)
  const remaining = known - u.dist
  const angle = knownYaw + (knownSpeed < 0 ? Math.PI : 0)
  const forward = Math.abs(knownSpeed)
  // One flanker at a time commits to the rear quarter. Its move has
  // a visible wind-up and expires even when the player dodges.
  const rear = (q.x - knownPoint.x) * Math.sin(angle) + (q.z - knownPoint.z) * Math.cos(angle)
  const across = (q.x - knownPoint.x) * Math.cos(angle) - (q.z - knownPoint.z) * Math.sin(angle)
  if (
    block.active || strip.root.visible ||
    air ||
    lost ||
    !u.sees ||
    forward < 10 ||
    Math.cos(angle - r.rotation.y) < 0.84 ||
    gap > 30
  )
    u.attack = 0
  if (
    heat.free &&
    level >= 3 &&
    !strip.root.visible &&
    flank &&
    i !== 7 &&
    !block.active && u.recover<=0 && pitDelay <= 0 &&
    !air &&
    !lost &&
    u.sees &&
    forward > 13 &&
    rear > 3 &&
    rear < 24 &&
    Math.abs(across) < 6 &&
    Math.cos(angle - r.rotation.y) > 0.93
  ) {
    u.side = Math.abs(across) > 1.5 ? Math.sign(across) : side
    u.attack = 3.05
    pitDelay = level >= 5 ? 4.4 : 5.8
  }
  const attack = u.attack > 0,
    commit = attack && u.attack < 1.95 && rear < 5.8
  const pass = flank && !lost && forward > 7 && gap < 32
  const offset = attack
    ? u.side * (commit ? 1.18 : 3.25)
    : flank
      ? side * (pass ? 3.65 : 3.3)
      : i > 2
        ? side * 5.8
        : 0
  // Viper attacks the rear quarter. Spectre races past, then cuts in to box the driver.
  const boxIn = i === 7 && pass && rear < -9 && u.sees && !air && !strip.root.visible
  // Keep the second interceptor behind the player when the lead cuts in.
  const pinch=i===6 && pass && !attack && !air && u.sees && squad[7].active &&
    squad[7].sees && squad[7].gap<24 && !strip.root.visible
  const stand =
    pinch ? 4.9 : i === 7 && pass
      ? boxIn ? -7.5 : -14
      : attack
        ? commit
          ? 1.7
          : 1.85
        : flank
          ? pass
            ? -4
            : 1.7
          : 5.45 + Math.max(0, i - 2) * 4
  const fast = heat.free && level >= 3
  const max = (u.hunter ? 22 : 0) + 26 + level * 7.3 + i * 1.35 + (fast ? (level - 2) * 5 : 0)
  let pace = max
  if (canCut && (remaining < look + 13 || gap < 35 || air || lost || Math.abs(remaining - gap) > 28)) {
    // Split into a rear car and quarter-panel interceptors. On loss of
    // contact sweep past the last sighting, never steer at an unseen driver.
    const lead = lost ? Math.min(40, forward * 0.85 + 8 + i * 5) : -stand
    const lateral = lost ? side * (3.5 + Math.floor(i / 2) * 1.85) : boxIn ? 0 : pinch ? side*1.6 : offset
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    target.copy(knownPoint)
    target.x += cos * lateral - sin * lead
    target.z -= sin * lateral + cos * lead
    if (!visible(knownPoint, target)) {
      target.copy(knownPoint)
      u.attack = 0
    }
    // Lead the moving waypoint to avoid pointing across the street when
    // driving alongside the target. Pace still aims at the actual panel.
    const targetAlong = (q.x - target.x) * sin + (q.z - target.z) * cos
    if (!lost && !air && forward > 6 && gap < 45) {
      const lead = clamp(forward * 0.38, 5, 22)
      probe.set(target.x - sin * lead, target.y, target.z - cos * lead)
      if (visible(target, probe)) target.copy(probe)
    }
    if (lost) pace = Math.min(22, target.distanceTo(q) * 1.7)
    else {
      const along = targetAlong
      pace = clamp(forward + along * 1.36, 0, max)
      if (air) pace = Math.min(pace, Math.hypot(q.x - target.x, q.z - target.z) * 2)
      if (!pass && !attack && gap < 6.2) pace = Math.min(pace, Math.max(0, forward + (gap - 5.25) * 2))
    }
  } else {
    // Advance only through observed route samples. Shorten the lookahead in turns.
    sample(Math.min(known, u.dist + look), knownPoint, target)
    if (!lost && !air && i > 0 && heat.free && level >= 3) {
      const spread = i <= 2 ? 3.25 : 5.45
      probe.set(
        target.x + side * spread * Math.cos(r.rotation.y),
        target.y,
        target.z - side * spread * Math.sin(r.rotation.y),
      )
      if (visible(q, probe)) target.copy(probe)
    }
    if (!visible(q, target)) sample(Math.min(known, u.dist + 4), knownPoint, target)
    if (lost) pace = Math.min(24, pace)
  }
  // Cut the inside of a bend only with visual contact. The outside
  // interceptor keeps a wide line while the lead cruiser closes on the exit.
  if (
    trip.map === 1 &&
    u.sees &&
    !air &&
    !lost &&
    !attack &&
    basin.nearest < (basin.road ? 8 : 13) &&
    gap > 21 &&
    level >= 2
  ) {
    const a = pointAt(basin.index),
      b = pointAt(basin.index + 1)
    const sign = Math.sign(Math.cos(Math.atan2(a.x - b.x, a.z - b.z) - angle))
    const index = basin.index + sign * (i === 0 ? 2 : i < 3 ? 4 : 6)
    const bend = pointAt(index),
      after = pointAt(index + sign)
    const heading = Math.atan2(bend.x - after.x, bend.z - after.z)
    const lane = i === 0 ? 0 : side * (basin.road ? (i < 3 ? 2 : 4) : i < 3 ? 4 : 7)
    probe.set(bend.x + Math.cos(heading) * lane, 0, bend.z - Math.sin(heading) * lane)
    if (visible(q, probe)) {
      target.copy(probe)
      pace = Math.min(max, forward + 10 + gap * 0.24)
      if (i > 0) heat.tactic = 'FLANKING'
    }
  }
  // The lead unit pressures the blocked side. Its partner holds a
  // staggered position behind, leaving the announced exit clear.
  if(block.active && (i===block.lead||i===block.tail) && u.sees && !lost && !air && gap<70){
    const lead=i===block.lead
    const lateral=block.road+block.side*(lead?6.8:2.5)
    const axis=(block.ns?knownPoint.z:knownPoint.x)-block.sign*(lead?14:-5)
    probe.set(block.ns?lateral:axis,q.y,block.ns?axis:lateral)
    if(visible(q,probe)){
      target.copy(probe)
      pace=clamp(forward+(rear-(lead?-4:10))*1.25,0,max)
    }
  }
  // Leave space for traffic and other patrols. Prefer an open passing lane.
  const sin = Math.sin(r.rotation.y),
    cos = Math.cos(r.rotation.y)
  let leftBlocked = false, rightBlocked = false
  let nearest = Infinity,
    avoid = 0
  function check(root: T.Group, police: boolean) {
    if (root === r || !root.visible) return
    const v = root.position
    if (Math.abs(v.y - q.y) > 2.2) return
    const dx = v.x - q.x,
      dz = v.z - q.z
    const along = -dx * sin - dz * cos,
      across = dx * cos - dz * sin
    const extra = trip.map ? 0 : Math.max(0, (root.userData.length ?? 2.4) - 2.4)
    if (!trip.map && along > -7 - extra && along < look + 5 + extra && Math.abs(across) < 6) {
      if (across < -1.7) leftBlocked = true
      if (across > 1.7) rightBlocked = true
    }
    if (along < 0.1 || along - extra > Math.min(nearest, 7 + u.speed * 0.63) || Math.abs(across) > 2.42) return
    nearest = along - extra
    avoid = Math.abs(across) > 0.32 ? -Math.sign(across) : side
    if (along < 7 || police) pace = Math.min(pace, Math.max(0, (along - 4.8) * 2.9))
  }
  for (const car of traffic) check(car.root, false)
  for (const other of units) check(other.root, true)
  if (avoid) {
    let open = false
    for (let attempt = 0; attempt < (trip.map ? 1 : 2); attempt++, avoid *= -1) {
      if (avoid < 0 ? leftBlocked : rightBlocked) continue
      probe.set(q.x - sin * look + cos * avoid * 3.6, q.y, q.z - cos * look - sin * avoid * 3.6)
      if (!visible(q, probe)) continue
      target.copy(probe)
      open = true
      break
    }
    if (!open) {
      const braking = trip.map ? 1.4 : 1.4 - .42 * climate.wetness.value
      pace = Math.min(pace, Math.max(0, (nearest - 5) * braking))
    }
  }
  probe.set(q.x - sin * (3 + u.speed * 0.22), q.y, q.z - cos * (3 + u.speed * 0.22))
  if (!visible(q, probe)) pace = Math.min(pace, 3)
  u.aim.copy(target)
  u.pace = pace
}
function steer(u: Unit, dt: number, level: number, visible: Sight) {
  const r = u.root,
    q = r.position
  const dx = q.x - u.aim.x,
    dz = q.z - u.aim.z
  const delta = Math.atan2(dx, dz) - r.rotation.y
  const angle = Math.atan2(Math.sin(delta), Math.cos(delta))
  const grip = 1 - climate.wetness.value * 0.18
  const lock = Math.min(1.78, (18 * grip) / Math.max(8, u.speed))
  const targetTurn = Math.hypot(dx, dz) < 1 ? 0 : clamp(angle * 3.8, -lock, lock)
  u.turn = T.MathUtils.damp(u.turn, targetTurn, 7, dt)
  const top = u.hunter ? 111 : heat.free && level >= 3 ? 90 : 72
  const goal = Math.min(u.pace, Math.max(5, top / (1 + 5.6 * Math.abs(angle))))
  u.brakes.color.set(goal < u.speed - 2 ? '#ff4931' : '#811126')
  u.speed = clamp(goal, u.speed - 22 * grip * dt, u.speed + (u.hunter ? 24 : 8 + level * 1.55) * dt)
  r.rotation.y += u.turn * dt
  r.rotation.z = T.MathUtils.damp(r.rotation.z, -u.turn * u.speed * 0.004, 6, dt)
  const sin = Math.sin(r.rotation.y),
    cos = Math.cos(r.rotation.y)
  const rise = clamp((u.aim.y - q.y) * 2, -19, 17 + level * 3)
  u.climb = T.MathUtils.damp(u.climb, rise, 4, dt)
  next.set(q.x - sin * u.speed * dt, Math.max(0, q.y + u.climb * dt), q.z - cos * u.speed * dt)
  if (trip.map === 1 && next.y < 0.45 && inGorge(next.x, next.z)) {
    // Grounded units brake at the edge. Air patrols can cross the gorge.
    next.x = q.x
    next.z = q.z
    u.speed = 0
  }
  if (u.speed > 0) {
    probe.set(q.x - sin * 2.5, q.y, q.z - cos * 2.5)
    if (!visible(q, probe)) {
      next.x = q.x
      next.z = q.z
      u.speed = 0
    }
  }
  // Project actual movement onto the pursuit route, without moving the mesh
  // along it. A stopped or blocked patrol cannot skip the corner.
  if (u.dist < known) {
    sample(Math.min(known, u.dist + 3), knownPoint, probe)
    if (probe.distanceTo(next) < 5 + u.speed * 0.19) u.dist = Math.min(known, u.dist + next.distanceTo(q))
  }
  if (Math.abs(next.y - q.y) > 0.002 && !visible(q, probe.set(q.x, q.y + Math.sign(u.climb) * 1.8, q.z))) {
    next.y = q.y
    u.climb = 0
  }
  q.copy(next)
  const floor = elevation(trip.map, q.x)
  q.y = Math.max(q.y, floor)
  u.wings.visible = q.y - floor > 1.45
}
// Canyon police dispatch along the actual racing line. Both road directions
// share one arc-length table. A rolling pair advances in metres, including bends.
const pass = { road: 0, index: 0, sign: 1, side: 1, travel: 0, open: '', hint: 0 }
const steps = basinRoads.map(
  (road) => road.slice(1).reduce((s, p, i) => s + p.distanceTo(road[i]), 0) / (road.length - 1),
)
function pointAt(index: number, id = basin.road) {
  const lane = basinRoads[id]
  return lane[id ? clamp(index, 0, lane.length - 1) : (index + 3600) % 360]
}
// Store the dispatched road on the block, so changing roads cannot
// teleport a moving pair from the highway onto a bridge.
function roadPoint(metres: number, offset: number, q: T.Vector3) {
  const index = pass.index + (pass.sign * metres) / steps[pass.road],
    k = Math.floor(index)
  const a = pointAt(k, pass.road),
    b = pointAt(k + 1, pass.road)
  const yaw = Math.atan2((a.x - b.x) * pass.sign, (a.z - b.z) * pass.sign)
  q.lerpVectors(a, b, index - k)
  q.x += Math.cos(yaw) * offset
  q.z -= Math.sin(yaw) * offset
  return yaw
}
function deployPass(p: T.Vector3, yaw: number, speed: number, level: number) {
  if (basin.nearest > (basin.road ? 8 : 14) || basin.dust > 0.55) return
  const a = pointAt(basin.index),
    b = pointAt(basin.index + 1)
  const facing = Math.cos(Math.atan2(a.x - b.x, a.z - b.z) - yaw)
  if (Math.abs(facing) < 0.86) return
  const remaining = facing > 0 ? basinRoads[basin.road].length - 1 - basin.index : basin.index
  if (basin.road && remaining * steps[basin.road] < clamp(speed * 2.75, 132, 194) + 32) return
  pass.road = basin.road
  pass.index = basin.index
  pass.sign = Math.sign(facing)
  pass.side = Math.sign((p.x - a.x) * Math.cos(yaw) - (p.z - a.z) * Math.sin(yaw)) || 1
  pass.open = pass.side > 0 ? 'LEFT' : 'RIGHT'
  pass.travel = clamp(speed * 2.75, 132, 194)
  pass.hint = 5
  heat.rolling = movingNext || level === 3
  movingNext = !heat.rolling
  intercept = level >= 5 ? 10 : 13
  barricade.forEach((u, i) => {
    u.root.visible = u.active = true
    u.wings.visible = false
    const heading = roadPoint(
      pass.travel + i * (heat.rolling ? 9 : 0),
      pass.side * (pass.road ? 0.35 + i * 4.5 : 1 + i * 5.1),
      u.root.position,
    )
    u.root.rotation.set(0, heading + (heat.rolling ? 0 : Math.PI / 2), 0, 'YXZ')
    u.speed = heat.rolling ? clamp(speed * 0.71, 12, 37) : 0
    u.brakes.color.set('#ff583e')
  })
  if (level >= 5 && !heat.rolling && !pass.road) {
    strip.root.visible = true
    strip.root.rotation.y = roadPoint(pass.travel - 13, -pass.side * 2.3, strip.root.position)
  }
}
function pacePass(u: Unit, i: number, dt: number, p: T.Vector3) {
  const q = u.root.position
  const pace = q.distanceToSquared(p) < 64 ** 2 ? 7 : 20
  u.speed = clamp(pace, u.speed - 13 * dt, u.speed + 5 * dt)
  u.brakes.color.set(pace === 7 ? '#ff512c' : '#811126')
  if (!i) pass.travel += u.speed * dt
  else if (!barricade[0].active) pass.travel += u.speed * dt
  const end = pass.index + (pass.sign * (pass.travel + i * 9)) / steps[pass.road]
  if (pass.road && (end < 1 || end > basinRoads[pass.road].length - 2)) {
    u.active = u.root.visible = false
    return
  }
  const heading = roadPoint(pass.travel + i * 9, pass.side * (pass.road ? 0.35 + i * 4.5 : 1 + i * 5.1), q)
  const delta = heading - u.root.rotation.y
  u.root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 9)
}
// Squad cars are kinematic. Resolve secondary impacts separately, including
// a live cruiser running into a wreck that no longer has a Rapier collider.
function pileups(p:T.Vector3,speed:number){
  for(let i=0;i<units.length;i++){
    const a=units[i]
    if(!a.active&&!a.slide)continue
    for(let j=i+1;j<units.length;j++){
      const b=units[j]
      if((!b.active&&!b.slide)||(!a.active&&!b.active))continue
      const x=a.root.position,y=b.root.position
      if(Math.abs(x.y-y.y)>1.35||x.distanceToSquared(y)>28)continue
      const ra=a.root.rotation.y,rb=b.root.rotation.y
      const vx=(a.active?-Math.sin(ra)*a.speed:a.velocity.x)-(b.active?-Math.sin(rb)*b.speed:b.velocity.x)
      const vz=(a.active?-Math.cos(ra)*a.speed:a.velocity.z)-(b.active?-Math.cos(rb)*b.speed:b.velocity.z)
      const force=crashSpeed(x.x-y.x,x.z-y.z,ra,rb,vx,vz)
      if(force<13)continue
      const before=heat.wrecks
      if(a.active)disableUnit(a,y,force*.82)
      if(b.active)disableUnit(b,x,force*.82)
      if(heat.wrecks>before && x.distanceToSquared(p)<65*65){
        heat.noise=Math.max(heat.noise,.6)
        chain.award('PILEUP',speed)
      }
    }
  }
}
export function pursuit(
  dt: number,
  p: T.Vector3,
  yaw: number,
  speed: number,
  visible: Sight,
  traffic: Obstacle[],
) {
  if ((adrenaline.active && !adrenaline.running) || (chaos.active && !chaos.started)) return false
  time += dt
  heat.banner -= dt
  heat.incident = Math.max(0, heat.incident - dt)
  heat.hitTimer = Math.max(0, heat.hitTimer - dt)
  pitDelay -= dt
  heat.warning = ''
  heat.cooldown = Math.max(0, heat.cooldown - dt)
  heat.comboTime = Math.max(0, heat.comboTime - dt)
  startWreckFrame(dt)
  for (const u of units) if(u.slide>0){
    u.slide=Math.max(0,u.slide-dt)
    const w=u.wreck,q=u.root.position,v=u.velocity
    w.age+=dt
    v.y-=9.81*dt
    next.copy(q).addScaledVector(v,dt)
    if(next.y<=w.ground){
      next.y=w.ground
      v.y=v.y< -1 ? -v.y*.21 : 0
      const brake=Math.max(0,1-(8.5-3*climate.wetness.value)*dt/Math.max(.01,Math.hypot(v.x,v.z)))
      v.x*=brake
      v.z*=brake
    }
    if((v.x||v.z)&&!visible(q,probe.copy(next).addScaledVector(dir.copy(v).setY(0).normalize(),1.8))){
      v.x*=-.18
      v.z*=-.18
      next.x=q.x
      next.z=q.z
    }
    q.copy(next)
    u.root.rotation.y+=dt*w.spin
    w.spin*=Math.exp(-1.55*dt)
    u.root.rotation.z=Math.sin(w.age*13)*w.spin*.095*Math.exp(-2*w.age)
    if(!u.slide){
      u.root.visible=false
      u.root.rotation.z=0
      w.restore()
      continue
    }
    renderWreck(w,u.root,u.slide,reduced.matches)
    if(!w.fired && w.age>=w.delay){
      w.fired=true
      const strength=w.power*Math.max(0,1-q.distanceTo(p)/75)
      heat.blast=Math.max(heat.blast,strength)
      heat.noise=Math.max(heat.noise,strength*.8)
    }
  }
  endWreckFrame()
  if (!heat.free && !heat.mission) return false
  heat.jam = Math.max(0, heat.jam - dt)
  strip.flat = Math.max(0, strip.flat - dt)
  if (chaos.active && chaos.lit && heat.search > 0.3 && !heat.jam) {
    remember(p, yaw, speed)
    heat.search = 0
  }
  if (heat.jam > 0)
    for (const u of units) {
      u.sees = false
      u.attack = 0
    }
  if (!path.length) {
    const bay = p.x > shore && p.y < 2 ? nearest(p.x, p.z) : null
    const sign = bay && Math.cos(bay.angle - yaw) < 0 ? -1 : 1
    for (let d = 144; d >= 2; d -= 2) {
      const q = bay
        ? at(bay.s - d * sign, bay.offset)
        : p.clone().addScaledVector(dir.set(Math.sin(yaw), 0, Math.cos(yaw)), d)
      if (
        Math.max(Math.abs(q.x), Math.abs(q.z)) < edge &&
        !(trip.map === 1 && p.y < 0.45 && inGorge(q.x, q.z)) &&
        (bay || visible(p, q))
      )
        path.push({ p: q, s: -d })
    }
    path.push({ p: p.clone(), s: 0 })
  }
  const last = path.at(-1)!
  travel = last.s + p.distanceTo(last.p)
  if (travel - last.s > 1.7) {
    path.push({ p: p.clone(), s: travel })
    if (path.length > 460) path.splice(0, 70)
  }
  const canyon = trip.map === 1
  const visibility = canyon ? 1 - basin.dust * 0.81 : 1
  const level = chaos.active ? Math.min(6, chaos.level) : heat.mission || heat.level
  chain.step(dt)
  const city=heat.free && !heat.mission && !trip.map && !chaos.active && !paradise.active
  if(block.active && (Math.abs((block.ns?p.x:p.z)-block.road)>12 ||
    block.sign*(block.ns?Math.cos(yaw):Math.sin(yaw))<.5 || !city||heat.jam>0||heat.search>.25||!barricade.some(u=>u.active)))block.active=false
  heat.airLock=false
  if (!city || level<4) airSupport.reset()
  if (!level) return false
  if (!Number.isFinite(known)) remember(p, yaw, speed)
  let spotted = false,
    closest = Infinity
  heat.range = Infinity
  heat.active = 0
  heat.tactic = canyon ? 'CANYON PATROL' : 'PURSUIT'
  const count =
    paradise.active && paradise.cascade
      ? Math.min(8, level + 1 + Math.floor(paradise.tanks / 6))
      : level + (chaos.wanted && chaos.level >= 7 ? (chaos.level === 10 ? 2 : 1) : 0)
  const interceptors=city && level===5
  for (let slot = 0; slot < (interceptors?6:count); slot++) {
    const i=interceptors && slot>=4?slot+2:slot
    const u = squad[i],
      r = u.root,
      q = r.position
    if (!u.active) {
      if ((u.wait -= dt) > 0 || (heat.search > 0 && !heat.mission && (!chaos.active || heat.jam > 0)))
        continue
      u.dist = Math.max(path[0].s, travel - (u.hunter ? 32 + (i - 6) * 20 : 42 + i * 16))
      if (travel - u.dist < 14) continue
      sample(u.dist, p, q)
      // A vertical player trail cannot spawn a grounded unit in midair.
      // Stage on the approach street when an impact was directly below flight.
      if (q.y > 4 && p.y < 1.5 && Math.hypot(q.x - p.x, q.z - p.z) < 14) {
        probe.set(p.x + Math.sin(yaw) * (42 + i * 16), 0, p.z + Math.cos(yaw) * (42 + i * 16))
        if (visible(p, probe)) q.copy(probe)
      }
      if (q.distanceTo(p) < 18 || units.some((o) => o.active && o.root.position.distanceToSquared(q) < 36))
        continue
      sample(u.dist + 3, p, target)
      r.rotation.set(0, Math.atan2(q.x - target.x, q.z - target.z), 0, 'YXZ')
      u.gap = Infinity
      u.passed=false
      u.lastAhead=0
      u.attack = 0
      u.plating = chaos.active && !u.hunter && level >= 6 && i >= 4 ? 1 : 0
      u.speed = Math.max(13 + i * 2, heat.free && level >= 3 ? Math.min(57, Math.abs(speed) * 0.91) : 0)
      u.sense = u.turn = u.climb = 0
      r.visible = u.active = true
    }
    u.recover=Math.max(0,u.recover-dt)
    const attacking=u.attack>0
    u.attack = Math.max(0, u.attack - dt)
    const previous = u.gap
    u.gap = q.distanceTo(p)
    if (u.gap > 370 || (travel - u.dist > 480 && u.gap > 185)) {
      r.visible = u.active = false
      u.wait = 2.5
      continue
    }
    if ((u.sense -= dt) <= 0) {
      u.sense = 0.084 + i * 0.009
      u.sees =
        heat.jam <= 0 &&
        u.gap < visibility * (77 + level * 15) * (1 - 0.26 * climate.conditions.value.w) &&
        visible(q, p)
      if (u.sees) remember(p, yaw, speed)
      plan(u, i, level, visible, traffic)
    }
    // A missed flank carries through the junction. Keep wall and
    // traffic braking, but don't let the cruiser snap back onto its target.
    if(attacking&&!u.attack&&!heat.jam&&!strip.root.visible){
      u.recover=4
      pitDelay=Math.max(pitDelay,3)
    }
    if(u.recover>3.25 && !u.wings.visible){
      u.aim.set(q.x-15*Math.sin(r.rotation.y),q.y,q.z-15*Math.cos(r.rotation.y))
      u.pace=Math.min(u.pace,u.speed)
    }else if(u.recover>0)u.pace=Math.min(u.pace,Math.max(9,Math.abs(speed)*.78))
    const dx=q.x-p.x, dz=q.z-p.z
    const rear=dx*Math.sin(yaw)+dz*Math.cos(yaw)
    const side=dx*Math.cos(yaw)-dz*Math.sin(yaw)
    if(city && !u.passed && u.lastAhead>0 && u.lastAhead<6 && rear>=0 && rear<6 && Math.cos(yaw-u.passYaw)>.97 && Math.abs(side)>2.25 &&
      Math.abs(side)<4.6 && Math.abs(q.y-p.y)<1.4 && u.sees){
      chain.award('CLOSE PASS',speed)
      u.passed=true
    }
    u.lastAhead=-rear
    u.passYaw=yaw
    const following=u.sees && !u.attack && Math.abs(p.y-q.y)<1.5 && Math.cos(r.rotation.y-yaw)>.85 && speed>=0
    if(following){
      u.pace=Math.min(u.pace,followLimit(rear,side,speed,climate.wetness.value))
      // Police are kinematic. Don't let a late brake command drive their
      // collider through a stopped driver between perception updates.
      if(rear>0 && Math.abs(side)<2.15)
        u.speed=Math.min(u.speed,speed+Math.max(0,rear-5.04)/Math.max(dt,.001))
    }
    steer(u, dt, level, visible)
    const red = Math.sin(time * 13 + i) > 0
    u.lamps[0].visible = red
    u.lamps[1].visible = !red
    heat.active++
    if (u.gap < heat.range) {
      heat.range = u.gap
      heat.bearing = Math.atan2(p.x - q.x, p.z - q.z) - yaw
      heat.closing = Number.isFinite(previous) ? clamp((previous - u.gap) / dt, -45, 45) : 0
    }
    if (u.sees) {
      closest = Math.min(closest, u.gap)
      spotted = true
      if (u.attack > 0) heat.warning = 'PIT ' + (u.side > 0 ? 'RIGHT' : 'LEFT')
      if (u.hunter && u.gap < 48) heat.tactic = u.root.name.toUpperCase()
      else if (u.wings.visible) heat.tactic = 'AIR PURSUIT'
      else if ((i === 1 || i === 2) && u.gap < 26) heat.tactic = 'BOX IN'
    }
  }
  // Keep an exit on the far side and never set a blockade behind a blind corner.
  heat.roadblock = 0
  intercept -= dt
  if (
    canyon &&
    trip.stage < 0 &&
    level >= 3 &&
    heat.jam <= 0 &&
    spotted &&
    intercept <= 0 &&
    p.y < 1.5 &&
    speed > 17 &&
    !heat.search &&
    !barricade.some((u) => u.active || u.slide>0) && !squad.some(u=>u.attack>0)
  )
    deployPass(p, yaw, speed, level)
  if (
    !canyon &&
    (!chaos.wanted ||
      (chaos.level >= 5 &&
        wantedRun.course.every((w) => Math.abs(p.z - w.z) > 135) &&
        wantedRun.course.every((w) => Math.abs(p.z - Math.max(116, speed * 2.8+14) - w.z) > 165))) &&
    heat.free &&
    level >= 3 &&
    heat.jam <= 0 &&
    spotted &&
    intercept <= 0 &&
    p.y < 1.5 &&
    speed > 19 &&
    (p.x < 490 || (city && heat.crew && Math.abs(p.x-640)<10 && Math.abs(Math.cos(yaw))>.995)) &&
    !heat.search &&
    !barricade.some((u) => u.active || u.slide>0) && !squad.some(u=>u.attack>0)
  ) {
    const ns = Math.abs(Math.cos(yaw)) > 0.995,
      ew = Math.abs(Math.sin(yaw)) > 0.995
    const road = Math.round((ns ? p.x : p.z) / 160) * 160
    const across = (ns ? p.x : p.z) - road
    const along =
      (ns ? p.z : p.x) - Math.sign(ns ? Math.cos(yaw) : Math.sin(yaw)) * Math.max(116, speed * 2.8+14)
    if ((ns || ew) && Math.abs(across) < 9 && Math.abs(along) < edge - 15 && (ns || along < 625)) {
      const rolling = level === 3 || movingNext
      const nextWall = chaos.wanted ? wantedRun.course[wantedRun.gate] : undefined
      const side = nextWall ? (nextWall.gold < 2 ? 1 : -1) : Math.sign(across) || 1
      const sign=Math.sign(ns?Math.cos(yaw):Math.sin(yaw))
      const exit=road-side*7.6
      const exitPoint=probe.set(ns?exit:along,0,ns?along:exit)
      const clearExit=!city || (visible(p,exitPoint) && !traffic.some(c=>c.root.visible &&
        c.root.position.distanceToSquared(exitPoint)<((c.root.userData.length??2.4)+6)**2))
      const spots = [2.4, 7.2].map((d) =>
        ns ? new T.Vector3(road + d * side, 0, along) : new T.Vector3(along, 0, road + d * side),
      )
      // Check the actual staggered positions before activating either unit.
      if (rolling) spots[1][ns ? 'z' : 'x'] -= 9 * Math.sign(ns ? Math.cos(yaw) : Math.sin(yaw))
      if (
        clearExit && spots.every((q) => {
          const axis = ns ? q.z : q.x
          return Math.abs(axis - Math.round(axis / 160) * 160) >= 16 &&
            Math.abs(axis) < edge - 15 && (ns || axis < 625) &&
            !squad.some(u => u.active && u.root.position.distanceToSquared(q) < 49) &&
            visible(p, q) &&
            !traffic.some(c => c.root.visible &&
              c.root.position.distanceToSquared(q) < ((c.root.userData.length ?? 2.4) + 4.8) ** 2)
        })
      ) {
        if(city){
          const lead=side*sign>0?1:2
          Object.assign(block,{active:true,ns,sign,side,road,axis:along,lead,tail:lead===1?2:1})
          for(const i of [1,2])squad[i].sense=0
        }
        heat.rolling = rolling
        movingNext = !rolling
        intercept = chaos.wanted ? 6 : level >= 5 ? 8 : 12
        if (level >= 5 && !rolling && (!chaos.wanted || chaos.level >= 8)) {
          strip.root.visible = true
          strip.ns = ns
          strip.root.rotation.y = ns ? 0 : Math.PI / 2
          const center = road - side * 1.65
          const before = along + Math.sign(ns ? Math.cos(yaw) : Math.sin(yaw)) * 14
          strip.root.position.set(ns ? center : before, 0, ns ? before : center)
        }
        barricade.forEach((u, i) => {
          u.plating = chaos.active && level >= 6 && !rolling ? 1 : 0
          u.active = u.root.visible = true
          u.wings.visible = false
          u.root.position.copy(spots[i])
          u.speed = rolling ? clamp(speed * 0.83, 17, 49) : 0
          const heading = ns ? (Math.cos(yaw) > 0 ? 0 : Math.PI) : (Math.sign(Math.sin(yaw)) * Math.PI) / 2
          u.root.rotation.set(0, rolling ? heading : ns ? Math.PI / 2 : 0, 0, 'YXZ')
          u.brakes.color.set('#ff4839')
        })
      }
    }
  }
  for (const u of barricade)
    if (u.active) {
      if (canyon && heat.rolling) pacePass(u, u === barricade[0] ? 0 : 1, dt, p)
      else if (heat.rolling) {
        // Staggered rolling roadblock. Brake as the gap closes and
        // leave the opposite half of the street available for a pass.
        const q = u.root.position,
          angle = u.root.rotation.y
        const sin = Math.sin(angle),
          cos = Math.cos(angle)
        const lead = (p.x - q.x) * sin + (p.z - q.z) * cos
        const brake = lead < (city && u===barricade[1]?88:68) && lead > 0
        const pace = brake ? 8 : lead < 0 ? 29 : city ? Math.min(21,Math.abs(speed)*.56) : 21
        u.speed = clamp(pace, u.speed - 15 * dt, u.speed + 6 * dt)
        u.brakes.color.set(brake ? '#ff4839' : '#73152a')
        probe.set(q.x - sin * (3 + u.speed * dt), 0, q.z - cos * (3 + u.speed * dt))
        if (!visible(q, probe) || Math.abs(probe.z) > edge - 5 || probe.x > 630 || probe.x < -edge + 5)
          u.speed = 0
        q.x -= sin * u.speed * dt
        q.z -= cos * u.speed * dt
      }
      u.gap = u.root.position.distanceTo(p)
      if (u.gap > (city?365:240) || intercept < 1) {
        u.root.visible = u.active = false
        continue
      }
      u.lamps[0].visible = Math.sin(time * 13) > 0
      u.lamps[1].visible = !u.lamps[0].visible
      if (u.gap < heat.range) {
        heat.range = u.gap
        heat.bearing = Math.atan2(p.x - u.root.position.x, p.z - u.root.position.z) - yaw
        heat.closing = Math.cos(heat.bearing) * speed
      }
      if (u.gap < 160 * visibility && heat.jam <= 0 && visible(u.root.position, p)) {
        spotted = true
        closest = Math.min(closest, u.gap)
        const q = u.root.position
        if ((p.x - q.x) * Math.sin(yaw) + (p.z - q.z) * Math.cos(yaw) > 0)
          heat.roadblock = Math.min(heat.roadblock || Infinity, Math.round(u.gap))
      }
      heat.active++
    }
  if(city){
    if(block.active){
      // Track the front of the moving pair even if the other unit is wrecked.
      let ahead=-Infinity
      for(const u of barricade)if(u.active){
        const q=u.root.position
        ahead=Math.max(ahead,block.sign*(block.ns?p.z-q.z:p.x-q.x))
      }
      if(ahead< -4 || !spotted){
        const across=(block.ns?p.x:p.z)-block.road
        if(spotted&&Number.isFinite(ahead)&&Math.abs(across)<11&&p.y<1.6&&!strip.flat)
          chain.award('BLOCK EVADED',speed)
        block.active=false
      }else{
        const right=(block.ns?1:-1)*block.sign*block.side<0
        heat.warning=(strip.root.visible?'FAR ':'KEEP ')+(right?'RIGHT':'LEFT')+'  /  '+Math.max(0,Math.round(ahead))+' M'
        heat.tactic=heat.rolling?'ROLLING TRAP':'AMBUSH'
      }
    }
    pileups(p,speed)
    if(!spotted && Number.isFinite(known) && heat.search<1 && heat.search+dt>=1 && !heat.jam)chain.award('LOST SIGHT',speed)
  }
  if (!barricade.some((u) => u.active)) strip.root.visible = false
  strip.distance = strip.root.visible ? p.distanceTo(strip.root.position) : Infinity
  if (strip.root.visible) {
    const dx = p.x - strip.root.position.x,
      dz = p.z - strip.root.position.z
    const cos = Math.cos(strip.root.rotation.y),
      sin = Math.sin(strip.root.rotation.y)
    if (p.y < 0.34 && Math.abs(dx * cos - dz * sin) < 3.96 && Math.abs(dx * sin + dz * cos) < 2.5) {
      strip.root.visible = false
      strip.flat = 4
      heat.noise = 0.71
    }
  }
  if (canyon && barricade.some((u) => u.active)) {
    pass.hint = Math.max(0, pass.hint - dt)
    if (!heat.warning && pass.hint && spotted && heat.roadblock)
      heat.warning = 'FAR ' + pass.open + '  /  ' + (heat.rolling ? 'MOVING' : 'BLOCK')
  }
  if (heat.hitTimer > 0) heat.warning = 'COUNTERSTEER'
  const steady = reduced.matches
  for (const u of units)
    if (u.active) {
      for (const wheel of u.wheels) {
        if (wheel.position.z < 0) wheel.rotation.y = clamp(u.turn * 0.32, -0.43, 0.43)
        wheel.children[0].rotation.x -= (dt * u.speed) / 0.365
      }
      u.contact.visible=!u.wings.visible
      const red = u.lamps[0].visible
      if (steady) u.lamps[0].visible = u.lamps[1].visible = true
      u.wash.visible = !u.wings.visible
      u.wash.position.x = steady ? 0 : red ? -1.66 : 1.66
      u.wash.material.color.set(steady ? '#8840ff' : red ? '#ff1232' : '#164cff')
    }
  if(city && level>=4){
    heat.airLock=airSupport.step(dt,p,yaw,speed,level,spotted,heat.jam>0,visible)
    if(heat.airLock){
      spotted=true
      heat.tactic='AIR LOCK'
      remember(p,yaw,speed)
    }
  }
  heat.seen = spotted
  heat.closest = closest
  heat.search = spotted ? 0 : heat.search + dt
  heat.capture = Math.max(0, heat.capture + dt * (closest < 9 + level && Math.abs(speed) < 6 ? 1 : -1.65))
  if (heat.mission || chaos.active) return false
  if (heat.capture >= arrestSeconds()) {
    finish(true, speed)
    return true
  }
  if (heat.search >= escapeSeconds()) finish(false, speed)
  return false
}

// Triggered by a real contact manifold, never by distance alone.
export function pitContact(u: Unit, p: T.Vector3, yaw: number) {
  if (!heat.free || !u.active || u.attack <= 0 || u.attack >= 1.95 || heat.jam || heat.hitTimer > 0) return 0
  const dx = u.root.position.x - p.x,
    dz = u.root.position.z - p.z
  const aft = dx * Math.sin(yaw) + dz * Math.cos(yaw)
  const across = dx * Math.cos(yaw) - dz * Math.sin(yaw)
  if (aft < 1 || aft > 4.8 || across * u.side < 1.25) return 0
  u.attack = 0
  u.speed *= 0.78
  heat.hitTimer = 1.25
  heat.noise = 0.54
  return -u.side * (1.55 + heat.level * 0.17)
}
export function hotStart() {
  crime(thresholds[4], 0)
  movingNext = true
}

// Dispatch directly so starting an event doesn't count as smashing objects.
export function crewDispatch(stars: 3 | 4 | 5) {
  if (!heat.free || heat.mission || trip.map) return
  heat.crew = true
  heat.result = ''
  const added = Math.max(0, thresholds[stars - 1] - heat.points)
  heat.dispatchPoints += added
  raiseHeat(added)
  intercept = 0
  movingNext = stars === 3
}
