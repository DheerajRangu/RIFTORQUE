import { pavement } from './field'
import * as T from 'three'
import { car, canvas, texture } from './car'
import { batch } from './vehicle'
import { coachwork } from './coachwork'
import { contracts, depth, scanners } from './heist-rules'
import { scene } from './scene'
import { cars } from './garage'
const cube = new T.BoxGeometry()
function box(
  parent: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = new T.Mesh(cube, m)
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  parent.add(o)
  return o
}
export function heistView() {
  const root = new T.Group(),
    truck = new T.Group(),
    load = car('#ffffff', true)
  const vehicles = [truck, car('#282936', false, 1).root, car('#282936', false, 1).root]
  const rubber = new T.MeshStandardMaterial({ color: 0x121721 }),
    steel = new T.MeshStandardMaterial({ color: 0x495366, metalness: 0.46, roughness: 0.48 })
  const gold = new T.MeshBasicMaterial({ color: 0xffb327 }),
    red = new T.MeshBasicMaterial({ color: 0xff3238 })
  box(truck, rubber, 0, 0.74, 0, 2.76, 0.72, 9.6)
  box(truck, steel, 0, 1.7, -3.38, 2.75, 2.35, 2.8)
  box(truck, rubber, 0, 2.21, -3.54, 2.79, 0.83, 2.59)
  box(truck, gold, 0, 2.94, -3.38, 1.84, 0.16, 0.57)
  box(truck, steel, 0, 1.15, 1.4, 2.76, 0.22, 6.76)
  for (const s of [-1, 1]) {
    box(truck, red, s * 0.93, 0.86, 4.84, 0.63, 0.18, 0.1)
    box(truck, gold, s * 1.38, 1.17, 1.4, 0.09, 0.15, 6.8)
    for (const z of [-3.5, 2.35, 3.8]) {
      const tire = new T.Mesh(new T.CylinderGeometry(0.63, 0.63, 0.37, 12), rubber)
      tire.rotation.z = Math.PI / 2
      tire.position.set(s * 1.24, 0.63, z)
      truck.add(tire)
    }
  }
  batch(truck)
  batch(load.body)
  const kit = coachwork(load.body)
  load.root.position.set(0, 1.26, 1.4)
  truck.add(load.root)
  const label = canvas(512, 96)
  label.fillStyle = '#191622'
  label.fillRect(0, 0, 512, 96)
  label.fillStyle = '#ffca59'
  label.font = 'bold italic 48px sans-serif'
  label.textAlign = 'center'
  label.fillText('TAKE  /  42 M', 256, 65)
  const tag = new T.Sprite(new T.SpriteMaterial({ map: texture(label) }))
  tag.scale.set(7, 1.31, 1)
  tag.position.y = 4.5
  truck.add(tag)
  const { tunnel, pads, sign, map, strip } = serviceTunnel()
  root.add(tunnel, ...vehicles)
  scene.add(root)
  return {
    root,
    vehicles,
    tunnel,
    pads,
    prepare(id: number) {
      const job = contracts[id],
        model = cars[job.car]
      root.visible = true
      tunnel.visible = false
      for (const v of vehicles) v.visible = true
      load.paint.color.set(model.color)
      kit.fit(job.car, load.paint.color)
      strip.color.set(model.accent)
      sign.fillStyle = '#07101c'
      sign.fillRect(0, 0, 512, 100)
      sign.fillStyle = model.accent
      sign.font = 'italic bold 54px sans-serif'
      sign.textAlign = 'center'
      sign.fillText(job.den.toUpperCase(), 256, 70)
      map.needsUpdate = true
      pads.forEach((p, i) => {
        p.visible = true
        p.position.x = job.lanes[i]
      })
    },
  }
}

export function serviceTunnel(racing=false) {
  const tunnel = new T.Group()
  const rubber = new T.MeshStandardMaterial({ color: 0x121721 }),
    steel = new T.MeshStandardMaterial({ color: 0x495366, metalness: 0.46, roughness: 0.48 })
  const gold = new T.MeshBasicMaterial({ color: 0xffb327 }),
    light = new T.MeshBasicMaterial({ color: 0xdffffa }),
    strip = new T.MeshBasicMaterial()
  tunnel.position.y = depth
  // Bake pools of light into the road vertices, keeping one draw call for the floor.
  const floor = new T.PlaneGeometry(21, 640, 24, 320)
  const tint = []
  const xy = floor.getAttribute('position')
  for (let i = 0; i < xy.count; i++) {
    const x = Math.abs(xy.getX(i)),
      z = xy.getY(i)
    const lamp = Math.exp(-Math.pow((x - 5) / 3, 2)) * (0.58 + 0.42 * Math.cos((z * Math.PI) / 5))
    const value = 0.045 + 0.19 * lamp
    tint.push(value * 0.73, value * 0.88, value * 1.15)
    floor.getAttribute('uv').setXY(i, xy.getX(i) / 8, z / 8)
  }
  floor.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  box(tunnel, rubber, 0, 9.3, 0, 21, 0.6, 640)
  for (const side of [-1, 1]) {
    box(tunnel, steel, side * 10.3, 4.5, 0, 0.6, 9, 640)
    box(tunnel, strip, side * 9.92, 1.34, 0, 0.18, 0.14, 638)
    box(tunnel, light, side * 8.85, 0.005, 0, 0.13, 0.02, 638)
    for (const y of [5.8, 6.25, 6.7]) {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 637, 8), rubber)
      pipe.rotation.x = Math.PI / 2
      pipe.position.set(side * 9.45, y, 0)
      tunnel.add(pipe)
    }
    for (let z = -310; z <= 310; z += 10) {
      if (z % 40 === 0) {
        box(tunnel, rubber, side * 9.82, 2.7, z + 5, 0.5, 3.6, 2.5)
        for (const j of [-1, 0, 1])
          box(tunnel, gold, side * 9.52, 2.6, z + 5 + j * 0.69, 0.1, 1.56, 0.28).rotation.x = 0.38
        box(tunnel, light, side * 9.52, 4.26, z + 5, 0.1, 0.17, 2.2)
      }
      box(tunnel, rubber, side * 9.89, 4.5, z, 0.2, 9, 0.48)
      box(tunnel, steel, side * 8.6, 8, z, 0.3, 3.6, 0.48).rotation.z = side * 0.89
      box(tunnel, strip, side * 9.7, 3.6, z, 0.22, 2, 0.38)
      box(tunnel, light, side * 5, 8.9, z, 0.38, 0.14, 7.5)
      box(tunnel, steel, side * 3.6, 0.002, z, 0.12, 0.014, 4)
    }
  }
  for (const z of [-318, 318]) box(tunnel, rubber, 0, 4.5, z, 21, 9, 1)
  for (const s of [-1, 1]) {
    box(tunnel, steel, s * 8, 3.8, -267, 4, 7.6, 23)
    box(tunnel, strip, s * 5.93, 3.6, -256, 0.18, 7.2, 0.32)
    box(tunnel, strip, s * 5.93, 0.02, -266, 0.18, 0.06, 20)
  }
  box(tunnel, strip, 0, 7.2, -256, 12, 0.22, 0.3)
  box(tunnel, steel, 0, 4, -280, 20, 8, 1)
  for (let j = 0; j < 12; j++) box(tunnel, rubber, 0, 0.35 + j * 0.55, -279.35, 12, 0.1, 0.15)
  if(racing){
    const cyan=new T.MeshBasicMaterial({color:0x68efee})
    for(const side of [-1,1]){
      for(const z of [249,140,5,-130,-240]){
        box(tunnel,steel,side*9.15,3.5,z,.42,7,.58)
        box(tunnel,cyan,side*8.9,3.6,z,.1,6.7,.2)
        box(tunnel,steel,side*4.62,7,z,9.36,.56,.58)
        box(tunnel,cyan,side*4.62,6.68,z,9.36,.09,.22)
      }
      for(let j=0;j<10;j++){
        const z=-257-j*2.2
        box(tunnel,steel,side*5.84,3.4,z,.22,6.8,.26)
        box(tunnel,j%2?cyan:light,side*5.68,3.4,z,.1,6.8,.13)
        box(tunnel,light,side*2.85,7,z,5.7,.08,.2)
        box(tunnel,cyan,side*4.9,.04,z,.12,.04,1.7)
      }
      for(let j=0;j<4;j++){
        box(tunnel,rubber,side*4.5,.9,-275+j*1.15,1.4,1.8,1.1)
        for(let row=0;row<5;row++)
          box(tunnel,steel,side*3.78,.3+row*.31,-275+j*1.15,.04,.23,1)
      }
    }
    for(let j=0;j<32;j++)box(tunnel,light,-7.75+j*.5,.036,-240+j%2*.5,.5,.022,.5)
    box(tunnel,gold,0,6.95,-239.68,12,.2,.1)
  }
  batch(tunnel)
  const asphalt = new T.Mesh(floor, new T.MeshBasicMaterial({ map: pavement, vertexColors: true }))
  asphalt.rotation.x = -Math.PI / 2
  tunnel.add(asphalt)
  const sign = canvas(512, 100),
    map = texture(sign)
  const board = new T.Mesh(new T.PlaneGeometry(10, 1.95), new T.MeshBasicMaterial({ map }))
  board.position.set(0, 6, -258)
  if(racing)board.position.set(0,4.7,-278.8)
  tunnel.add(board)
  const pads = scanners.map((z) => {
    const pad = new T.Group()
    for (const s of [-1, 1]) {
      box(pad, gold, 3.15 * s, 1.7, 0, 0.17, 3.4, 0.3)
      box(pad, gold, 3.15 * s, 0.03, 0, 0.17, 0.04, 10)
      box(pad, gold, s * 1.1, 0.045, 0, 0.45, 0.045, 2.8).rotation.y = s * 0.82
    }
    box(pad, gold, 0, 3.4, 0, 6.4, 0.14, 0.16)
    batch(pad)
    pad.position.z = z
    tunnel.add(pad)
    return pad
  })
  return { tunnel, pads, sign, map, strip }
}
