import { failures } from './collapse'
import { lotId, railId } from './blocks'
import { ruins, destruction } from './demolition'
import * as T from 'three'
import { basic, canvas, texture } from './car'
import { climate } from './climate'
import { railZ } from './blocks'
import { batch } from './vehicle'

// The track crosses the avenue between the two station towers.
export function kasumi(scene: T.Scene) {
  const district = new T.Group()
  scene.add(district)
  const brass = new T.MeshStandardMaterial({ color: 0xba8351, metalness: 0.68, roughness: 0.26 })
  const basalt = new T.MeshStandardMaterial({ color: 0x21313d, metalness: 0.38, roughness: 0.33 })
  const silver = new T.MeshStandardMaterial({ color: 0xbccbd6, metalness: 0.58, roughness: 0.25 })
  const glass = new T.MeshPhysicalMaterial({
    color: 0x244856,
    metalness: 0.64,
    roughness: 0.14,
    clearcoat: 0.94,
  })
  const gold = basic('#ffc270'),
    ivory = basic('#fff2cd'),
    teal = basic('#43e5ec'),
    ruby = basic('#fe4324')
  const box = new T.BoxGeometry()
  const frame = new T.Group()
  district.add(frame)
  const towers = new Map<number, T.Group>()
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
    put(basalt, x, 7, railZ, 38, 14, 38)
    for (let y = 14; y < h; y += 4) {
      const inset = y > h - 21 ? 3 : y > h - 37 ? 1.55 : 0
      const width = 36 - inset * 2
      put(glass, x, y + 2, railZ, width, 3.95, width)
      put(brass, x, y, railZ, width + 0.28, 0.18, width + 0.28)
      put(basalt, x, y + 0.36, railZ, width + 0.16, 0.64, width + 0.16)
      for (let j = -4; j <= 4; j++) {
        const offset = (j * width) / 10
        const n = Math.abs(Math.sin((y * 117 + j * 71 + s) * 48.13))
        if (n > 0.51)
          put(
            n > 0.87 ? gold : ivory,
            x + offset,
            y + 2.85,
            railZ + width / 2 + 0.06,
            width * 0.081,
            0.16,
            0.16,
          )
        if (n < 0.52)
          put(
            n < 0.15 ? gold : ivory,
            x - s * (width / 2 + 0.06),
            y + 2.7,
            railZ + offset,
            0.16,
            0.23,
            width * 0.084,
          )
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
      if (Math.abs(j) % 2 === 0) put(gold, x - s * 18.49, 14 + H / 2, railZ + a, 0.08, H, 0.088)
    }
    for (let i = 0; i < 4; i++) {
      put(basalt, x, h + 2.2 + i * 4, railZ, 26 - i * 5, 4.4, 26 - i * 5)
      put(gold, x, h + 4.1 + i * 4, railZ, 26.4 - i * 5, 0.28, 26.4 - i * 5)
    }
    put(brass, x, h + 19, railZ, 0.53, 6, 0.53)
    put(ruby, x, h + 22, railZ, 0.45, 0.72, 0.45)
    batch(owner)
    owner.traverse((o) => o.layers.enable(2))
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
  panel.fillStyle = '#fff1cc'
  panel.font = 'bold 94px sans-serif'
  panel.fillText('K A S U M I   C E N T R A L', 755, 121, 1090)
  panel.fillStyle = '#67e9ef'
  panel.font = 'bold 73px sans-serif'
  panel.fillText('霞駅', 1390, 114)
  const sign = new T.Mesh(
    new T.PlaneGeometry(27, 3.11),
    new T.MeshBasicMaterial({ map: texture(panel) }),
  )
  sign.position.set(0, 10.96, -32.19)
  district.add(sign)
  const lanterns = new Map<string, T.Group>()
  // Pools of hanging lanterns on the shopping street.
  const lantern = new T.SphereGeometry(1, 12, 8)
  for (const s of [-1, 1])
    for (const z0 of [18, -61]) {
      owner = new T.Group()
      district.add(owner)
      lanterns.set(lotId(s * 38, z0 < 0 ? -38 : 38), owner)
      for (let i = 0; i < 15; i++) {
        const z = z0 + 2.55 * i,
          y = 4.35 + 0.37 * Math.cos(i * 0.91)
        const m = new T.Mesh(lantern, i % 3 ? ruby : gold)
        m.position.set(13.8 * s, y, z)
        m.scale.set(0.255, 0.392, 0.255)
        owner.add(m)
        put(basalt, 13.8 * s, (y + 5.32) * 0.5, z, 0.025, 5.32 - y, 0.025)
        for (const side of [-1, 1]) put(brass, 13.8 * s, y + side * 0.35, z, 0.23, 0.082, 0.23)
      }
      put(basalt, 13.8 * s, 5.32, z0 + 18, 0.056, 0.056, 37)
      for (let j = 0; j < 4; j++) put(brass, 14.9 * s, 5.34, z0 + j * 12, 2.4, 0.072, 0.092)
      batch(owner)
    }
  owner = frame
  put(brass, -18, 24.6, -20.55, 8, 0.51, 1.15, 0, towers.get(-38))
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
  const minute = new T.Group(),
    hour = new T.Group()
  const dial = new T.Group()
  dial.position.set(-16.25, 24.6, -19.89)
  district.add(dial)
  const face = new T.Mesh(new T.CircleGeometry(4.8, 64), basalt)
  dial.add(face, minute, hour)
  for (const r of [4.38, 4.65]) dial.add(new T.Mesh(new T.TorusGeometry(r, 0.066, 6, 56), gold))
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    put(ivory, 3.87 * Math.sin(a), 3.87 * Math.cos(a), 0.09, 0.17, j % 3 ? 0.43 : 0.77, 0.14, -a, dial)
  }
  batch(dial)
  put(ivory, 0, 1.34, 0.23, 0.17, 3.83, 0.14, 0, minute)
  put(gold, 0, 0.8, 0.38, 0.28, 2.75, 0.13, 0, hour)
  district.traverse((o) => o.layers.enable(3))
  frame.traverse((o) => o.layers.enable(2))
  express.traverse((o) => o.layers.enable(2))
  return (t: number, localHour: number, p: T.Vector3) => {
    district.visible = Math.abs(p.x) < 830 && Math.abs(p.z) < 1000
    for (const [x, tower] of towers) {
      const id = lotId(x, railZ),
        start = failures.get(id)?.start
      tower.visible = !ruins.has(id) || (start !== undefined && start > destruction.clock)
      if (x < 0) dial.visible = tower.visible
    }
    const span = railId(0, railZ),
      start = failures.get(span)?.start
    frame.visible =
      sign.visible =
      express.visible =
        !ruins.has(span) || (start !== undefined && start > destruction.clock)
    for (const [id, row] of lanterns) row.visible = !ruins.has(id)
    express.position.x = ((t * 14 + 51) % 112) - 56
    minute.rotation.z = -localHour * Math.PI * 2
    hour.rotation.z = (-localHour * Math.PI) / 6
    ivory.color.set('#fff2cd').multiplyScalar(0.74 - 0.38 * climate.conditions.value.x)
  }
}
