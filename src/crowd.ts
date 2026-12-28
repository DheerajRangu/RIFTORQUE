import { escapeAlong } from './evacuation'
import { clearCrossing, companions, visit, martPhase, witness } from './kasumi-life'
import { approaching } from './street-response'
import { gantries } from './bay'
import { impactBlood } from './impact-blood'
import { StreetOccupancy } from './road-safety'
import { woven } from './textile'
import { hairstyle, hairMaterial } from './hair'
import { portraitBatch, people } from './complexion'
import { advance, stride as createStride, foot as footOffset, swing, passFurniture, passStation } from './stride'
import { portrait, jacket, frames } from './portrait'
import { canopy, tailoring } from './rainwear'
import { receivesSun } from './lighting'
import { profile, build } from './figure'
import { walker, react, carPath, sweep } from './sidewalk'
import { commute, streetActivity } from './local-life'
import { crossingTime, crossingDirection, evacuationHold } from './signals'
import { inArcade, localTime, rushHour } from './metro-map'
import { lane } from './blocks'
import { mobile } from './mobile'
import { failures } from './collapse'
import { gps } from './city-gps'
import * as T from 'three'
import { glow } from './car'
import { commuters } from './commuters'
import { climate } from './climate'

// Use one extra near-field batch for facial features and tailoring.
export function crowd(scene: T.Scene) {
  const rigs=commuters(scene)
  const streetUsers = new StreetOccupancy()
  const capacity = mobile ? 80 : 144
  function pavement(x:number,z:number){
    return .25*T.MathUtils.smoothstep(Math.min(Math.abs(lane(x)),Math.abs(lane(z))),10.7,11.3)
  }
  const blood=impactBlood(scene,mobile,pavement)
  let bloodEnabled=true
  const mat = new T.MeshStandardMaterial({ roughness: 0.86 })
  const soft = new T.InstancedMesh(
    new T.SphereGeometry(0.5, mobile ? 6 : 9, mobile ? 4 : 7),
    mat,
    capacity * 16,
  )
  const joints = new T.InstancedMesh(
    new T.CylinderGeometry(0.48, 0.37, 1, mobile ? 5 : 8),
    mat,
    capacity * 10,
  )
  const shades=new T.InstancedMesh(canopy(),new T.MeshStandardMaterial({
    roughness:.27,side:T.DoubleSide,vertexColors:true
  }),capacity)
  const rainDistance = new T.InstancedMesh(
    new T.SphereGeometry(.61, 10, 4, 0, Math.PI*2, 0, Math.PI/2).scale(1,.36,1),
    mat, capacity,
  )
  shades.layers.enable(2)
  rainDistance.layers.enable(2)
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: glow, transparent: true, color: 0x000000, depthWrite: false }),
    capacity * 3,
  )
  const accents = new T.InstancedMesh(new T.BoxGeometry(), mat, capacity * 22)
  // A single near-field head mesh shares gaze, jaw and ear motion.
  // One atlas lookup per fragment, with skin tint continuing around the ears.
  const sculpt = build()
  const portraitsNear = portraitBatch(portrait(),capacity)
  const faces = portraitsNear.mesh
  const cloth = new T.MeshStandardMaterial({vertexColors:true,roughness:.89})
  const fabric=woven(true)
  const coats=new T.InstancedMesh(jacket(),fabric,capacity)
  const eyewear=new T.InstancedMesh(frames(),new T.MeshStandardMaterial({
    vertexColors:true,metalness:.54,roughness:.19
  }),capacity)
  const fibres = hairMaterial()
  const caps = [0,1,2].map(style=>new T.InstancedMesh(hairstyle(style),fibres,capacity))
  // Keep the same silhouette beyond the distance where individual features resolve.
  sculpt.add(profile([
    [-.106,.03,.065,.033],[-.067,.065,.083,.016],[-.012,.08,.101,.005],
    [.06,.084,.102],[.12,.052,.069]
  ],12),0xffffff)
  for (const k of [-1,1]) {
    sculpt.box(0x3b2c2a,k*.033,.01,.096,.025,.007,.007)
    sculpt.box(0x53322a,k*.033,.024,.094,.035,.006,.008)
  }
  sculpt.add(new T.SphereGeometry(.012,6,4).scale(.87,1.6,1.4),0xffddcc,0,-.012,.1)
  sculpt.box(0x9d4b42,0,-.052,.098,.033,.007,.008)
  const distantFace = new T.InstancedMesh(sculpt.finish(),cloth,capacity)
  const distantHair = new T.InstancedMesh(profile([
    [-.075,.047,.05,-.059],[.015,.091,.078,-.028],[.064,.095,.108],
    [.104,.084,.102],[.14,.049,.055]
  ],12),mat,capacity)
  // Heel counter, outsole, tongue and laces pivot together during toe-off.
  sculpt.add(profile([[-.051,.059,.129,.005],[-.026,.064,.139,.004],
    [-.004,.062,.132],[.019,.057,.092,-.031],[.055,.053,.062,-.067]],12),0xdedddb)
  sculpt.add(profile([[-.064,.059,.131,.004],[-.048,.066,.142,.005],[-.04,.064,.141,.005]],12),0x807d79)
  for(let j=0;j<4;j++) sculpt.box(0xffffff,0,.033-j*.009,-.007+j*.022,.083,.006,.008)
  const shoes = new T.InstancedMesh(sculpt.finish(),cloth,capacity*2)
  // A lined long coat with overlapping fronts, raised collar, welt
  // pockets and stitched cuffs. All panels share a single instance.
  sculpt.add(profile([[-.223,.257,.237,.044],[-.207,.253,.23,.042],[-.072,.221,.18,.01],
    [.051,.205,.155],[.07,.199,.149],[.101,.206,.155],[.22,.184,.146],
    [.383,.221,.161],[.456,.234,.14],[.499,.198,.117],[.544,.112,.094]],16),0xf7f6f4)
  sculpt.add(profile([[.489,.144,.116],[.545,.133,.105],[.581,.101,.087]],14),0xb0a99c)
  for(const k of [-1,1]){
    sculpt.box(0xc6c6c4,k*.072,.423,.138,.073,.199,.015,k*.48)
    sculpt.box(0x9d9288,k*.162,.46,.089,.114,.014,.046,-k*.21)
    sculpt.box(0xc3c0b8,k*.13,.148,.114,.026,.05,.025,k*.11)
    sculpt.box(0x686768,k*.133,.089,.117,.108,.018,.018,k*.61)
    for(let j=0;j<4;j++) sculpt.add(new T.SphereGeometry(.011,6,4),0x4b4441,k*.046,.282-j*.083,.146)
  }
  const outer = woven(true)
  const shadeCoat=outer.onBeforeCompile
  outer.onBeforeCompile=(shader,renderer)=>{
    shadeCoat.call(outer,shader,renderer)
    shader.vertexShader='attribute float stride;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
       float hem=1.-smoothstep(-.22,-.035,position.y);
       float swing=clamp(position.x*9.,-1.,1.)*stride;
       transformed.z+=hem*(.085*swing+.038*abs(stride));
       transformed.y+=hem*.036*abs(swing);
       float pleat=sin(position.x*47.+position.y*9.+stride*.58);
       transformed.z+=pleat*.009*(1.-smoothstep(.09,.37,position.y));`)
  }
  const longCoats = new T.InstancedMesh(sculpt.finish(),outer,capacity)
  const jacketMark=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
  const coatMark=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
  coats.geometry.setAttribute('wound',jacketMark)
  longCoats.geometry.setAttribute('wound',coatMark)
  const stride = new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  longCoats.geometry.setAttribute('stride',stride)
  // Knuckles and curled fingers, with the thumb on the inward side.
  sculpt.add(profile([[-.033,.023,.026],[-.012,.03,.042],[.025,.031,.037],[.056,.028,.031]],9),0xffffff)
  for(let j=0;j<4;j++) sculpt.add(new T.SphereGeometry(.01,6,4).scale(1,2.35-j*.19,1),
    0xf5dfcf,-.008,-.042,.026-j*.017,.23)
  sculpt.add(new T.SphereGeometry(.013,7,4).scale(1,1.91,1),0xffede4,-.026,.001,.032,-.24,-.39)
  const hands=new T.InstancedMesh(sculpt.finish(),cloth,capacity*2)
  for(const m of [mat,cloth,shades.material]) receivesSun(m)
  const tailored=new T.InstancedMesh(tailoring(),woven(),capacity*8)
  tailored.layers.enable(2)
  let close=false
  // The pockets, seams and closures share one instance per nearby commuter.
  sculpt.add(profile([
    [-.24,.101,.065],[-.209,.169,.105],[-.147,.176,.109],
    [.12,.165,.098],[.198,.126,.075],[.219,.084,.062]
  ]),0x544f48)
  sculpt.add(profile([[-.19,.107,.047],[-.163,.136,.059],[-.029,.13,.049],[-.019,.11,.04]]),
    0x302e2c,0,0,-.092)
  sculpt.box(0xb7b8ac,0,-.046,-.143,.184,.009,.01)
  for(const k of [-1,1]){
    sculpt.box(0x292931,k*.079,.036,-.092,.026,.259,.021)
    sculpt.box(0x9b9381,k*.079,.039,-.105,.04,.026,.014)
    sculpt.box(0x292931,k*.123,.172,.11,.042,.047,.204)
  }
  const packs=new T.InstancedMesh(sculpt.finish(),cloth,capacity)
  packs.layers.enable(2)
  const pools = [eyewear,distantFace,distantHair,packs,rainDistance,tailored,hands,longCoats,...caps, shoes, soft, joints, shades, shadows, accents, faces, coats]
  for(const m of [distantFace,distantHair,hands,longCoats,...caps,shoes,coats,faces,joints,soft]) m.layers.enable(2)
  for (const m of pools) {
    // Select the same instance-colour shader during warmup as on the first
    // close pass. setColorAt allocates the colour buffer lazily.
    if (mobile) m.setColorAt(0, new T.Color())
    m.frustumCulled = false
    scene.add(m)
  }
  const node = new T.Object3D(),
    basis = new T.Object3D(),
    world = new T.Matrix4(),
    color = new T.Color()
  const head = new T.Quaternion(), offset = new T.Vector3()
  const rotation = new T.Euler()
  function item(
    pool: T.InstancedMesh,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
    ry = 0,
  ) {
    node.position.set(x, y, z)
    node.scale.set(w, h, d)
    node.rotation.set(rx, ry, rz)
    node.updateMatrix()
    const k = pool.count++
    pool.setMatrixAt(k, world.multiplyMatrices(basis.matrix, node.matrix))
    pool.setColorAt(k, color.setHex(tint))
  }
  // Physics runs before the camera has settled. Save one pose per head and
  // select its detail once per view, before drawing shadows and reflections.
  const heads=Array.from({length:capacity},()=>({
    face:new T.Matrix4(),hair:new T.Matrix4(),skin:0,locks:0,identity:0,blink:0,style:0
  }))
  let headCount=0
  const headCenter=new T.Vector3()
  const groups=[faces,...caps,distantFace,distantHair]
  function portraits(eye:T.Vector3){
    for(const m of groups) m.count=0
    for(let i=0;i<headCount;i++){
      const h=heads[i]
      const distanceSq=headCenter.setFromMatrixPosition(h.face).distanceToSquared(eye)
      const high=distanceSq<(mobile?12:21)**2
      const detailedHair=distanceSq<(mobile?7:15)**2
      const skinPool=high?faces:distantFace, hairPool=detailedHair?caps[h.style]:distantHair
      if(high) portraitsNear.assign(skinPool.count,h.identity,h.blink)
      skinPool.setMatrixAt(skinPool.count,h.face)
      skinPool.setColorAt(skinPool.count++,color.setHex(h.skin))
      if (!detailedHair && h.style===1) {
        // Extend the back of a bob without adding separate locks at distance.
        world.copy(h.hair).scale(offset.set(1,1.14,1))
        hairPool.setMatrixAt(hairPool.count,world)
      } else hairPool.setMatrixAt(hairPool.count,h.hair)
      hairPool.setColorAt(hairPool.count++,color.setHex(h.locks))
    }
    portraitsNear.upload()
    for(const m of groups){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
  // Each segment ends at the same joint as the next one, including
  // during the rapid switch from a walking swing to a braced landing.
  function limb(
    tint: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    width: number,
  ) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az
    const yz = Math.hypot(dy, dz)
    item(
      close ? tailored : joints,
      tint,
      (ax + bx) / 2,
      (ay + by) / 2,
      (az + bz) / 2,
      width,
      Math.hypot(dx, yz) + 0.032,
      width,
      Math.atan2(-dz, -dy),
      Math.atan2(dx, yz),
    )
  }
  const clothes = [
    0xc79253, 0x536277, 0x903e46, 0x55746b, 0x594f61, 0xb9a388, 0x4d6073, 0x4b5c69, 0x435b81, 0x403d49,
    0xda7657,
  ]
  const cast = [2,1,4,3,5,0,1,2,3,0,5,4,0,3,2,1,4,5,1,3,0,2,5]
  const denim = [0x252c3b, 0x22202b, 0x313f5b, 0x50463e, 0x3b353d]
  const walkers = Array.from({ length: 144 }, walker)
  const strides = walkers.map((_,i)=>createStride(i*.618))
  const path = carPath()
  const progress = new Float64Array(walkers.length)
  const guard = new Float32Array(walkers.length)
  let lastPhase = Infinity
  const glances = new Float32Array(walkers.length)
  const incident={x:0,z:0,age:Infinity}
  function alarm(x:number,z:number){
    if(incident.age<.6)return
    incident.x=x
    incident.z=z
    incident.age=0
  }
  let distance = 0
  const clocks = new Float64Array(64),
    awning = new Float32Array(64)
  function clearInjuries(){
    blood.clear()
    for(const w of walkers)w.injury=w.stainTime=0
    for(const attr of [jacketMark,coatMark]){
      attr.array.fill(0)
      attr.needsUpdate=true
    }
  }
  function setBlood(enabled:boolean){
    bloodEnabled=enabled
    if(!enabled)clearInjuries()
  }
  let wasClosed=false
  function reset() {
    streetUsers.clear()
    clearInjuries()
    for (const w of walkers) Object.assign(w, walker())
    strides.forEach((g,i)=>Object.assign(g,createStride(i*.618)))
    incident.age=Infinity
    distance = 0
    rigs.reset()
    headCount=0
    progress.fill(0)
    guard.fill(0)
    glances.fill(0)
    clocks.fill(0)
    awning.fill(0)
  }
  function update(
    dt: number,
    eye: T.Vector3,
    yaw: number,
    closed: boolean,
    interactive: boolean,
    worldTime = 0,
    camera = eye,
  ) {
    if(closed&&!wasClosed)clearInjuries()
    wasClosed=closed
    streetUsers.clear()
    sweep(path, eye, yaw, dt, interactive)
    let hit = 0
    const wet = climate.precipitation.value
    incident.age+=dt
    distance += dt * (1 + wet * 0.31)
    const danger = [...failures.values()].filter(
      (f) => f.stage < 10 && Math.hypot(f.site.x - eye.x, f.site.z - eye.z) < 145,
    )
    rigs.reset()
    headCount=0
    for (const m of pools) m.count = 0
    const hour = localTime.hour
    const busy = rushHour(hour)
    const crossing = Math.abs(eye.x) < 110 && Math.abs(eye.z) < 110
    if((crossing || !mobile) && interactive && !closed)rigs.begin()
    const station = Math.hypot(eye.x + 320, eye.z + 358) < 140
    const pickupJourney = gps.goal?.name === 'Kasumi Taxi Rank'
    const transferJourney = gps.goal?.name === 'SkyRail Central'
    const promenade = eye.x>565 && eye.x<750 && eye.z>151 && eye.z<635
    const count = !interactive
      ? transferJourney && station
        ? mobile
          ? 20
          : 32
        : pickupJourney && crossing
          ? 1
          : 0
      : station
        ? mobile
          ? 20
          : 32
        : crossing
        ? mobile
          ? 32
          : busy
            ? 80
            : 48
        : promenade ? (mobile ? 14 : 25) : inArcade(eye.x, eye.z)
          ? 14
          : 0
    const phase = crossingTime()
    if (!crossing || closed || phase < lastPhase) progress.fill(0)
    lastPhase = phase
    const unsafeCrossing = danger.some(f => Math.hypot(f.site.x, f.site.z) < 72)
    const junctionAlarm = Math.hypot(incident.x,incident.z) < 32
    for (let i = 0; !closed && i < 64 + count; i++) {
      if (mobile && i < 64 && i % 8 >= 4) continue
      const extra = i >= 64
      const activity = extra ? 'walk' : streetActivity(i, hour, wet)
      const runner = activity === 'jog'
      const linger = activity === 'eat' || activity === 'shelter' || activity === 'shop'
      if (!extra) clocks[i] += dt * (runner ? 2.9 : 1.04 + (i % 7) * 0.077) * (1 + wet * 0.29)
      if (!extra && (hour < 5 || hour >= 23) && i % 3 === 0 && !Number.isFinite(walkers[i].elapsed))
        continue
      const taxiPassenger = extra && crossing && i === 64
      const martVisitor = extra && crossing && hour >= 6 && hour < 23 && (i === 65 || i === 66)
      const pair = crossing && (i===67 || i===68)
      const caller = crossing && i===69
      const crossingHere = extra && crossing && !taxiPassenger && !martVisitor && !pair && !caller
      let phone=false, bag=false, indoors=false, gesture=0, speaking=false
      const stationHere = extra && station
      const strolling = extra && promenade
      const shop = extra && !strolling && !crossing && !stationHere
      if (!extra && inArcade(eye.x, eye.z)) continue
      const horizontal = extra ? crossingHere && i % 4 < 2 : i >= 32
      // The east sidewalk ends at the seawall. Reassign its pedestrians to
      // the shop side of the same road instead of spawning beyond the water.
      const quayside = !extra && !horizontal && Math.round(eye.x / 160) === 4
      const dockWorker = quayside && i % 2 === 1 && eye.z > -455 && eye.z < 160
      const sign = !quayside && i % 2 ? 1 : -1
      const axis = horizontal ? eye.x : eye.z,
        across = horizontal ? eye.z : eye.x
      const w = walkers[i]
      // Alternate pairs cover consecutive 160 m blocks. Recycle the far
      // pair, keeping the closest people in place through intersections.
      const road = strolling ? 660 : crossingHere || martVisitor || pair || caller ? 0 : shop ? -240 : Math.round(across / 160) * 160
      const origin = i % 4 < 2 ? 80 : -80
      const block = strolling ? 383 : crossingHere || martVisitor || pair || caller ? 0 : shop ? 880 : Math.round((axis - origin) / 320) * 320 + origin
      if (w.road !== road || w.block !== block) {
        if (!Number.isFinite(w.elapsed) || Math.hypot(w.x - eye.x, w.z - eye.z) > 90) {
          Object.assign(w, walker())
          strides[i].x = NaN
          guard[i] = progress[i] = 0
          w.block = block
          w.road = road
        }
      }
      let sidewalk = w.road + sign * (12.05 + (i % 3) * 0.88)
      const time = distance * (1.04 + (i % 7) * 0.077)
      const cycle = ((extra ? time : clocks[i]) + i * 34.73) % 264
      let street = w.block - 58 + commute(cycle)
      let waiting = false,
        faceAngle = 0
      if (!extra) {
        const atShop = (cycle >= 116 && cycle < 132) || cycle >= 248
        waiting = atShop && linger
        if (atShop && !linger) clocks[i] += (cycle < 132 ? 132 : 264) - cycle
        awning[i] = T.MathUtils.damp(awning[i], waiting ? 1 : 0, 2.7, dt)
        const garden = w.road === 0 && Math.abs(w.block) === 80 && Math.abs(street) < 68
        const offset = passFurniture(street-w.block, Math.abs(sidewalk-w.road), garden)
        sidewalk = w.road + sign * (offset + (15.34-offset)*awning[i])
      }
      if (!extra && !horizontal && w.road === 0) {
        const pathZ = street + w.along
        sidewalk = sign * passStation(pathZ, Math.abs(sidewalk))
        if (!Number.isFinite(w.elapsed) && Math.abs(pathZ - 18.3) < 2.57)
          w.across = sign * T.MathUtils.clamp(sign*w.across, 11.42 - Math.abs(sidewalk), 12.42 - Math.abs(sidewalk))
      }
      if(strolling){
        const u=(time+i*41.13)%594
        street=235+Math.min(u,594-u)
        sidewalk=u<297?660.52:661.46
        faceAngle=u<297?0:Math.PI
      }
      if (shop) {
        sidewalk = -240 + sign * 3.37
        street = 880 + 61 - Math.abs(122 - ((time + i * 22.7) % 244))
        faceAngle = (time + i * 22.7) % 244 < 122 ? 0 : Math.PI
      }
      let hurrying = false
      if (crossingHere) {
        const diagonal = i % 8 >= 4
        const row = Math.floor((i - 64) / 8)
        const rank = Math.floor(row / 2)
        const flow = (row % 2 ? 1 : -1) * crossingDirection
        const offset = Math.sin(i * 17.37)
        const start = 0.7 + rank * .72 + offset * .31
        const duration = (diagonal ? 16.2 : 14.8) + .55 * Math.cos(i * 5.7)
        const scheduled = T.MathUtils.clamp((phase - start) / duration, 0, 1)
        const reach = 12.95 + rank * .67 + .1 * offset
        const urgent = unsafeCrossing || (junctionAlarm && incident.age > .19 + .047*(i%6) && incident.age < 3)
        const u = progress[i] = clearCrossing(progress[i], scheduled, urgent, dt,
          2 * reach * (diagonal ? Math.SQRT2 : 1), i)
        hurrying = u > scheduled && u < 1
        waiting = u === 0 || u === 1
        // Fan out on the approach and return to the same queue slots.
        // Work in world X/Z for the diagonals so opposing lanes never coincide.
        const moving = T.MathUtils.smoothstep(Math.min(u, 1-u), 0, .12)
        const along = (u * 2 - 1) * reach * flow
        if (diagonal) {
          const laneOffset = (horizontal ? -.29 : .29) + moving * flow * .57
          const x = along - laneOffset, z = (along + laneOffset) * sign
          street = horizontal ? x : z
          sidewalk = horizontal ? z : x
          faceAngle = Math.atan2(flow, sign * flow)
        } else {
          street = along
          sidewalk = sign * (11.57 + .15 * offset + moving * (.42 + flow * .59))
          faceAngle = horizontal ? flow * Math.PI / 2 : flow < 0 ? Math.PI : 0
        }
        if (waiting && u === 1) faceAngle += Math.PI
      }
      if (stationHere) {
        const phase = ((worldTime % 20) + 20) % 20
        const index = i - 64
        const arriving = index % 4 >= 2
        if ((!arriving && phase >= 11) || (arriving && (phase < 11 || phase >= 14))) continue
        const side = index % 2 ? -1 : 1
        const place = Math.floor(index / 2)
        const queueX = -320 + (place - (mobile ? 4.5 : 7.5)) * 4.55
        const queueZ = -358 + side * 4.25
        let targetX = queueX,
          targetZ = queueZ
        waiting = true
        faceAngle = side > 0 ? Math.PI : 0
        if (phase >= 6 && phase < 11 && index % 4 < 2) {
          const progress = T.MathUtils.smoothstep(phase, 6, 10.8)
          targetX = T.MathUtils.lerp(queueX, -320 + (index % 2 ? -18 : 18), progress)
          targetZ = T.MathUtils.lerp(queueZ, -358 + side * 1.78, progress)
          waiting = progress < 0.18
        } else if (phase >= 11 && phase < 14 && index % 4 >= 2) {
          const progress = T.MathUtils.smoothstep(phase, 11, 14)
          targetX = T.MathUtils.lerp(-320 + (index % 2 ? -18 : 18), side < 0 ? -303 : -337, progress)
          targetZ = T.MathUtils.lerp(-358 + side * 1.78, -348, progress)
          waiting = false
        }
        street = targetZ
        sidewalk = targetX
        w.road = -320
        if (!Number.isFinite(w.elapsed)) {
          w.along = 0
          w.across = 0
        }
      }
      if (taxiPassenger) {
        street = 57
        sidewalk = 14
        faceAngle = -Math.PI / 2
        waiting = false
        w.road = 0
        if (!Number.isFinite(w.elapsed)) {
          w.along = 0
          w.across = 0
        }
      }
      if (martVisitor) {
        const v=visit(martPhase(worldTime,i===66))
        sidewalk=v.x
        street=v.z
        faceAngle=v.yaw
        waiting=v.waiting
        bag=v.bag
        indoors=v.indoors
      } else if(pair){
        const v=companions(worldTime,i===68)
        sidewalk=v.x
        street=v.z
        faceAngle=v.yaw
        waiting=v.waiting
        gesture=v.gesture
        speaking=v.speaking
      } else if(caller){
        const t=worldTime%30
        sidewalk=-14.12
        street=t<9?28:t<19?28+(t-9)*.77:35.7-(t-19)*.7
        waiting=t<9
        phone=waiting
        faceAngle=waiting?1.1:t<19?0:Math.PI
      }
      let running = 0,
        lean = 0
      let nearest = 52
      if (quayside) {
        for (const crane of gantries) {
          const gap = street - crane.z
          if (crane.age < 0 || crane.age >= 4 || Math.abs(gap) > 48) continue
          running = Math.sign(gap) || 1
          // Do not direct evacuees into the perpendicular traffic lane.
          if ((street + w.along - w.block) * running > 62) running = 0
        }
      }
      if (!crossingHere && !indoors && !stationHere && !martVisitor && !taxiPassenger) for (const { site } of danger) {
        const d = street - (horizontal ? site.x : site.z)
        const gap = Math.hypot(d, sidewalk - (horizontal ? site.z : site.x))
        if (gap >= nearest) continue
        nearest = gap
        running = Math.sign(d) || 1
      }
      const fleeing = !extra && !indoors && !Number.isFinite(w.elapsed)
        ? escapeAlong(horizontal,street+w.along,sidewalk+w.across,w.block) : 0
      if (fleeing) running = fleeing
      const scrambleRun = hurrying || evacuationHold && crossingHere && !waiting
      const reaction=(!extra || crossing) && !indoors && incident.age<4 && !Number.isFinite(w.elapsed)
        ? witness(incident.age,Math.hypot(w.x-incident.x,w.z-incident.z),i):0
      if(reaction===2 && !running && !crossingHere && !martVisitor && !taxiPassenger){
        const away=street+w.along-(horizontal?incident.x:incident.z)
        const dir=Math.sign(away)||1
        // Keep the escape on the same pavement and out of the junction.
        if ((extra && (street+w.along)*dir>0) || (!extra && (street+w.along-w.block)*dir<62)) running=dir
      }
      const siren = extra || running ? undefined : approaching(
        horizontal ? street : sidewalk, horizontal ? sidewalk : street)
      if (!Number.isFinite(w.elapsed)) {
        if (running) {
          // Stop short of the next traffic lane, even during a long collapse.
          const along = street + w.along
          const room = extra
            ? (along*running > 0 ? 30 : Math.abs(along)-16)
            : 62 - (along-w.block)*running
          const limit = Math.max(0, room)
          w.along = T.MathUtils.clamp(w.along + running * Math.min(limit, dt*(4.85+.24*(i%6))), -30, 30)
        }
        else if (!w.dodge) w.along = T.MathUtils.damp(w.along, 0, 0.27, dt)
        if (!w.dodge) {
          const step = siren ? sign * T.MathUtils.clamp(14.55 - Math.abs(sidewalk - w.road), 0, .93) : 0
          w.across = T.MathUtils.damp(w.across, step, siren ? 4 : 1.07, dt)
        }
        if(!martVisitor) w.across = T.MathUtils.clamp(w.across, -15.8 - sidewalk + w.road, 15.8 - sidewalk + w.road)
      }
      const height = 0.91 + (i % 7) * 0.023
      const strike = react(w, path, dt, horizontal, street, sidewalk, 1.74 * height + 0.2)
      const { x, z, fallen, flinch } = w
      if (!stationHere && !shop && x < 640 &&
        (Math.abs(lane(x)) < 10.5 || Math.abs(lane(z)) < 10.5)) streetUsers.add(x,z)
      if (
        (x > 639 && !strolling) ||
        Math.abs(z) > 1984 ||
        Math.abs(x) > 1984 ||
        (x - eye.x) ** 2 + (z - eye.z) ** 2 + eye.y ** 2 > (mobile ? 85 : 112) ** 2
      )
        continue
      hit = Math.max(hit, strike)
      running = w.dodge || running
      if (running || scrambleRun) lean = 0.14
      waiting &&= !running
      if(reaction || running || flinch || fallen || w.injury){
        phone=speaking=bag=false
        gesture=0
      }
      const startled = reaction && !running && !scrambleRun && !flinch && !fallen && !w.injury
      const reporting = startled && caller && waiting && incident.age > 1.15
      const shielding = startled && incident.age < .79 && Math.hypot(x-incident.x,z-incident.z)<15
      const cover = guard[i] = flinch || fallen || running ? 0 :
        T.MathUtils.damp(guard[i], shielding ? 1 : 0, 13, dt)
      lean += cover * .14
      if (startled && waiting && !crossingHere) faceAngle = Math.atan2(incident.x-x,incident.z-z)
      const eating = !reaction && waiting && activity === 'eat'
      if (runner) lean += 0.09
      const bearing =
        (horizontal ? Math.PI / 2 : 0) + ((running ? running < 0 : cycle > 116) ? Math.PI : 0)
      const target = flinch
        ? w.yaw
        : running
          ? bearing
        : extra || (startled && waiting)
          ? faceAngle
          : waiting
            ? horizontal
              ? sign > 0
                ? 0
                : Math.PI
              : (sign * Math.PI) / 2
            : bearing
      const gait = strides[i], sprint = runner || !!running || scrambleRun
      advance(gait,dt,x,z,height,target,sprint,!!flinch || !!fallen)
      const yaw=gait.yaw, theta=gait.phase*2*Math.PI
      const step = gait.weight*Math.cos(theta)*(1-flinch)+flinch*.44
      basis.scale.setScalar(height)
      const ground=stationHere?13.99:strolling||shop?0:pavement(x,z)
      if(bloodEnabled && strike && w.force>0){
        w.injury=w.force
        w.stainTime=9+w.force*10
        blood.burst(w.impactX, (shop?0:pavement(w.impactX,w.impactZ))+height*1.08, w.impactZ,
          w.vx,w.vz,w.force,shop)
      }
      if(bloodEnabled && w.landed && w.injury>.12){
        // The torso lands ahead of the hip pivot. Do not attach a pool to
        // the moving walker or spawn it a second time during recovery.
        const bx=x+Math.sin(yaw)*height*.45,bz=z+Math.cos(yaw)*height*.45
        blood.burst(bx,(shop?0:pavement(bx,bz))+.13,bz,w.vx,w.vz,w.injury,shop,true)
      }
      basis.position.set(x, ground + 0.014, z)
      basis.rotation.set(0, yaw, 0, 'YXZ')
      basis.updateMatrix()
      item(shadows, 0xffffff, 0, 0.009, 0, 1.42, 1.9, 1, -Math.PI / 2)
      if (!fallen && w.hop < .04 && (x-eye.x)**2+(z-eye.z)**2<32**2)
        for(const foot of [-1,1]) item(shadows,0xffffff,foot*.104,.012,.045+foot*step*.28,.39,.63,1,-Math.PI/2)
      const tilt = fallen * 1.51 + lean * (1 - flinch)
      // Rotate around the hips and keep the body above the pavement.
      const shift = 0.88 * height * Math.sin(tilt)
      basis.position.set(
        x - shift * Math.sin(yaw),
        ground + w.hop + 0.152 * fallen,
        z - shift * Math.cos(yaw),
      )
      const tumble = Number.isFinite(w.elapsed) ? Math.sin(Math.min(1,w.elapsed/(w.landing+.31))*Math.PI)*w.force : 0
      basis.rotation.set(tilt, yaw, flinch * 0.09 + w.side*tumble*.32, 'YXZ')
      basis.updateMatrix()
      const y = 0.921 - gait.weight*Math.cos(2*theta)*(sprint?.033:.020) + (1-gait.weight)*.005*Math.sin(time*2.2),
        shirt = dockWorker ? (i % 4 === 1 ? 0xdc702a : 0xc6b145) : clothes[i % 11],
        identity = cast[i%cast.length],
        face = people[identity].skin,
        pants = denim[i % 5],
        locks = people[identity].hair
      const umbrella = !running && !fleeing && !scrambleRun && !indoors && !stationHere && (!waiting || crossingHere || (!shop && wet > .47)) && !eating && !flinch && !w.cooldown && wet > 0.16 + (i % 6) * 0.052 && i % 7 !== 1
      const cameraDistance = (x-camera.x)**2 + (z-camera.z)**2 + (ground+1.5-camera.y)**2
      const near = cameraDistance < 26**2
      // Compact umbrellas for companions facing one another on the narrow walk.
      const shaft = pair ? .16 : .254
      const radius = pair ? .71 : 1
      close=near
      const long = near && !dockWorker && !runner && (i%4===0 || (wet>.2 && i%3===0))
      const twist = near ? step * (sprint ? .136 : .083) : 0
      let turn = 0
      if (near) {
        const focus = reaction ? incident : (siren ?? eye)
        const dx = focus.x-x, dz = focus.z-z
        const lateral = dx*Math.cos(yaw)-dz*Math.sin(yaw)
        const forward = dx*Math.sin(yaw)+dz*Math.cos(yaw)
        const attention = (1-flinch)*(1-T.MathUtils.smoothstep(dx*dx+dz*dz,36,siren ? 1024 : 256))*
          T.MathUtils.smoothstep(forward,-4,1)
        const scan = crossingHere && waiting
          ? .61*Math.sin(time*1.7+i) : .13*Math.sin(time*1.19+i)
        const target = reaction ? T.MathUtils.clamp(Math.atan2(lateral,forward),-1,1)
          : phone ? -.21 : pair && waiting ? .055*Math.sin(time) : attention*T.MathUtils.clamp(Math.atan2(lateral,forward),-.87,.87)
          + (1-attention)*scan
        turn = glances[i] = T.MathUtils.damp(glances[i],target,6,dt)
      }
      const social=pair || caller || martVisitor
      const reachHand=phone || speaking || bag || reporting || cover>.035
      const handX=reporting?-.145:cover>.035?-.24+.23*cover:phone?-.13:bag?-.26:-.24-gesture*.06
      const handY=y+(reporting?.624:cover>.035?-.077+.62*cover:phone?.347:bag?-.07:.25+gesture*.12)
      const handZ=reporting?.025:cover>.035?.08+.24*cover:phone?.34:bag?.065:.315+gesture*.05
      const nodExtra=phone?.39:speaking?.076*Math.sin(worldTime*6):reaction?.09:0
      const useActor = mobile ? crossing && (crossingHere || social || !extra) : !closed && !dockWorker
      const rigged=useActor && !eating && !fallen && !flinch && !w.injury &&
        cameraDistance < rigs.rangeSquared && rigs.draw(cameraDistance,i,basis,gait.phase,gait.weight,sprint,umbrella,time,y,turn,wet,nodExtra,reachHand,handX,handY,handZ,shaft)
      if(!rigged){
      if (near) {
        if(long) stride.setX(longCoats.count,step)
        const stain=w.injury*T.MathUtils.smoothstep(w.stainTime,0,3)
        if(long) coatMark.setXY(longCoats.count,stain,w.side)
        else jacketMark.setXY(coats.count,stain,w.side)
        // Shoulders counter-rotate against the loaded leg. Keep accessories
        // in the same frame as the torso while the neck tracks the street.
        item(long ? longCoats : coats,shirt,0,y,0,i%3===0?.94:1,1,1,.045,0,twist)
        if (dockWorker) {
          for (const side of [-1,1]) {
            item(accents,0xe2debb,0,y+.21,side*.157,.32,.039,.014)
            item(accents,0xe2debb,side*.106,y+.39,.143,.032,.29,.014)
          }
        }
        const nod = nodExtra+.033+.026*Math.sin(theta)+(waiting?.087*Math.sin(time*1.46):0)
        const roll = .022*Math.sin(theta)+.068*flinch
        const breadth = .928+.023*(i%5)
        const pose=heads[headCount++]
        const blinkPhase=(distance+i*1.318)%(3.05+(i%9)*.236)
        pose.blink=Math.max(flinch,1-T.MathUtils.smoothstep(Math.abs(blinkPhase-.105),.022,.103))
        pose.identity=identity
        pose.style = identity===0 || identity===2 ? 1 : identity===5 || identity===3 ? 2 : 0
        pose.skin=face
        pose.locks=locks
        head.setFromEuler(rotation.set(nod,turn,roll))
        node.position.set(0,y+.705,.063)
        node.scale.set(breadth,1,1)
        node.quaternion.copy(head)
        node.updateMatrix()
        pose.face.multiplyMatrices(basis.matrix,node.matrix)
        pose.hair.copy(pose.face)
        if(i%7===3) item(eyewear,0xffffff,0,y+.705,.063,breadth,1,1,nod,roll,turn)
        item(accents,0x22252b,0,y+.482,-.122,.211,.055,.056)
        if(i%4===2) item(soft,shirt,0,y+.397,-.104,.379,.255,.191)
      } else {
        item(joints, shirt, 0, y + 0.24, 0.014, 0.45, 0.59, 0.285, 0.06)
        item(soft, shirt, 0, y + 0.47, 0.025, 0.497, 0.214, 0.305)
        item(soft, face, 0, y + 0.705, 0.063, 0.186, 0.246, 0.205, 0.09)
      }
      item(soft, pants, 0, y - 0.004, 0, 0.362, 0.227, 0.26)
      if (i % 3 === 2) {
        if(near) item(packs,i%2?0xbcbad4:0xfde2bf,-.18*Math.sin(twist),y+.31,-.18,1,1,1,.1,0,twist)
        else item(soft, 0x35323a, 0, y + 0.31, -0.18, 0.36, 0.472, 0.22, 0.1)
      }
      item(soft, face, 0, y + 0.567, 0.043, 0.124, 0.175, 0.127)
      if (!near) {
      item(soft, locks, 0, y + 0.768, 0.034, 0.215, 0.175, 0.222)
      item(soft, locks, 0, y + 0.703, -0.018, 0.197, i % 3 === 0 ? 0.39 : 0.188, 0.128)
      }

      if ((x - eye.x) ** 2 + (z - eye.z) ** 2 < 34 ** 2) {
        for (const k of [-1, 1]) {
          if (!near) item(accents, 0x292c32, k*.099, y+.172, .13, .069,.014,.012,0,k*.41)
          if(!near) item(
            accents,
            i % 2 ? 0xdcd2c0 : 0x33303a,
            k * 0.057,
            y + 0.492,
            0.138,
            0.059,
            0.128,
            0.031,
            0.04,
            k * 0.45,
          )
          if (i % 3 === 2)
            item(accents, 0x31313a, k * 0.139+.12*twist, y + 0.312, 0.123-k*.14*twist, 0.041, 0.395, 0.034, 0.016, -k * 0.12,twist)
          if (!near && i % 7 === 3) item(accents, 0x212636, k * 0.041, y + 0.712, 0.169, 0.073, 0.048, 0.014)
        }

        if (!near) item(accents, 0x31282a, 0, y + 0.037, 0, 0.355, 0.051, 0.249)
        if (!near) item(accents, 0x978569, 0, y + 0.037, 0.127, 0.064, 0.033, 0.009)
        if (!near) item(accents, 0x443934, 0, y + 0.259, 0.145, 0.012, 0.373, 0.015, 0.06)
        if (!near && i % 7 === 3) item(accents, 0x282028, 0, y + 0.717, 0.171, 0.026, 0.009, 0.011)
      }
      }
      if (umbrella) {
        item(joints, 0x655f5c, 0.159, y + 0.717, shaft, 0.017, 1.054, 0.017)
        item(joints,0x352d28,.159,y+.229,shaft,.033,.173,.033)
        item(
          near ? shades : rainDistance,
          clothes[(i * 7 + 3) % 11],
          0.159,
          y + 1.015,
          shaft,
          radius,
          1,
          radius,
          .048 + wet * .12 * Math.cos(yaw) * Math.sin(.86*time+x*.04),
          .054 * Math.sin(theta * .5) + wet * .1 * Math.sin(yaw+time*.76),
        )
      }
      if(reporting){
        item(accents,0x18212c,handX+.018,handY+.045,handZ,.021,.155,.081,.22)
      }
      if(phone){
        item(accents,0x171e26,handX,handY+.065,handZ,.082,.16,.018,-.47)
        item(accents,0xa5d9ef,handX,handY+.061,handZ-.011,.072,.136,.004,-.47)
      }
      if(bag){
        for(const side of [-1,1])item(accents,0x865d3b,handX,handY-.064,handZ+side*.064,.014,.145,.014)
        item(accents,0xc99b6a,handX,handY-.285,handZ,.176,.32,.29)
        item(accents,0x294d49,handX-.09,handY-.26,handZ,.006,.075,.24)
      }
      if(rigged)continue
      for (const side of [-1, 1]) {
        // The leading side braces first. Let the opposite leg fold out
        // across the pavement instead of bending through the floor.
        const brace = side === (Math.sign(w.side) || 1)
        const settle = w.grounded ? fallen*T.MathUtils.smoothstep(w.elapsed-w.landing,0,.28) : 0
        const s = step * side,
          ankle = footOffset(gait,side) + .14*side*flinch*(1-fallen)-.095*fallen - (.15+side*.088)*tumble,
          recovery = swing(gait,side),
          lift = Math.sin(recovery*Math.PI) * (sprint?.221:.116) * gait.weight + settle*(brace?.035:.17),
          pitch = lift * (3.4 - 5.5 * recovery)
        // Solve a two-link gait in the sagittal plane. The knee bends
        // forward on the recovery stroke while the loaded foot stays planted.
        const hip = y-.042, foot = .105+lift, span = hip-foot
        const leg=side*.103, spread=settle*(brace?.065:.19), heel=leg+side*spread
        const reach = Math.hypot(span,ankle,spread)
        const bend = Math.sqrt(Math.max(.001, .433**2-reach*reach*.25))/reach
        const knee = ankle*.5+span*bend*(1-settle)
        const kneeX = leg+side*(spread*.5+span*bend*settle)
        const joint = (hip+foot)*.5+(ankle*(1-settle)+spread*settle)*bend
        limb(pants,leg,hip,0,kneeX,joint,knee,.172)
        limb(pants,kneeX,joint,knee,heel,foot,ankle,.142)
        if(near) item(shoes,i%4===0 ? 0xdcded9 : 0x343846,heel,.066+lift,ankle+.046,1,1,1,pitch,0,side*settle*.5)
        else item(soft,i%4===0 ? 0xbac0bc : 0x1c1c23,heel,.066+lift,ankle+.046,.134,.113,.288,pitch)
        if(reachHand && side===-1){
          const ey = y + (reporting ? .38 : .19+.24*cover)
          const ez = reporting ? .25 : .075+.21*cover
          limb(shirt,-.207,y+.465,.02,-.28,ey,ez,.136)
          limb(shirt,-.28,ey,ez,handX,handY,handZ,.11)
          item(soft,face,handX,handY,handZ,.09,.112,.086)
          continue
        }
        if (eating && side === 1 && !flinch) {
          const sip = 0.5 + 0.5 * Math.sin(time * 1.35)
          limb(shirt, 0.207, y + 0.465, 0.02, 0.257, y + 0.18, 0.111, 0.136)
          limb(shirt, 0.257, y + 0.18, 0.111, 0.122, y + 0.29 + 0.255 * sip, 0.27, 0.105)
          item(soft, face, 0.12, y + 0.29 + 0.255 * sip, 0.287, 0.102, 0.121, 0.095)
          item(joints, 0xffe9bd, 0.06, y + 0.32 + 0.255 * sip, 0.275, 0.096, 0.142, 0.1)
          continue
        }
        if (flinch > 0) {
          const ex = side * (0.246 + 0.19 * flinch + .064*side*tumble + settle*(brace?.023:-.066))
          const ey = y + 0.18 + 0.12 * flinch + .12*side*tumble + settle*(brace?.21:-.046)
          const ez = -0.128 * s * (1 - fallen) + 0.12 * flinch - 0.035 * fallen
          const hx = side * (0.246 + 0.36 * flinch - settle*(brace?.24:.18))
          const hy = y - 0.077 + 0.3 * flinch + settle*(brace?.49:-.19)
          const hz = ez + 0.087 - 0.11 * s * (1 - fallen) - 0.054 * fallen
          limb(shirt, side * 0.207, y + 0.465, 0.02, ex, ey, ez, 0.136)
          limb(shirt, ex, ey, ez, hx, hy, hz, 0.115)
          if(near) item(hands,face,hx,hy,hz,1,1,1,.15,side*settle*(brace?2.72:.22),side<0?Math.PI:0)
          else item(soft, face, hx, hy, hz, 0.095, 0.126, 0.094)
          continue
        }
        const hold = side === 1 && umbrella,
          elbow = hold ? 0.068 : -0.128 * s
        const wrist = hold ? shaft : elbow+.087-.11*s
        const hx = hold ? .159 : side*.245, hy = y+(hold ? .245 : -.077)
        limb(shirt,side*.204,y+.465,.02-side*.2*twist,side*.25,y+.174,elbow,.141)
        limb(shirt,side*.25,y+.174,elbow,hx,hy,wrist,.117)
        if(near) {
          item(hands,face,hx,hy,wrist,1,1,1,hold?-1.1:-.18*side,0,side<0?Math.PI:0)
          item(soft,shirt,side*.199,y+.445,.022-side*.2*twist,.148,.154,.178)
        } else item(soft,face,hx,hy,wrist,.087,.128,.079)
      }
    }
    if(bloodEnabled&&!closed)blood.tick(dt,wet)
    if(coats.count) jacketMark.needsUpdate=true
    if(longCoats.count) coatMark.needsUpdate=true
    if(longCoats.count) stride.needsUpdate=true
    for (const m of pools) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.visible = m.count > 0
    }
    return hit
  }
  return { alarm, reset, update, portraits, streetUsers, start: path.start, setBlood, get bloodEnabled(){return bloodEnabled} }
}
