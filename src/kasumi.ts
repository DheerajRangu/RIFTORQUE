import { paperLights } from './kasumi-frontage'
import { towerInteriors, furnishedFloor, roomDepth } from './kasumi-interiors'
import { stationGlazing } from './kasumi-offices'
import { kasumiCorners } from './kasumi-corners'
import { market, expressX } from './kasumi-market'
import { failures } from './collapse'
import { lotId, railId, railZ, stationTerrace } from './blocks'
import { kerbside } from './kerbside'
import { receivesSun } from './lighting'
import { planter } from './greenery'
import { ruins, destruction } from './demolition'
import * as T from 'three'
import { basic, canvas, texture } from './car'
import { climate } from './climate'
import { batch } from './vehicle'

// The track crosses the avenue between the two station towers.
export function kasumi(scene: T.Scene) {
  const district = new T.Group()
  scene.add(district)
  const marketStep = market(district, scene)
  const cornerStep = kasumiCorners(district)
  const brass = new T.MeshStandardMaterial({ color: 0xba8351, metalness: 0.68, roughness: 0.26 })
  const basalt = new T.MeshStandardMaterial({ color: 0x21313d, metalness: 0.38, roughness: 0.33 })
  const silver = new T.MeshStandardMaterial({ color: 0xbccbd6, metalness: 0.58, roughness: 0.25 })
  const glass = new T.MeshPhysicalMaterial({
    color: 0x244856,
    metalness: 0.64,
    roughness: 0.14,
    clearcoat: 0.94,
  })
  const offices = stationGlazing(glass)
  for (const mat of [silver, basalt, brass]) receivesSun(mat)
  const shrubs = new T.MeshStandardMaterial({ color: 0x446044, roughness: 0.91 })
  const leaves = new T.IcosahedronGeometry(1, 1)
  const hedges = planter()
  const gold = basic('#ffc270'),
    ivory = basic('#fff2cd'),
    teal = basic('#43e5ec'),
    ruby = basic('#fe4324')
  const box = new T.BoxGeometry()
  const frame = new T.Group()
  district.add(frame)
  const towers = new Map<number, T.Group>()
  const interiors = new Map<number, ReturnType<typeof towerInteriors>>()
  const towerLights = new Map<number, T.PointLight>()
  let owner = frame
  function put(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    parent = owner,
  ) {
    const m = new T.Mesh(box, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.rotation.z = rz
    parent.add(m)
    return m
  }
  // Stepped crowns, gilded vertical ribs and recessed office glazing.
  for (const s of [-1, 1]) {
    const x = s * 38,
      h = s < 0 ? 122 : 90
    owner = new T.Group()
    towers.set(x, owner)
    district.add(owner)
    // The station sits above a double-height atrium and two retail wings.
    put(basalt, x, 11.75, railZ, 38, 4.5, 38)
    put(brass, x, 9.53, railZ, 38.2, 0.15, 38.2)
    // A recessed unitized curtain wall replaces the south side of the podium.
    // The east side folds at the spandrels. West bays open into hotel loggias.
    const curtain=new T.Group()
    owner.add(curtain)
    const clear=glass.clone()
    clear.transparent=true
    clear.opacity=.32
    clear.depthWrite=false
    clear.color.set(0x6695a6)
    for (let y = 14; y < h; y += 4) {
      const inset = y > h - 21 ? 3 : y > h - 37 ? 1.55 : 0
      const width = 36 - inset * 2
      // Cut a real recess on the avenue side. Keep the other three walls
      // continuous, including the returns at either end of the cut.
      const cut = furnishedFloor(y) ? roomDepth : 0
      const recess=y<=42 ? 3.2 : 0
      put(offices, x + (s * cut) / 2, y + 2, railZ-recess/2, width - cut, 3.95, width-recess)
      if(recess){
        const face=railZ+width/2
        const count=s<0?9:12
        const pitch=width/count
        for(let i=0;i<count;i++){
          const cx=x-width/2+(i+.5)*pitch
          const gallery=s<0&&(i+Math.floor(y/4))%4===1
          const fold=s>0?(i%2?-.14:.14):0
          const paneZ=face-(gallery?1.34:.34)
          put(clear,cx,y+2.24,paneZ,pitch/Math.cos(fold)-.045,3.39,.05,0,curtain).rotation.y=fold
          put(s<0?brass:silver,cx-pitch/2,y+2.2,face-1.5,.118,3.6,3.42,0,curtain)
          put(basalt,cx,y+3.86,face-1.56,pitch,.2,3.22,0,curtain)
          if(gallery){
            put(brass,cx,y+1.71,face-.12,pitch,.07,.08,0,curtain)
            for(let j=-4;j<=4;j++)put(basalt,cx+j*.43,y+1.2,face-.12,.041,1.07,.053,0,curtain)
          }
          if((i*7+y)%5<3){
            put(s<0?gold:ivory,cx,y+3.72,face-2.13,pitch*.59,.055,.18,0,curtain)
            put(s<0?brass:basalt,cx,y+1.34,face-2.42,pitch*.72,.12,.77,0,curtain)
            put(basalt,cx+.27,y+1.71,face-2.36,.92,.62,.079,0,curtain)
            put(silver,cx-.43,y+1,face-2.46,.11,.67,.43,0,curtain)
          }
        }
        put(silver,x+width/2,y+2,face-1.5,.15,4,3.42,0,curtain)
      }
      if (cut)
        for (const end of [-1, 1])
          put(offices, x - (s * (width - cut)) / 2, y + 2, railZ + end * 17, cut, 3.95, 2)
      put(brass, x, y, railZ, width + 0.28, 0.18, width + 0.28)
      put(basalt, x, y + 0.36, railZ, width + 0.16, 0.64, width + 0.16)
      // Shadow boxes and setback ventilation grilles on mechanical storeys.
      if ((y-14)%16===0) {
        for(let k=0;k<4;k++){
          put(silver,x,y+.13+k*.137,railZ+width*.5+.121,width-.22,.039,.13)
          put(silver,x-s*(width*.5+.121),y+.13+k*.137,railZ,.13,.039,width-.22)
        }
      }
      if (y === h - 24 || y === h - 40 || y === h - 4) {
        put(brass, x, y + 3.76, railZ, width + 1.45, 0.8, width + 1.45)
        put(gold, x, y + 3.9, railZ, width + 1.48, 0.13, width + 1.48)
      }
    }
    for (let j = -4; j <= 4; j++) {
      const a = 4 * j,
        H = h - 14 - (Math.abs(j) > 3 ? 36 : 20)
      put(brass, x + a, 14 + H / 2, -19.81, 0.39, H, 0.52)
      put(brass, x - s * 18.19, 14 + H / 2, railZ + a, 0.52, H, 0.39)
      if (Math.abs(j)===4 || (j===0 && s>0))
        put(s<0?gold:ivory,x+a,14+H/2,-19.53,.085,H,.051)
      if (Math.abs(j) % 2 === 0) put(gold, x - s * 18.49, 14 + H / 2, railZ + a, 0.08, H, 0.088)
    }
    // A planted hotel terrace and a finned viewing deck share the same
    // depth above the crossing. Their piers line up with the tower ribs.
    const { floor, length, depth, height, z } = stationTerrace
    const lip = z + depth / 2
    const trim = s < 0 ? brass : silver
    // The leaf shader uses plant-local coordinates, so keep these out of batch().
    const hedgeRow = s < 0 ? new T.InstancedMesh(hedges.shape, hedges.material, 45) : null
    const plant = new T.Object3D()
    put(basalt, x, floor - 0.17, z, length, 0.34, depth)
    put(trim, x, floor - 0.09, lip, length, 0.18, 0.12)
    put(s < 0 ? gold : teal, x, floor - 0.25, lip, length, 0.052, 0.08)
    put(trim, x, floor + 1.14, lip - 0.09, length, 0.071, 0.075)
    put(basalt, x, floor + height - 0.09, z, length, 0.18, depth)
    for (let j = -7; j <= 7; j++) {
      const u = x + j * 2
      put(trim, u, floor + 0.56, lip - 0.09, 0.051, 1.12, 0.063)
      if (j % 2 === 0) put(trim, u, floor + height * 0.5, lip - 0.46, 0.13, height, 0.13)
      if (hedgeRow) {
        put(brass, u, floor + 0.31, lip - 0.49, 1.91, 0.59, 0.81)
        for (let n = -1; n <= 1; n++) {
          plant.position.set(u + n * 0.61, floor + 0.79, lip - 0.52)
          plant.scale.set(0.98, 0.7 + 0.28 * Math.sin(j * 13 + n * 23), 0.78)
          plant.rotation.y = j * 1.37 + n * 0.86
          plant.updateMatrix()
          hedgeRow.setMatrixAt((j + 7) * 3 + n + 1, plant.matrix)
        }
      } else {
        for (let k = -1; k <= 1; k++)
          put(silver, u + k * 0.51, floor + height * 0.5, lip - 0.26, 0.088, height, 0.43, 0.12)
      }
      for (let n = -1; n <= 1; n++)
        put(trim, u + n * 0.62, floor + height - 0.25, z, 0.086, 0.19, depth)
      put(ivory, u, floor + height - 0.22, z + 0.96, 1.43, 0.032, 0.078)
    }
    for (let i = 0; i < 4; i++) {
      put(basalt, x, h + 2.2 + i * 4, railZ, 26 - i * 5, 4.4, 26 - i * 5)
      put(gold, x, h + 4.1 + i * 4, railZ, 26.4 - i * 5, 0.28, 26.4 - i * 5)
    }
    // Planter troughs on the setback below the crown.
    for (const side of [-1, 1]) {
      const y = h - 19.63,
        z = railZ + side * 15.83
      for (const dx of [-10, 0, 10]) {
        put(basalt, x + dx, y, z, 8.44, 0.71, 1.27)
        put(brass, x + dx, y + 0.33, z, 8.53, 0.072, 1.31)
        for (let j = -3; j <= 3; j++) {
          const tree = new T.Mesh(leaves, shrubs)
          tree.position.set(x + dx + j * 1.08, y + 0.63, z)
          tree.scale.set(1.04, 0.67 + 0.29 * Math.sin(j * 42 + dx + s), 0.616)
          tree.rotation.y = j * 1.37
          owner.add(tree)
        }
      }
    }
    // Two service terraces behind the crown, attached to the tower batch.
    for (const side of [-1, 1]) {
      const z = railZ + 12.3 * side
      for (const dx of [-8, 0, 8]) {
        put(silver, x + dx, h + 5.12, z, 4.4, 1.65, 1.63)
        for (const vent of [-1, 1]) put(basalt, x + dx + vent, h + 5.96, z, 1.52, 0.104, 1.26)
        for (let i = 0; i < 5; i++)
          put(basalt, x + dx, h + 4.72 + i * 0.21, z + side * 0.83, 3.99, 0.084, 0.09)
      }
      put(brass, x, h + 5.41, z + side * 1.22, 26.83, 0.084, 0.08)
      for (let j = -4; j <= 4; j++)
        put(brass, x + j * 3.34, h + 4.89, z + side * 1.22, 0.082, 1.12, 0.08)
    }
    put(brass, x, h + 19, railZ, 0.53, 6, 0.53)
    put(ruby, x, h + 22, railZ, 0.45, 0.72, 0.45)
    // Merge transparent panes separately to avoid one draw per pane.
    clear.transparent=false
    batch(curtain)
    clear.transparent=true
    batch(owner)
    const lobbyLight = new T.PointLight(s < 0 ? 0xffd0a0 : 0xb1e9e8, 0.14, 18, 2)
    lobbyLight.position.set(x - s * 12.5, 4.7, railZ)
    lobbyLight.layers.enable(3)
    // Keep the light count stable when distance culling or losing a tower.
    // Changing it makes Three compile a new set of lighting shaders mid-drive.
    lobbyLight.layers.enable(2)
    scene.add(lobbyLight)
    towerLights.set(x, lobbyLight)
    owner.traverse((o) => o.layers.enable(2))
    if (hedgeRow) owner.add(hedgeRow)
    owner = frame
    // Lit abutments and a portal on each end of the viaduct.
    for (const j of [-1, 1]) {
      put(basalt, 15.6 * s, 10, railZ + j * 4.8, 1.2, 20, 1.2)
      put(gold, 15 * s, 10.3, railZ + j * 5.45, 0.12, 18, 0.11)
      put(brass, 11 * s, 8.66, railZ + j * 3.9, 0.64, 5.2, 0.78, -s * 0.83)
    }
    put(basalt, 16 * s, 19, railZ, 6, 1.6, 11)
    put(gold, 16 * s, 18.26, railZ, 6.4, 0.08, 11.45)
    put(brass, 10 * s, 10.44, railZ, 0.58, 0.4, 10.8)
  }
  for (let j = -8; j <= 8; j++) {
    put(brass, j * 1.75, 11.34, -32.86, 0.13, 2.55, 0.22, 0.61)
    put(ivory, j * 1.75, 10.03, railZ, 0.084, 0.08, 8.2)
  }
  put(basalt, 0, 10.96, -32.48, 27.8, 3.42, 0.54)
  for (const y of [9.27, 12.66]) put(gold, 0, y, -32.16, 28, 0.086, 0.13)
  const panel = canvas(1536, 174)
  panel.fillStyle = '#091c26'
  panel.fillRect(0, 0, 1536, 174)
  panel.fillStyle = '#ffc374'
  panel.fillRect(35, 26, 122, 122)
  panel.fillStyle = '#102333'
  panel.textAlign = 'center'
  panel.font = '900 94px sans-serif'
  panel.fillText('K', 96, 123)
  panel.shadowColor = '#fc991e'
  panel.shadowBlur = 11
  panel.fillStyle = '#ffcf73'
  panel.font = 'bold 94px sans-serif'
  panel.fillText('K A S U M I   C E N T R A L', 755, 121, 1090)
  panel.shadowBlur = 0
  panel.fillStyle = '#f5ede1'
  panel.font = 'bold 73px sans-serif'
  panel.fillText('霞駅', 1390, 114)
  const sign = new T.Mesh(
    new T.PlaneGeometry(27, 3.11),
    new T.MeshBasicMaterial({ map: texture(panel) }),
  )
  sign.position.set(0, 10.96, -32.19)
  sign.material.color.multiplyScalar(1.65)
  sign.layers.enable(5)
  district.add(sign)
  const lanterns = new Map<string, T.Group>()
  // Pools of hanging lanterns on the shopping street.
  const lantern = paperLights()
  for (const s of [-1, 1])
    for (const z0 of [18, -61]) {
      if (s < 0 && z0 > 0) continue
      owner = new T.Group()
      district.add(owner)
      lanterns.set(lotId(s * 38, z0 < 0 ? -38 : 38), owner)
      const row = new T.Group()
      owner.add(row)
      const hang = lantern(row)
      // Suspend separate strings each side of the station's entrance signs.
      const atPortal = (z: number) => Math.abs(z - railZ) < 6.5
      for (let i = 0; i < 15; i++) {
        const z = z0 + 2.55 * i,
          y = 4.35 + 0.37 * Math.cos(i * 0.91)
        if (atPortal(z)) continue
        hang(13.8*s, y, z, i%3===0)
        put(basalt, 13.8 * s, (y + 5.32) * 0.5, z, 0.025, 5.32 - y, 0.025)
        for (const side of [-1, 1]) put(brass, 13.8 * s, y + side * 0.35, z, 0.23, 0.082, 0.23)
      }
      const runs =
        z0 < 0
          ? [
              [z0, railZ - 6.5],
              [railZ + 6.5, z0 + 36],
            ]
          : [[z0, z0 + 36]]
      for (const [a, b] of runs) {
        put(basalt, 13.8 * s, 5.32, (a + b) / 2, 0.056, 0.056, b - a)
        for (const anchor of [a, b]) put(brass, 15.25 * s, 5.34, anchor, 2.97, 0.072, 0.092)
      }
      batch(owner)
    }
  owner = frame
  put(brass, -21.3, 24.6, -20, 1.3, 0.51, 0.46, 0, towers.get(-38))
  batch(frame)
  // A train enters the station tunnels, hidden by the portals before wrapping.
  const express = new T.Group()
  express.name = 'Station express'
  district.add(express)
  for (let k = -2; k <= 2; k++) {
    const x = 12 * k
    put(silver, x, 14.36, -37, 11.76, 3.04, 2.94, 0, express)
    put(basalt, x, 13.03, -37, 11.82, 0.59, 3, 0, express)
    put(teal, x, 13.56, -37, 11.84, 0.137, 3.04, 0, express)
    put(basalt, x, 16, -37, 8.35, 0.38, 2.3, 0, express)
    for (let j = -4; j <= 4; j++) {
      const u = x + j * 1.235,
        door = Math.abs(j) === 3
      put(basalt, u, door ? 14.28 : 14.67, -37, 1.09, door ? 2.48 : 1.47, 3.008, 0, express)
      put(j % 2 ? ivory : gold, u, 14.73, -37, 0.951, 1.03, 3.015, 0, express)
      put(glass, u, 14.55, -37, 0.91, 0.68, 3.028, 0, express)
    }
    for (const s of [-1, 1]) put(basalt, x + s * 4.31, 12.44, -37, 2.51, 0.77, 2.35, 0, express)
  }
  batch(express)
  // Both approaches to the clock have a readable dial. The two displays
  // share a porcelain face texture and hands, with a separate pivot per side.
  const dial = new T.Group()
  dial.position.set(-16.25, 24.6, -20)
  district.add(dial)
  dial.add(new T.Mesh(new T.CylinderGeometry(4.8, 4.8, 0.38, 64).rotateX(Math.PI / 2), brass))
  const dialArt = canvas(768, 768)
  const lacquer = dialArt.createRadialGradient(310, 130, 0, 384, 384, 399)
  lacquer.addColorStop(0, '#263e4d')
  lacquer.addColorStop(1, '#08141c')
  dialArt.fillStyle = lacquer
  dialArt.fillRect(0, 0, 768, 768)
  dialArt.translate(384, 384)
  dialArt.strokeStyle = '#f9d68e'
  for (const radius of [369, 345, 254]) {
    dialArt.beginPath()
    dialArt.lineWidth = radius === 369 ? 8 : 2
    dialArt.arc(0, 0, radius, 0, Math.PI * 2)
    dialArt.stroke()
  }
  dialArt.fillStyle = '#ffdead'
  dialArt.textAlign = 'center'
  dialArt.textBaseline = 'middle'
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30
    dialArt.save()
    dialArt.rotate(a)
    if (i % 5) dialArt.fillRect(-2, -339, 4, 17)
    dialArt.restore()
    if (!(i % 5)) {
      dialArt.font = 'bold 53px serif'
      dialArt.fillText(String(i / 5 || 12), 298 * Math.sin(a), -298 * Math.cos(a))
    }
  }
  dialArt.font = 'bold 27px serif'
  dialArt.fillText('K A S U M I', 0, -119)
  dialArt.font = '32px serif'
  dialArt.fillText('霞', 0, 117)
  const face = new T.Mesh(
    new T.CircleGeometry(4.77, 80),
    new T.MeshBasicMaterial({ map: texture(dialArt) }),
  )
  face.material.color.multiplyScalar(2.2)
  // Backlit brass bezel with a recessed inner gasket and radial hour studs.
  const bezel = new T.Group()
  face.add(bezel)
  for (const radius of [4.35,4.73]) {
    const band = new T.Mesh(new T.TorusGeometry(radius,.052,6,96),gold)
    band.position.z = .038
    bezel.add(band)
  }
  for (let i=0;i<12;i++){
    const a = i*Math.PI/6
    put(ivory,4.17*Math.sin(a),4.17*Math.cos(a),.052,.087,.29,.082,-a,bezel)
  }
  batch(bezel)
  const minute = new T.Mesh(new T.BoxGeometry(0.124, 4.22, 0.086).translate(0, 1.56, 0.12), ivory)
  const hour = new T.Mesh(new T.BoxGeometry(0.227, 3.02, 0.082).translate(0, 1.04, 0.24), gold)
  const hands = [0, Math.PI].map((turn) => {
    const clock = face.clone()
    clock.rotation.y = turn
    clock.position.z = turn ? -0.2 : 0.2
    const m = minute.clone(),
      h = hour.clone()
    clock.add(m, h)
    dial.add(clock)
    return { m, h }
  })
  dial.traverse(o => o.layers.enable(5))
  district.traverse((o) => o.layers.enable(3))
  // Install rooms after assigning the reflection layers to the shell.
  for (const [x, tower] of towers) interiors.set(x, towerInteriors(tower, Math.sign(x)))
  frame.traverse((o) => o.layers.enable(2))
  express.traverse((o) => o.layers.enable(2))
  const streets = kerbside(district)
  return (t: number, localHour: number, p: T.Vector3, level: number) => {
    streets(p, level)
    district.visible = Math.abs(p.x) < 830 && Math.abs(p.z) < 1000
    for (const [x, tower] of towers) {
      const id = lotId(x, railZ),
        start = failures.get(id)?.start
      tower.visible = !ruins.has(id) || (start !== undefined && start > destruction.clock)
      const lobbyLight = towerLights.get(x)
      if (lobbyLight)
        lobbyLight.intensity =
          district.visible && tower.visible
            ? 9 + (1 - climate.conditions.value.x) * 35 + climate.precipitation.value * 6
            : 0
      if (district.visible && tower.visible) interiors.get(x)!(p)
      if (x < 0) dial.visible = tower.visible
    }
    const span = railId(0, railZ),
      start = failures.get(span)?.start
    frame.visible =
      sign.visible =
      express.visible =
        !ruins.has(span) || (start !== undefined && start > destruction.clock)
    for (const [id, row] of lanterns) row.visible = !ruins.has(id)
    express.position.x = expressX(t)
    marketStep(p, t, localHour, express.visible)
    cornerStep(p, t)
    for (const { m, h } of hands) {
      m.rotation.z = -localHour * Math.PI * 2
      h.rotation.z = (-localHour * Math.PI) / 6
    }
    ivory.color.set('#fff2cd').multiplyScalar(0.74 - 0.38 * climate.conditions.value.x)
  }
}
