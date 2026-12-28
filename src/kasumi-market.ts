import { shopfront } from './kasumi-frontage'
import { visitorNearDoor } from './kasumi-life'
import * as T from 'three'
import { canvas, texture, glow } from './car'
import { signSheet, arcades } from './kasumi-station'
import { SetPiece } from './streetscape'
import { climate } from './climate'
import { ruins } from './demolition'
import { lotId } from './blocks'
import { air } from './forecast'

// The two street frontages have different rooflines and independent owners.
// Keep each in a separate batch across city rebuilds and fast travel.

const iron = 0x233441,
  copper = 0xb07e51,
  silver = 0x9daaaa,
  timber = 0x6d3925
const halfTurn = Math.PI / 2

function stationMart(parent: T.Group, scene: T.Scene) {
  const g = new SetPiece()
  const z0 = 39.2
  const glass = new T.MeshPhysicalMaterial({
    color: 0x9bb9b7,
    metalness: 0.12,
    roughness: 0.2,
    clearcoat: 0.82,
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
  })
  const displayGlass = new T.MeshPhysicalMaterial({
    color: 0x6a9a9f,
    metalness: 0.2,
    roughness: 0.24,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  })
  const cube = new T.BoxGeometry()
  const bottleGeometry = new T.CylinderGeometry(0.075, 0.078, 0.29, 8)
  const bottleMaterial = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.27,
    metalness: 0.04,
  })

  // A small glazed shop fits behind the station arcade, with a straight,
  // visible aisle from the automatic door to its rear service wall.
  g.box(0x62696a, -17.48, 0.14, z0, 2.78, 0.2, 9.12)
  g.box(0x27333a, -18.82, 1.64, z0, 0.16, 3.12, 9.04)
  g.box(0x303a3d, -17.48, 3.12, z0, 2.78, 0.18, 9.12)
  for (const z of [34.64, 43.76]) {
    g.box(0x293239, -16.04, 1.61, z, 0.22, 3.14, 0.2)
    g.box(0xc2a879, -16.04, 0.22, z, 0.24, 0.44, 0.24)
  }
  for (const z of [37.98, 40.42]) {
    g.addPart(cube, glass, 0xffffff, -16.04, 1.7, z, 0.085, 2.72, 3.62)
    g.box(0x34464b, -16.11, 0.28, z, 0.1, 0.13, 3.62)
    g.box(0x839697, -16.105, 3.09, z, 0.1, 0.08, 3.62)
    for (const side of [-1, 1]) g.box(0x47575b, -16.1, 1.7, z + side * 1.81, 0.11, 2.8, 0.055)
  }
  g.box(0x16262b, -16.1, 3.36, z0, 0.24, 0.52, 8.65)
  g.sign('KASUMI MART', '#17272d', '#d6c08c', -16.24, 3.36, z0, 0.2, 0.49, 8.25, halfTurn)

  // Shelf carcasses, price rails and varied small goods stay behind glass.
  for (const z of [36.0, 42.35]) {
    g.box(0x28373a, -17.95, 1.32, z, 1.25, 2.35, 1.65)
    for (let level = 0; level < 4; level++) {
      const y = 0.48 + level * 0.55
      g.box(0xa98c61, -17.72, y, z, 1.01, 0.055, 1.62)
      g.lit(level % 2 ? 0xd1e8cf : 0xffcf84, -17.38, y + 0.11, z, 0.027, 0.04, 1.49)
      for (let item = 0; item < 6; item++) {
        const x = -18.26 + (item % 3) * 0.33,
          zz = z + (Math.floor(item / 3) - 0.5) * 0.71
        const colors = [0x8b4f37, 0x3f8490, 0xc19a48, 0x648456, 0xb8b1a2, 0x934c62]
        g.box(colors[(item + level * 2) % colors.length], x, y + 0.18, zz, 0.22, 0.31, 0.22)
        g.box(0xe4d8bd, x, y + 0.17, zz + 0.114, 0.17, 0.07, 0.016)
      }
    }
  }

  // Cold drinks case: steel kickplate, lit shelves, bottles and a glazed door.
  g.box(0x354248, -17.2, 1.48, 40.67, 0.92, 2.67, 1.72)
  g.box(0x17272d, -16.72, 1.49, 40.67, 0.045, 2.35, 1.47)
  g.addPart(cube, displayGlass, 0xffffff, -16.68, 1.52, 40.67, 0.045, 2.24, 1.4)
  for (let row = 0; row < 4; row++) {
    const y = 0.65 + row * 0.51
    g.box(0xb7c2ba, -16.63, y, 40.67, 0.07, 0.045, 1.32)
    g.lit(0xc9f4e8, -16.59, y + 0.07, 40.67, 0.025, 0.025, 1.3)
    for (let col = 0; col < 5; col++) {
      const colors = [0xe0ab4b, 0x4d8b9b, 0x9c4739, 0x7c9c62, 0xbab6a4]
      g.addPart(
        bottleGeometry,
        bottleMaterial,
        colors[(col + row) % colors.length],
        -16.55,
        y + 0.2,
        40.67 - 0.51 + col * 0.255,
        1,
        1,
        1,
      )
      g.box(colors[(col + row) % colors.length], -16.55, y + 0.2, 40.67 - 0.51 + col * 0.255,
        0.087, 0.14, 0.087)
    }
  }

  // Numbered parcel cells and a low service counter give the rear wall a use.
  g.box(0x263238, -18.65, 1.32, 41.1, 0.22, 2.46, 1.82)
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++) {
      const z = 40.43 + col * 0.44,
        y = 0.52 + row * 0.68
      g.box((row + col) % 3 ? 0x526064 : 0x9c7646, -18.51, y, z, 0.1, 0.58, 0.37)
      g.box(0x1b272b, -18.45, y + 0.1, z + 0.12, 0.035, 0.08, 0.075)
      g.lit(row === 1 && col === 2 ? 0x65d9ca : 0x7e9290, -18.42, y - 0.12, z, 0.028, 0.026, 0.09)
    }
  g.box(0x68452e, -16.82, 0.85, 38.02, 0.88, 0.86, 1.78)
  g.box(0x9b7952, -16.81, 1.31, 38.02, 0.98, 0.13, 1.92)
  g.box(0x20282a, -16.39, 1.42, 37.52, 0.16, 0.14, 0.28)
  g.lit(0xe1b75c, -16.29, 1.51, 37.52, 0.04, 0.022, 0.17)
  for (const z of [36.3, 39.1, 41.9]) g.lit(0xe2ecd7, -17.36, 2.93, z, 0.52, 0.035, 0.48)
  g.build()
  g.name = 'Kasumi Station Market'
  const interiorLight = new T.PointLight(0xffdfb2, 0.12, 8.5, 2)
  interiorLight.position.set(-17.28, 2.68, z0)
  interiorLight.layers.enable(3)
  scene.add(interiorLight)
  parent.add(g)

  // Two clear sliding leaves expose the aisle and products as the player nears.
  const doorMaterial = new T.MeshPhysicalMaterial({
    color: 0x92b2b2,
    metalness: 0.18,
    roughness: 0.19,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  const doors = [-1, 1].map((side) => {
    const leaf = new T.Mesh(new T.BoxGeometry(0.07, 2.35, 0.79), doorMaterial)
    leaf.position.set(-16.0, 1.58, z0 + side * 0.4)
    leaf.layers.enable(3)
    parent.add(leaf)
    return { leaf, side }
  })
  const frameLight = new T.MeshBasicMaterial({ color: '#d5f4df' })
  const threshold = new T.Mesh(new T.BoxGeometry(0.12, 0.04, 1.72), frameLight)
  threshold.position.set(-16.0, 0.34, z0)
  threshold.layers.enable(3)
  parent.add(threshold)

  let blend = 0,
    previous = 0
  const daylight = new T.Color('#fff3dc'),
    dusk = new T.Color('#c7d7f5')
  return (p: T.Vector3, time: number, hour: number, intact: boolean) => {
    const near = Math.hypot(p.x + 16.02, p.z - z0) < 23
    const visitor = visitorNearDoor(time)
    const storeOpen = hour >= 6 && hour < 23
    const open = storeOpen && (near || visitor)
    const dt = Math.max(0, Math.min(0.08, time - previous))
    previous = time
    blend = T.MathUtils.damp(blend, open ? 1 : 0, 9, dt)
    doors.forEach(({ leaf, side }) => (leaf.position.z = z0 + side * (0.4 + blend * 0.76)))
    g.visible = intact && Math.hypot(p.x + 16.02, p.z - z0) < 230
    interiorLight.color.copy(daylight).lerp(dusk, climate.conditions.value.y * 0.42)
    interiorLight.intensity = !g.visible
      ? 0
      : storeOpen
        ? 0.1 + (1 - climate.conditions.value.x) * 1.48 + climate.precipitation.value * 0.19
        : 0.025
    doors.forEach(({ leaf }) => (leaf.visible = g.visible))
    threshold.visible = g.visible
  }
}

function concourse(g: SetPiece) {
  const { art: c, panel, finish } = signSheet(1024, 512)
  c.fillStyle = '#102932'
  c.fillRect(0, 0, 1024, 512)
  c.fillStyle = '#ecb65d'
  c.fillRect(13, 14, 220, 220)
  c.fillStyle = '#12242f'
  c.font = 'bold 158px sans-serif'
  c.fillText('K', 65, 180)
  c.fillStyle = '#d9f6ea'
  c.font = 'bold 107px sans-serif'
  c.fillText('霞中央駅  ↑', 255, 125, 731)
  c.font = 'bold 51px sans-serif'
  c.fillText('K A S U M I   C E N T R A L', 265, 203, 737)
  c.fillStyle = '#dce9df'
  c.fillRect(0, 256, 1024, 256)
  c.fillStyle = '#144550'
  c.font = 'bold 104px sans-serif'
  c.fillText('駅前商店街', 34, 386)
  c.font = 'bold 54px sans-serif'
  c.fillText('STATION    ARCADE', 40, 466, 754)
  c.fillStyle = '#177d7d'
  for (let i = 0; i < 3; i++) c.fillRect(808 + i * 58, 285, 34, 192)
  const roof = 0x386270
  // Cantilevered ribs leave a clear through route between the trees and shops.
  for (let i = 0; i < 5; i++) {
    const z = 29 + i * 5
    g.box(roof, -14.34, 4.98, z, 4.4, 0.11, 4.96, 0, -0.169)
    g.box(iron, -14.33, 4.85, z + 2.46, 4.57, 0.21, 0.112, 0, -0.169)
    g.box(silver, -14.33, 5.06, z + 2.46, 4.57, 0.04, 0.127, 0, -0.169)
    g.box(iron, -15.96, 4.54, z + 2.46, 0.45, 1.41, 0.225)
    g.box(iron, -14.98, 4.44, z + 2.46, 2.59, 0.137, 0.125, 0, 0.31)
    for (let j = 0; j < 3; j++)
      g.box(silver, -14.32, 5.055, z - 1.25 + j * 1.25, 4.49, 0.052, 0.049, 0, -0.169)
    g.lit(0xbfe6df, -13.23, 4.69, z, 0.131, 0.06, 4.61)
    g.box(iron, -12.14, 4.29, z, 0.236, 0.768, 5)
    g.lit(0x5bbdad, -12.019, 3.973, z, 0.047, 0.055, 4.94)
    panel(0, (i % 2) * 256, 1024, 256, -12.013, 4.365, z, 2.66, 0.624, halfTurn)
  }
  // A folded metal gutter follows the canopy's exposed street edge.
  g.box(iron, -12.105, 4.79, 39.0, 0.19, 0.17, 24.7)
  for (const z of [28.55, 50.45]) {
    g.box(iron, -12.105, 0.056, z, 0.96, 0.073, 0.36)
    g.box(silver, -12.105, 0.099, z, 0.89, 0.018, 0.29)
    for (let j = -3; j <= 3; j++)
      g.box(iron, -12.105 + j * 0.125, 0.112, z, 0.033, 0.015, 0.27)
  }
  for (const z of [26.52, 51.46]) {
    g.box(iron, -14.27, 4.3, z, 4.42, 1.026, 0.162)
    panel(
      0,
      z > 30 ? 0 : 256,
      1024,
      256,
      -14.27,
      4.31,
      z + (z > 30 ? 0.087 : -0.087),
      4.22,
      0.97,
      z > 30 ? 0 : Math.PI,
    )
  }
  finish(g)
  // Two departure boards share one texture, refreshed only when the readout changes.
  const display = signSheet(512, 128)
  for (const z of [34.3, 46.3]) {
    g.box(iron, -13.67, 3.505, z, 2.31, 0.62, 0.146)
    for (const d of [-1, 1]) {
      g.box(silver, -13.67 + d * 1.07, 4.18, z, 0.056, 0.92, 0.071)
      display.panel(0, 0, 512, 128, -13.67, 3.502, z + d * 0.077, 2.26, 0.556, d < 0 ? Math.PI : 0)
    }
  }
  const map = display.finish(g),
    ctx = display.art
  const dripMaterial = new T.MeshBasicMaterial({
      color: '#a9c7d1',
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
    drip = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), dripMaterial, 16),
    rippleMaterial = new T.MeshBasicMaterial({
      color: '#90aeb8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    ripple = new T.InstancedMesh(new T.RingGeometry(0.18, 0.24, 12), rippleMaterial, 10)
  drip.frustumCulled = ripple.frustumCulled = false
  drip.layers.enable(3)
  ripple.layers.enable(3)
  g.add(drip, ripple)
  const dummy = new T.Object3D()
  let last = ''
  return (t: number, hour: number, open: boolean) => {
    const mm = Math.floor(hour * 60) % 1440
    const clock = String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0')
    const x = expressX(t)
    const phase = ((t * 14 + 51) % 112 + 112) % 112
    const eta = Math.ceil(((56 - phase + 112) % 112) / 14)
    const status = !open
      ? '運休   SUSPENDED'
      : Math.abs(x) < 30
        ? '通過中   PASSING'
        : x < 0
          ? '接近   APPROACHING'
          : '次発   NEXT'
    const countdown = !open ? '—' : Math.abs(x) < 30 ? 'NOW' : 'IN ' + String(eta).padStart(2, '0') + ' s'
    const signature = clock + status + countdown
    if (signature !== last) {
      last = signature
      ctx.fillStyle = '#091619'
      ctx.fillRect(0, 0, 512, 128)
      ctx.fillStyle = '#9deadc'
      ctx.font = 'bold 37px sans-serif'
      ctx.fillText('1   EXPRESS', 14, 46)
      ctx.fillText(clock, 382, 46)
      ctx.fillStyle = '#1e3a41'
      ctx.fillRect(16, 58, 480, 7)
      if (open) {
        ctx.fillStyle = '#39c9ba'
        ctx.fillRect(16, 58, 480 * (phase / 112), 7)
        ctx.fillStyle = '#fff0cf'
        ctx.beginPath()
        ctx.arc(16 + 480 * (phase / 112), 61.5, 5.5, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = open ? '#ffc277' : '#ff6246'
      ctx.font = 'bold 34px sans-serif'
      ctx.fillText(status, 15, 111, 353)
      ctx.textAlign = 'right'
      ctx.font = 'bold 31px sans-serif'
      ctx.fillText(countdown, 496, 111, 132)
      ctx.textAlign = 'left'
      map.needsUpdate = true
    }
    const rain = climate.precipitation.value
    drip.visible = ripple.visible = rain > 0.035
    rippleMaterial.opacity = rain * 0.19
    dripMaterial.opacity = 0.26 + rain * 0.46
    if (rain > 0.035) {
      for (let i = 0; i < drip.count; i++) {
        const phase = (t * (0.82 + rain * 1.35) + i * 0.193) % 1,
          outlet = i % 2 ? 50.45 : 28.55
        dummy.rotation.set(0, 0, 0)
        dummy.position.set(
          -12.105 + 0.045 * Math.sin(t * 3.3 + i * 1.7),
          4.78 - phase * 4.4,
          outlet + 0.13 * Math.sin(t * 2.1 + i * 0.77),
        )
        dummy.scale.set(0.024, 0.044 + rain * 0.024, 0.024)
        dummy.updateMatrix()
        drip.setMatrixAt(i, dummy.matrix)
      }
      for (let i = 0; i < ripple.count; i++) {
        const age = (t * 0.91 + i * 0.173) % 1,
          outlet = i % 2 ? 50.45 : 28.55
        dummy.position.set(-12.105 + 0.12 * Math.sin(i * 3.1), 0.119, outlet + 0.12 * Math.cos(i * 2.3))
        dummy.rotation.set(-Math.PI / 2, 0, 0)
        dummy.scale.setScalar(0.16 + age * 1.12)
        dummy.updateMatrix()
        ripple.setMatrixAt(i, dummy.matrix)
      }
      drip.instanceMatrix.needsUpdate = ripple.instanceMatrix.needsUpdate = true
    }
  }
}

export const expressX = (t: number) => ((t * 14 + 51) % 112) - 56

function nightMarket(g: SetPiece) {
  // Hand drawn indigo and vermilion festival flags. Vertex displacement
  // increases towards the hem, leaving the top seam on its mounting rod.
  const c = canvas(512, 768)
  c.textAlign = 'center'
  for (let i = 0; i < 2; i++) {
    const x = 128 + 256 * i
    c.fillStyle = i ? '#912f21' : '#162b43'
    c.fillRect(x - 128, 0, 256, 768)
    c.strokeStyle = '#f3c482'
    c.lineWidth = 5
    c.strokeRect(x - 114, 13, 228, 741)
    c.beginPath()
    c.arc(x, 127, 78, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = '#ffe1b6'
    c.font = 'bold 111px serif'
    c.fillText(i ? '麺' : '霞', x, 165)
    c.font = 'bold 130px serif'
    for (const [j, t] of Array.from(i ? '横丁' : '夜市').entries()) c.fillText(t, x, 369 + j * 157)
    c.font = 'bold 28px sans-serif'
    c.fillText(i ? 'YOKOCHO' : 'KASUMI', x, 607)
    for (let j = 0; j < 3; j++)
      for (let k = -1; k <= 1; k++) {
        c.beginPath()
        c.arc(x + 71 * k, 701, 13 + j * 10, Math.PI, Math.PI * 2)
        c.stroke()
      }
  }
  const cloth = new T.MeshBasicMaterial({ map: texture(c), side: T.DoubleSide, color: 0xf9dfc5 })
  cloth.onBeforeCompile = (s) => {
    s.uniforms.windTime = climate.windTime
    s.vertexShader =
      'uniform float windTime;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   float hem=1.-uv.y;
   transformed.z+=hem*(.09*sin(position.x*15.+windTime*1.8)+.14*sin(windTime+hem*4.));
   transformed.x+=.14*hem*sin(windTime*.85+position.y);`,
      )
  }
  const flags = [0, 1].map((i) => {
    const f = new T.PlaneGeometry(1, 1, 6, 9)
    const uv = f.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setX(j, 0.502 * i + 0.004 + uv.getX(j) * 0.49)
    return f
  })
  for (let i = 0; i < 5; i++) {
    const z = 28.1 + 6.36 * i
    g.box(timber, 14.53, 5.63, z, 3.98, 0.153, 0.15)
    g.box(timber, 15.62, 5.21, z, 1.93, 0.109, 0.11, 0, -0.54)
    g.box(copper, 12.62, 5.63, z, 0.155, 0.207, 0.201)
    g.addPart(flags[i % 2], cloth, 0xffffff, 13.16, 4.219, z, 0.883, 2.72, 1, -0.24)
  }
  // Recessed kitchen extract duct, louvres and a small angled copper hood.
  g.box(iron, 15.78, 5.456, 38.45, 0.69, 1.22, 1.904)
  g.box(silver, 15.66, 5.92, 38.45, 1.17, 0.141, 2.02, 0, 0.118)
  for (let j = 0; j < 7; j++) g.box(silver, 15.391, 5.141 + 0.113 * j, 38.45, 0.15, 0.039, 1.68, 0, 0.42)
  for (const z of [37.52, 39.38]) {
    g.box(copper, 15.84, 7.31, z, 0.129, 4.75, 0.14)
    for (let i = 0; i < 4; i++) g.box(iron, 16.11, 6.14 + i, z, 0.751, 0.101, 0.19)
  }
  // Thin steam follows the prevailing wind. Recycle particles in one batch.
  const mist = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      opacity: 0.164,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    20,
  )
  mist.boundingSphere = new T.Sphere(new T.Vector3(14, 6.6, 38.5), 6)
  const dummy = new T.Object3D()
  g.add(mist)
  return (t: number) => {
    for (let i = 0; i < mist.count; i++) {
      const u = (i * 0.651 + t * 0.353) % 1,
        angle = i * 27.4 + t * 0.57
      dummy.position.set(
        15.28 - u * 1.76 + 0.19 * Math.cos(angle),
        5.47 + u * u * 2.58,
        38.45 + 0.5 * Math.sin(angle) + u * air.wind * 0.5,
      )
      dummy.rotation.y = angle
      dummy.scale.setScalar((0.85 + 2 * u) * Math.sin(Math.PI * u))
      dummy.updateMatrix()
      mist.setMatrixAt(i, dummy.matrix)
    }
    mist.instanceMatrix.needsUpdate = true
  }
}

export function market(parent: T.Group, scene: T.Scene) {
  const east = new SetPiece(),
    west = new SetPiece()
  const steam = nightMarket(east),
    readout = concourse(west),
    mart = stationMart(parent, scene)
  shopfront(east,1)
  shopfront(west,-1)
  east.build()
  west.build()
  east.name = 'Kasumi night market'
  west.name = 'Central concourse'
  parent.add(east, west)
  const food = lotId(38, 38),
    station = lotId(-38, 38)
  return (p: T.Vector3, t: number, hour: number, rail: boolean) => {
    const d = p.x * p.x + (p.z - 40) ** 2 + p.y * p.y
    arcades.value.set(+!ruins.has(station), +!ruins.has(food))
    mart(p, t, hour, !!arcades.value.x)
    // Hysteresis avoids flickering at the edge of the detailed block.
    west.visible = !!arcades.value.x && d < (west.visible ? 210 : 186) ** 2
    east.visible = !!arcades.value.y && d < (east.visible ? 210 : 186) ** 2
    if (west.visible) readout(t, hour, rail)
    if (east.visible) steam(t)
  }
}
