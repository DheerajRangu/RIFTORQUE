import {burnout} from './burnout'
import { drivetrain } from './tachometer'
import { fitMirror } from './rear-view'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvas, texture } from './car'

export function cabin() {
  const cockpit = new T.Group(),
    wheel = new T.Group()
  // Clear the accelerator and Pulse button in the touch HUD.
  const touch=matchMedia('(pointer: coarse)').matches
  const panelX=touch?.52:.577, panelY=touch?-.14:-.212
  cockpit.add(wheel)
  fitMirror(cockpit)
  wheel.position.set(0, -0.226, -0.49)
  wheel.rotation.x = -0.17
  const leather = new T.MeshStandardMaterial({ color: 0x292832, roughness: 0.69 })
  // Local-space grain stays fixed to the wheel as it turns. Fade out the
  // weave below a pixel rather than letting the thread pattern shimmer.
  const textile = new T.MeshStandardMaterial({ color: 0x323a41, roughness: .84 })
  for (const m of [leather, textile]) {
    m.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 trimPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\ntrimPoint=position;')
      shader.fragmentShader = 'varying vec3 trimPoint;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>', `#include <color_fragment>
        vec2 weave=vec2(trimPoint.x+trimPoint.z*.84,trimPoint.y-trimPoint.z*.73)*300.;
        vec2 tile=floor(weave);
        float thread=fract(52.982*fract(dot(tile,vec2(.06711,.00583))));
        float detail=1.-smoothstep(.37,1.4,length(fwidth(weave)));
        diffuseColor.rgb*=1.+detail*(thread-.5)*.57;
        `)
    }
  }
  const seam = new T.MeshStandardMaterial({color:0xc4521e,roughness:.54})
  const alloy = new T.MeshStandardMaterial({ color: 0xaab6c2, metalness: 0.76, roughness: 0.31 })
  const recess = new T.MeshBasicMaterial({ color: 0x05070c })
  const accent = new T.MeshBasicMaterial({ color: 0xff8036 })
  const strip = new T.MeshBasicMaterial({ color: 0x86d6ee })
  // Batch the stationary trim and rotating wheel separately.
  for (const group of [cockpit, wheel]) {
    const batches = new Map<T.Material, T.BufferGeometry[]>()
    function add(m: T.Material, g: T.BufferGeometry, x = 0, y = 0, z = 0, a = 0) {
      if (!batches.has(m)) batches.set(m, [])
      batches.get(m)!.push((g.index ? g.toNonIndexed() : g).rotateZ(a).translate(x, y, z))
    }
    function box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
      add(m, new RoundedBoxGeometry(w, h, d, 1, Math.min(0.017, h * 0.23, w * 0.23, d * 0.3)), x, y, z, a)
    }
    if (group === cockpit) {
      // Passenger-side display and its recessed aluminium surround.
      if(touch) box(leather,panelX,-.192,-.68,.25,.064,.06)
      box(alloy,panelX,panelY,-.656,.308,.117,.026)
      box(recess,panelX,panelY,-.642,.302,.111,.012)
      // Recessed defroster slots, machined turbine vents and binnacle brim.
      box(textile,0,-.194,-.814,2.14,.052,.245)
      box(leather,0,-.112,-.707,.427,.021,.128)
      for (const side of [-1,1]) {
        const x=side*.353
        box(recess,side*.47,-.167,-.818,.41,.006,.053)
        for(let j=-7;j<=7;j++) box(leather,side*.47+j*.026,-.164,-.818,.005,.004,.052)
        add(alloy,new T.TorusGeometry(.054,.004,8,40),x,-.228,-.655)
        add(recess,new T.CircleGeometry(.052,40),x,-.228,-.657)
        for(let j=0;j<12;j++){
          const t=j*Math.PI/6
          box(textile,x+.031*Math.cos(t),-.228+.031*Math.sin(t),-.651,.044,.007,.01,t+.35)
        }
        add(alloy,new T.CircleGeometry(.013,20),x,-.228,-.642)
        box(recess,x,-.228,-.64,.018,.005,.003)
        for(let j=-1;j<=1;j++) box(textile,side*.273+j*.015,-.215,-.655,.009,.041,.02,.09)
      }
      box(leather, 0, -0.39, -0.81, 2.2, 0.36, 0.29)
      box(recess, 0, -0.237, -0.697, 0.42, 0.266, 0.089)
      box(alloy, 0, -0.187, -0.653, 0.363, 0.15, 0.026)
      box(recess, 0, -0.184, -0.645, 0.357, 0.145, 0.025)
      for (const s of [-1, 1]) {
        box(alloy, s * 0.107, -0.192, -0.525, 0.032, 0.106, 0.012, -s * 0.21)
        box(leather, s * 0.896, 0.1, -0.94, 0.079, 1.55, 0.12, s * 0.39)
        box(alloy, s * 0.851, 0.1, -0.938, 0.006, 1.55, 0.038, s * 0.39)
        box(leather, s * 0.57, -0.326, -0.68, 0.8, 0.172, 0.09, s * 0.07)
        box(alloy, s * 0.569, -0.271, -0.629, 0.786, 0.01, 0.018, s * 0.07)
        box(strip, s * 0.569, -0.28, -0.626, 0.786, 0.003, 0.008, s * 0.07)
        box(recess, s * 0.431, -0.346, -0.612, 0.342, 0.105, 0.051, s * 0.07)
        for (let j = -2; j <= 2; j++)
          box(alloy, s * 0.431, -0.346 + j * 0.015, -0.586, 0.309, 0.003, 0.012, s * 0.07)
        for (let j = 0; j < (s>0?16:36); j++)
          box(
            accent,
            s * (0.202 + j * 0.012),
            -0.258 + j * 0.00084,
            -0.633,
            0.006,
            0.0016,
            0.003,
            s * 0.07,
          )
      }
    } else {
      // Palm, curved fingers, padded knuckles, thumb and cuff are part of
      // the rotating batch. They stay registered with the rim at full lock.
      for (const side of [-1,1]) {
        function pad(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,a=0) {
          add(m,new T.SphereGeometry(1,12,9).scale(w,h,d),side*x,y,z,side*a)
        }
        pad(textile,.179,-.048,.042,.042,.093,.038,.41)
        pad(leather,.155,.011,.018,.046,.065,.035,.28)
        pad(textile,.159,.012,.043,.037,.049,.013,.28)
        for(let j=0;j<4;j++){
          const y=.059-j*.024,x=Math.sqrt(.15*.15-y*y)
          pad(leather,x+.008,y,-.008,.038,.014,.022,.2)
          pad(textile,x+.022,y,.015,.02,.014,.024,.23)
          pad(recess,x+.021,y,.037,.016,.009,.005,.23)
        }
        pad(leather,.127,.026,.021,.018,.043,.018,.51)
        pad(textile,.122,.04,.032,.014,.025,.009,.51)
        for(let i=0;i<3;i++) box(seam,side*(.151+i*.009),.01-i*.003,.056,.004,.023,.002,-side*.49)
        box(leather,side*.178,-.053,.049,.086,.028,.069,side*.39)
        box(seam,side*.178,-.052,.084,.076,.004,.003,side*.39)
      }
      for(let j=0;j<66;j++){
        const a=(j+.5)*Math.PI/33
        add(seam,new T.BoxGeometry(.002,.008,.002),.141*Math.cos(a),.141*Math.sin(a),.016,a-.32)
      }
      for(const side of [-1,1]){
        box(alloy,side*.099,.047,-.026,.026,.089,.008,-side*.33)
        box(strip,side*.105,.065,-.021,.014,.003,.002)
        if(side>0) box(strip,.105,.065,-.021,.003,.014,.002)
      }
      add(leather, new T.TorusGeometry(0.15, 0.018, 12, 64))
      add(accent, new T.TorusGeometry(0.15, 0.0186, 12, 4, 0.094), 0, 0, 0, Math.PI / 2 - 0.047)
      add(alloy, new T.TorusGeometry(0.134, 0.002, 6, 60), 0, 0, 0.01)
      for (const s of [-1, 1]) {
        box(alloy, s * 0.091, -0.009, 0, 0.126, 0.047, 0.019, -s * 0.12)
        box(leather, s * 0.091, -0.006, 0.011, 0.104, 0.04, 0.019, -s * 0.12)
        for (let j = 0; j < 3; j++)
          box(
            j === 2 ? accent : alloy,
            s * (0.07 + j * 0.018),
            -0.003 - j * 0.002,
            0.022,
            0.011,
            0.008,
            0.004,
          )
        box(accent, s * 0.008, 0, 0.043, 0.005, 0.027, 0.003, -s * 0.55)
      }
      box(alloy, 0, -0.004, 0.014, 0.122, 0.088, 0.03)
      box(leather, 0, -0.004, 0.025, 0.115, 0.081, 0.032)
    }
    for (const [material, parts] of batches) group.add(new T.Mesh(mergeGeometries(parts), material))
  }
  // Keep the elbows below the dash while each wrist tracks the rotating grip.
  const sleeve = new T.CylinderGeometry(.042,.061,1,16)
  const arms = [-1,1].map(side => {
    const mesh = new T.Mesh(sleeve, textile)
    cockpit.add(mesh)
    return { side, mesh, elbow: new T.Vector3(side*.27,-.38,-.2) }
  })
  const wrist = new T.Vector3(), axis = new T.Vector3(0,1,0)
  const d = canvas(512, 180),
    map = texture(d)
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const screen = new T.Mesh(new T.PlaneGeometry(0.328, 0.119), new T.MeshBasicMaterial({ map }))
  screen.position.set(0, -0.181, -0.631)
  cockpit.add(screen)
  const info=canvas(512,176), infoMap=texture(info)
  const panel=new T.Mesh(new T.PlaneGeometry(.292,.1),new T.MeshBasicMaterial({map:infoMap}))
  panel.position.set(panelX,panelY,-.635)
  cockpit.add(panel)
  let lastInfo='', last = ''
  function instruments(speed: number, fuel: number, damage: number, boost: boolean, flying = false, hour=0, rain=0, flatMask=0) {
    const minutes=Math.floor(hour*60+1e-9)%1440
    const intensity=Math.round(T.MathUtils.clamp(rain,0,1)*12)
    const status=[minutes,intensity,flatMask].join('/')
    if(lastInfo!==status){
      lastInfo=status
      info.fillStyle='#091520'
      info.fillRect(0,0,512,176)
      info.fillStyle='#f2f9ff'
      info.font='bold 74px monospace'
      info.fillText(String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0'),22,83)
      info.font='bold 26px sans-serif'
      info.fillStyle='#96c4da'
      info.fillText('RAIN',24,141)
      for(let i=0;i<12;i++){
        info.fillStyle=i<intensity?'#55dcff':'#254157'
        info.fillRect(105+i*15,120,10,21)
      }
      info.fillStyle=flatMask?'#ff9040':'#acccde'
      info.fillText(flatMask?'LOW PSI':'TYRES',349,48)
      info.fillRect(391,77,6,64)
      for(let i=0;i<4;i++){
        const y=68+i%2*51
        info.fillStyle='#acccde'
        info.fillRect(358,y+10,74,5)
        info.fillStyle=flatMask&(1<<i)?'#ff722c':'#69e5cd'
        info.fillRect(i<2?336:431,y,22,31)
      }
      infoMap.needsUpdate=true
    }
    for (const {side,mesh,elbow} of arms) {
      wrist.set(side*.178,-.053,.055).applyQuaternion(wheel.quaternion).add(wheel.position)
      mesh.position.lerpVectors(elbow,wrist,.5)
      mesh.scale.y = wrist.sub(elbow).length()
      mesh.quaternion.setFromUnitVectors(axis,wrist.normalize())
    }
    const km = Math.round(Math.abs(speed) * 3.6),
      { gear, rpm } = drivetrain(km, speed < 0, flying,burnout.spin)
    const key = [km, gear, Math.round(fuel), Math.round(damage), boost].join('/')
    if (key === last) return
    last = key
    const gradient = d.createLinearGradient(0, 0, 0, 180)
    gradient.addColorStop(0, '#19354a')
    gradient.addColorStop(1, '#020409')
    d.fillStyle = gradient
    d.fillRect(0, 0, 512, 180)
    d.textAlign = 'center'
    d.font = 'italic 900 96px sans-serif'
    d.fillStyle = boost ? '#77ffff' : 'white'
    d.fillText(String(km), 256, 109)
    d.font = 'bold 21px sans-serif'
    d.fillText('KM/H', 256, 138)
    d.font = 'bold 17px sans-serif'
    d.fillStyle='#c3d0d8'
    d.fillText('N2O',126,60)
    d.fillText(Math.round(fuel)+'%',126,135)
    d.fillText('HULL',381,60)
    if(damage>70) d.fillStyle='#ff754d'
    d.fillText(Math.max(0,100-Math.round(damage))+'%',381,105)
    d.fillStyle='#c3d0d8'
    d.font = 'bold 36px sans-serif'
    d.fillStyle = '#ffba54'
    d.fillText(gear, 148, 103)
    d.font = 'bold 20px monospace'
    d.fillStyle = '#cde7f2'
    d.fillText(flying ? 'FLIGHT' : rpm + ' RPM',256,164)
    // Shift lights follow each ratio instead of accumulating with road speed.
    for (let i = 0; i < 36; i++) {
      d.fillStyle = i < rpm * 36 / 8000 ? (i >= 30 ? '#ff5636' : i >= 25 ? '#ffc051' : '#83efff') : '#364555'
      d.fillRect(58 + i * 11, 25, 8, 12)
    }
    for (const [x, value, color] of [
      [91, fuel, '#68edff'],
      [421, 100 - damage, '#ff9951'],
    ] as const) {
      for (let i = 0; i < 10; i++) {
        d.fillStyle = i < value / 10 ? color : '#263648'
        d.fillRect(x - 16, 148 - 9 * i, 32, 6)
      }
    }
    map.needsUpdate = true
  }
  return { cockpit, wheel, instruments }
}
