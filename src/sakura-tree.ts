import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import bark from './kasumi-assets/sakura-bark.jpg?inline'
import { foliage } from './greenery'

// Keep tree generation independent of the city's placement seed.
function sequence(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function blossomAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')!,
    r = sequence(934)
  c.scale(2,2)
  // Twig sprays, with the densest flowers towards the ends.
  for (let i = 0; i < 31; i++) {
    const theta = i * 2.4,
      radial = Math.sqrt(r())
    const x = 205 + Math.cos(theta) * radial * 158,
      y = 230 + Math.sin(theta) * radial * 166
    c.strokeStyle = '#573438'
    c.lineWidth = 1.6 + r() * 2
    c.beginPath()
    c.moveTo(205, 484)
    c.quadraticCurveTo(205 + (x - 205) * 0.24, 310, x, y)
    c.stroke()
    for (let j = 0; j < 60; j++) {
      const a = r() * 6.28,
        d = 44 * Math.sqrt(r())
      const u = x + Math.cos(a) * d,
        v = y + Math.sin(a) * d * 1.18
      c.fillStyle = ['#894359', '#b55d78', '#da819c', '#faacc0', '#ffd3df', '#fff1ea'][
        Math.min(5, Math.floor(r() * 3 + (y + 50 - v) * 0.033))
      ]
      c.beginPath()
      const width=1.6+r()*3.8, angle=r()*6.28
      for(let petal=0;petal<5;petal++){
        const a=angle+petal*1.256637
        const px=u+Math.cos(a)*width,py=v+Math.sin(a)*width
        c.moveTo(px,py)
        c.ellipse(px,py,width,width*.64,a,0,6.29)
      }
      c.fill()
    }
  }
  // Bark occupies a separate strip of the same texture.
  c.fillStyle = '#674942'
  c.fillRect(420, 0, 92, 512)
  for (let i = 0; i < 2200; i++) {
    c.fillStyle = r() < 0.5 ? '#291b1e66' : '#ba92764d'
    c.fillRect(420 + r() * 92, r() * 512, r() * 3 + 1, r() * 33)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const photo=new Image()
  photo.onload=()=>{
    for(let i=0;i<3;i++)c.drawImage(photo,0,0,540,1024,420,i*171,92,171)
    map.needsUpdate=true
  }
  photo.src=bark
  return map
}

export function avenueTrees(hero=true) {
  const map = blossomAtlas()
  return [17, 59].map((seed) => {
    const random = sequence(seed),
      parts: T.BufferGeometry[] = []
    const V = T.Vector3,
      up = new V(0, 1, 0)
    function add(g: T.BufferGeometry, woody: boolean, light: number) {
      const uv = g.getAttribute('uv'),
        colors = []
      for (let i = 0; i < uv.count; i++) {
        const v = uv.getY(i)
        const l =
          light * (woody ? 0.59 + 0.41 * Math.max(0, g.getAttribute('normal').getX(i)) : 0.53 + 0.62 * v)
        colors.push(l, l, l)
        uv.setX(i, woody ? 0.843 + 0.14 * uv.getX(i) : 0.805 * uv.getX(i))
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      parts.push(g)
    }
    function branch(a: T.Vector3, b: T.Vector3, width: number, tip: number, n = 5) {
      const dir = b.clone().sub(a),
        mid = a.clone().lerp(b, 0.5)
      const geom = new T.CylinderGeometry(tip, width, dir.length() + tip, n, hero ? 4 : 1, true)
      const p=geom.attributes.position
      for(let i=0;i<p.count;i++){
        const t=1-Math.floor(i/(n+1))/4
        const furrow=1+.125*Math.sin(i%(n+1)*7.21+t)
        const bend=Math.sin(Math.PI*t)*width*.43
        p.setXYZ(i,p.getX(i)*furrow+bend*.72,p.getY(i),p.getZ(i)*furrow-bend*.48)
      }
      geom.computeVertexNormals()
      geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir.normalize()))
      add(geom.translate(mid.x, mid.y, mid.z), true, 0.9)
    }
    const fork = new V(0.02, 0.33, -0.013),
      crown = new V(-0.023, 0.57, 0.021)
    branch(new V(), new V(-0.006, 0.123, 0.005), 0.042, 0.026, 9)
    branch(new V(-0.006, 0.123, 0.005), fork, 0.027, 0.022, 9)
    branch(fork, crown, 0.023, 0.015, 8)
    for (let i = 0; i < 9; i++) {
      const heading = i * 2.4 + random() * 0.44,
        t = i / 8
      const forward = new V(Math.cos(heading), 0, Math.sin(heading)),
        lateral = new V(-forward.z, 0, forward.x)
      const start = fork.clone().lerp(crown, t)
      const elbow = start
        .clone()
        .addScaledVector(forward, 0.13 + random() * 0.085 - 0.09 * t)
        .addScaledVector(up, 0.065 + random() * 0.095)
      const end = elbow
        .clone()
        .addScaledVector(forward, 0.116 - 0.077 * t)
        .addScaledVector(up, 0.066 + random() * 0.069)
      branch(start, elbow, 0.014, 0.009, 6)
      branch(elbow, end, 0.01, 0.006)
      for (const side of [-1, 1]) {
        const tip = end
          .clone()
          .addScaledVector(lateral, side * (0.05 + 0.064 * random()))
          .addScaledVector(up, 0.016 + random() * 0.06)
        branch(end, tip, 0.006, 0.002, 4)
        for (let k = 0; k < (hero?8:4); k++) {
          const twig=tip.clone().addScaledVector(lateral,.16*(random()-.5))
            .addScaledVector(forward,.12*(random()-.45)).addScaledVector(up,.12*random()-.03)
          if(hero)branch(tip,twig,.0028,.0008,3)
          const size = hero ? 0.096 + random() * 0.131 : .15+random()*.14
          const g = new T.PlaneGeometry(size, size * 0.71)
          g.translate(0, size * 0.31, 0)
          g.rotateX((random() - 0.5) * 1.45)
          g.rotateZ(side * (0.49 + random() * 1.06))
          g.rotateY(heading + k * 1.67)
          add(g.translate(twig.x, twig.y, twig.z), false, 0.76 + t * 0.39 + random() * 0.3)
        }
      }
    }
    // Shared unit-height convention keeps wind anchored and impact transforms intact.
    const geometry = mergeGeometries(parts).translate(0, -0.5, 0)
    if(hero){
      // Train the crown parallel to the kerb. The shop glass is 2.05m
      // behind the trunk. Keep a margin for wind at full height.
      const p=geometry.attributes.position
      for(let i=0;i<p.count;i++)p.setZ(i,.181*Math.tanh(p.getZ(i)/.181))
      geometry.computeVertexNormals()
    }
    const mat = foliage(
      new T.MeshBasicMaterial({ map, alphaTest: 0.37, side: T.DoubleSide, vertexColors: true }),
    )
    return { geometry, mat }
  })
}
