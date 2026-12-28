import {patrolFinish} from './patrol-finish'
import * as T from 'three'

export function canvas(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')!
}
export function texture(ctx: CanvasRenderingContext2D) {
  const t = new T.CanvasTexture(ctx.canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}
const bloom = canvas(128, 128)
const g = bloom.createRadialGradient(64, 64, 0, 64, 64, 64)
;['#ffffffff', '#ffffff69', '#ffffff24', '#ffffff08', '#ffffff00'].forEach((c, i) =>
  g.addColorStop([0, 0.1, 0.3, 0.65, 1][i], c),
)
bloom.fillStyle = g
bloom.fillRect(0, 0, 128, 128)
export const glow = texture(bloom)
const env = canvas(1024, 512)
const sky = env.createLinearGradient(0, 0, 0, 512)
;['#1a346c', '#94bfff', '#ead2fe', '#374459', '#050710', '#172138'].forEach((c, i) =>
  sky.addColorStop([0, 0.32, 0.45, 0.52, 0.54, 1][i], c),
)
env.fillStyle = sky
env.fillRect(0, 0, 1024, 512)
for (let i = 0; i < 120; i++) {
  const x = Math.random() * 1024,
    y = 28 + Math.random() * 190
  env.fillStyle = ['#091121', '#152338', '#272135'][i % 3]
  env.fillRect(x, y, 10 + Math.random() * 44, 265 - y)
  env.fillStyle = ['#ee2867', '#98eaff', '#f4e7dd'][i % 3]
  env.fillRect(x, y + 15, 3, 238 - y)
}
const envMap = texture(env)
envMap.mapping = T.EquirectangularReflectionMapping
export const basic = (color: string) => new T.MeshBasicMaterial({ color })
const dark = new T.MeshStandardMaterial({ color: 0x171822, roughness: 0.36, metalness: 0.5, envMap })
const stockGlass = new T.MeshStandardMaterial({ color: 0x172731, metalness: .62, roughness: .18 })
const rubber = basic('#090810'),
  red = basic('#ff122e'),
  lit = basic('#fff5dc'),
  silver = new T.MeshStandardMaterial({ color: 0x9aa6ae, roughness:.34, metalness:.76 })
const cube = new T.BoxGeometry()
export function car(color: string, detail = false, variant = -1, patrol = false, marked = false) {
  const wheels: T.Group[] = []
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const paint = new T.MeshStandardMaterial({
    color,
    metalness: 0.45,
    roughness: 0.21,
    envMapIntensity: .92,
  })
  const glass=patrol?stockGlass.clone():stockGlass
  if(patrol){
    paint.envMap=glass.envMap=envMap
    paint.envMapIntensity=.47
    glass.envMapIntensity=.68
    paint.metalness=.31
    patrolFinish(paint,false,marked)
    patrolFinish(glass,true,false)
  }
  function mesh(geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0, parent = root) {
    const m = new T.Mesh(geo, mat)
    parent.add(m)
    m.position.set(x, y, z)
    return m
  }
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = mesh(cube, mat, x, y, z, body)
    m.scale.set(w, h, d)
    return m
  }
  function line(mat: T.Material, r: number, ...points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    return mesh(new T.TubeGeometry(path, points.length * 4, r, 6, false), mat, 0, 0, 0, body)
  }
  // Sequential transverse sections form the shoulders and the glass canopy.
  function shell(mat: T.Material, rows: number[][]) {
    const pos: number[] = [],
      idx: number[] = []
    rows.forEach(([z, w, b, h, t], i) => {
      const profile = [
        [0, h],
        [t * 0.85, h - 0.012],
        [t, h - 0.045],
        [w * 0.985, h - (h - b) * 0.34],
        [w, (h + b) / 2],
        [w * 0.94, b + 0.06],
        [w * 0.85, b],
        [0, b],
      ]
      const ring = profile.concat(
        profile
          .slice(1, -1)
          .reverse()
          .map(([x, y]) => [-x, y]),
      )
      ring.forEach(([x, y], j) => {
        pos.push(x, y, z)
        const a = i * 14 + j,
          c = i * 14 + ((j + 1) % 14)
        if (i) idx.push(a - 14, a, c, c, c - 14, a - 14)
        if (j > 0 && j < 13) {
          if (!i) idx.push(0, j, j + 1)
          if (i === rows.length - 1) idx.push(i * 14, a + 1, a)
        }
      })
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(geo, mat, 0, 0, 0, body)
  }
  if(patrol) shell(paint,[
    [-2.30,.74,.22,.52,.63],[-2.25,.91,.18,.602,.71],[-2.09,1.007,.16,.682,.78],
    [-1.82,1.04,.17,.773,.8],[-1.48,1.047,.18,.865,.86],[-1.16,1.016,.18,.87,.86],
    [-.89,1,.18,.848,.874],[.1,.993,.18,.855,.88],[.93,1.009,.18,.886,.89],
    [1.39,1.052,.18,.936,.94],[1.78,1.048,.19,.92,.91],[2.09,1.017,.2,.887,.86],
    [2.23,.941,.235,.836,.807],[2.27,.804,.26,.813,.712],
  ])
  else shell(paint, [
    [-2.28, 0.92, 0.17, 0.52, 0.76],
    [-2.12, 1.02, 0.15, 0.63, 0.9],
    [-1.46, 1.018, 0.18, 0.86, 0.95],
    [-0.65, 0.995, 0.21, 0.81, 0.86],
    [0.55, 0.99, 0.2, 0.84, 0.88],
    [1.38, 1.029, 0.18, 0.93, 1],
    [2, 1.05, 0.19, 0.88, 0.96],
    [2.21, 0.98, 0.24, 0.86, 0.9],
    [2.24, 0.93, 0.29, 0.8, 0.87],
  ])
  const wagon = variant >= 0 && variant % 4 === 1,
    taxi = variant >= 0 && variant % 4 === 0
  const roof = wagon ? 1.64 : taxi ? 1.44 : 1.31
  shell(
    glass,
    wagon
      ? [
          [-1.28, 0.9, 0.76, 0.89, 0.83],
          [-0.59, 0.89, 0.76, 1.57, 0.78],
          [-0.36, 0.89, 0.77, 1.64, 0.77],
          [1.51, 0.91, 0.76, 1.62, 0.76],
          [1.83, 0.94, 0.76, 1.53, 0.79],
          [2.01, 0.95, 0.77, 0.97, 0.85],
        ]
      : [
          [-1.22, 0.91, 0.69, 0.83, 0.81],
          [-0.36, 0.84, 0.76, taxi?1.389:1.27, 0.65],
          [-0.1, 0.834, 0.76, taxi?1.452:1.32, 0.645],
          [0.62, 0.855, 0.76, taxi?1.411:1.29, 0.66],
          [1.64, 0.949, 0.76, 0.91, 0.82],
        ],
  )
  box(paint, 0, roof, wagon ? 0.61 : 0.183, wagon ? 1.54 : 1.27, 0.056, wagon ? 2.24 : 0.76).rotation.x =
    wagon ? 0.012 : 0.032
  if (taxi) {
    box(dark, 0, 1.486, 0, 0.619, 0.146, 0.226)
    box(lit, 0, 1.49, 0, 0.553, 0.109, 0.24)
    for (let i = -2; i <= 2; i++) box(dark, i * 0.077, 1.49, 0.123, 0.046, 0.069, 0.014)
  }
  box(dark, 0, 0.21, 0, 1.89, 0.17, 4.52)
  box(rubber, 0, 0.446, 2.24, 1.78, 0.325, 0.087)
  box(dark, 0, 0.707, 2.247, 1.86, 0.204, 0.068)
  box(dark, 0, 0.173, 2.26, 1.98, 0.056, 0.19)
  if (variant < 0 || patrol) box(red, 0, .737, 2.286, 1.8, .055, .025)
  else {
    // The painted trunk wraps under the inset lamp housings.
    box(paint,0,.567,2.281,1.796,.205,.03)
    box(paint,0,.401,2.288,1.754,.124,.024)
    box(dark,0,.506,2.298,.592,.196,.01)
    box(silver,0,.625,2.299,1.65,.012,.013)
    box(red,0,.773,2.289,1.74,.019,.018)
    box(dark,0,.231,2.306,1.33,.126,.076)
    for(let j=-3;j<=3;j++) box(rubber,j*.137,.231,2.352,.021,.139,.041)
  }
  if(variant<0) box(lit, 0, 0.54, -2.22, 1.69, 0.071, 0.05)
  for (const s of [-1, 1]) {
    if (patrol) {
      for (const z of [-1.45, 1.43]) {
        const steer = new T.Group(),
          spin = new T.Group()
        steer.position.set(s * 0.91, 0.36, z)
        root.add(steer)
        steer.add(spin)
        wheels.push(steer)
        mesh(new T.CylinderGeometry(0.365, 0.365, 0.31, 32), rubber, 0, 0, 0, spin).rotation.z = Math.PI / 2
        mesh(new T.TorusGeometry(0.305, 0.056, 8, 32), rubber, s * 0.127, 0, 0, spin).rotation.y = Math.PI / 2
        mesh(new T.CylinderGeometry(0.24, 0.24, 0.03, 32), dark, s * 0.162, 0, 0, spin).rotation.z =
          Math.PI / 2
        mesh(new T.TorusGeometry(0.233, 0.012, 6, 32), silver, s * 0.184, 0, 0, spin).rotation.y = Math.PI / 2
        mesh(new T.CylinderGeometry(.19,.19,.018,28),silver,s*.175,0,0,spin).rotation.z=Math.PI/2
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6
          mesh(new T.CircleGeometry(.012,6),rubber,s*.185,.164*Math.cos(a),.164*Math.sin(a),spin).rotation.y=s*Math.PI/2
        }
        for (let j = 0; j < 5; j++) {
          const a=j*Math.PI*.4
          mesh(new T.CylinderGeometry(.011,.011,.018,6),silver,s*.216,.046*Math.cos(a),.046*Math.sin(a),spin).rotation.z=Math.PI/2
          const spoke = mesh(cube, dark, s * 0.195, 0, 0, spin)
          spoke.scale.set(0.023, 0.46, wagon?.064:.045)
          spoke.rotation.x = (j * Math.PI) / 5
        }
        mesh(new T.CylinderGeometry(0.066, 0.066, 0.042, 12), dark, s * 0.188, 0, 0, spin).rotation.z =
          Math.PI / 2
      }
    } else {
      const tire = mesh(new T.CylinderGeometry(0.36, 0.36, 0.32, 24), rubber, s * 0.9, 0.36, 1.43)
      tire.rotation.z = Math.PI / 2
      const front = tire.clone()
      front.position.z = -1.45
      root.add(front)
    }
    box(dark, s * 0.99, 0.195, 0, 0.14, 0.1, 2.25)
    box(paint, s * 1.08, 1, -0.615, 0.26, 0.096, 0.14)
    if (variant >= 0) {
      if (!patrol)
        for (const z of [-1.45, 1.43]) {
          const hub = mesh(new T.CylinderGeometry(0.226, 0.226, 0.036, 14), silver, s * 1.069, 0.36, z, body)
          hub.rotation.z = Math.PI / 2
          for (let j = 0; j < 5; j++)
            box(dark, s * 1.091, 0.36, z, 0.013, 0.421, 0.053).rotation.x = (j * Math.PI) / 5
        }
      {
        // Distinct roof returns and weather seals follow the estate and sedan glass.
        const rear=wagon?1.49:.59
        const crown=wagon?.787:.669
        line(paint,.041,[s*.909,.833,-1.2],[s*crown,roof-.057,-.345],
          [s*crown,roof-.013,-.06],[s*crown,roof-.054,rear],[s*.911,.879,wagon?1.97:1.626])
        line(dark,.023,[s*.905,.837,-1.199],[s*.91,.858,.081],[s*.942,.889,1.49])
        line(dark,.044,[s*.905,.844,.15],[s*(wagon?.9:.848),1.126,.139],[s*crown,roof,.113])
        for (const z of [-1.45,1.43]) {
          const arch=[]
          for(let n=0;n<=8;n++){
            const a=n*Math.PI/8
            arch.push([s*1.061,.342+.387*Math.sin(a),z+.43*Math.cos(a)])
          }
          line(dark,.025,...arch)
          if(patrol)line(paint,.019,...arch.map(([x,y,z])=>[x+s*.005,y+.029,z]))
          mesh(new T.TorusGeometry(.217,.014,4,20),dark,s*1.095,.36,z,body).rotation.y=Math.PI/2
          mesh(new T.CircleGeometry(.057,10),silver,s*1.102,.36,z,body).rotation.y=s*Math.PI/2
        }
        if(patrol){
          line(silver,.009,[s*.911,.852,-1.12],[s*.919,.867,.15],[s*.941,.9,1.31])
          for(const z of [-.961,.13,1.031])
            line(rubber,.006,[s*1.016,.223,z+.04],[s*1.018,.544,z],[s*.985,.807,z-.04])
          line(paint,.026,[s*.424,.602,-2.23],[s*.558,.765,-1.79],[s*.685,.844,-1.23])
          line(silver,.009,[s*.445,.606,-2.228],[s*.579,.768,-1.79],[s*.706,.846,-1.23])
          box(dark,s*.32,.849,-1.159,.59,.019,.036).rotation.y=s*.09
          box(dark,s*.276,roof-.085,-.244,.427,.041,.046)
          box(silver,s*1.082,.999,-.687,.193,.012,.009)
          box(dark,s*.727,.948,.04,.22,.34,.21)
        }
        box(dark,s*1.039,.918,-.661,.163,.053,.083).rotation.z=s*.54
        box(glass,s*1.084,1,-.539,.208,.066,.01)
      }
      if(!patrol){
        box(dark,s*.987,.528,.127,.022,.592,.014)
        box(silver,s*1.003,.771,-.024,.027,.025,.157)
        box(paint,s*.88,.526,2.253,.11,.314,.089)
        box(dark,s*.703,.711,2.294,.418,.141,.032)
        for(let i=0;i<3;i++)box(red,s*(.589+.111*i),.711,2.319,.084,.062,.012).rotation.z=s*.26
        box(rubber,s*.674,.289,2.339,.162,.056,.013)
        box(red,s*.788,.394,2.315,.148,.022,.012)
      }
      const b = wagon ? 0.82 : 0.77
      box(dark, s * b, 1.085, 0.227, 0.1, roof - 0.78, 0.09)
      if (wagon) {
        box(paint, s * 0.825, 1.22, 1.73, 0.14, 0.79, 0.174).rotation.x = -0.36
        box(dark, s * 0.627, 1.704, 0.545, 0.052, 0.079, 1.95)
        box(red, s * 0.838, 1.03, 1.99, 0.094, 0.491, 0.064).rotation.x = -0.286
      }
      box(dark, s * 0.689, 0.496, -2.215, 0.561, 0.196, 0.114)
      box(lit, s * 0.69, 0.538, -2.28, 0.405, 0.071, 0.031)
      if(patrol) box(red, s * 0.715, 0.68, 2.296, 0.32, 0.087, 0.035)
      box(silver, s * 0.673, 0.29, 2.294, 0.215, 0.086, 0.081)
      box(silver, s * 0.98, 0.766, 0.19, 0.056, 0.037, 0.22)
      if (taxi)
        for (let j = -5; j < 6; j++)
          box(dark, s * 1.006, 0.548 + (Math.abs(j) % 2) * 0.071, j * 0.134, 0.017, 0.072, 0.129)
    }
    if (!detail) continue
    for (const z of [-1.45, 1.43]) {
      mesh(new T.CylinderGeometry(0.245, 0.245, 0.33, 20), dark, s * 0.9, 0.36, z).rotation.z = Math.PI / 2
      for (let j = 0; j < 6; j++)
        box(silver, s * 1.067, 0.36, z, 0.01, 0.44, 0.019).rotation.x = (j * Math.PI) / 6
    }
    line(
      paint,
      0.043,
      [s * 0.84, 0.82, -1.16],
      [s * 0.65, 1.26, -0.33],
      [s * 0.65, 1.29, 0.51],
      [s * 0.84, 0.902, 1.62],
    )
    box(dark, s * 0.51, 1.08, 1.96, 0.055, 0.46, 0.12).rotation.x = 0.36
    box(dark, s * 1.017, 1.26, 2.06, 0.04, 0.135, 0.39).rotation.x = -0.19
    box(paint, s * 0.87, 0.919, 1.99, 0.165, 0.076, 0.509).rotation.x = 0.074
    line(
      red,
      0.032,
      [s * 0.36, 0.729, 2.29],
      [s * 0.824, 0.729, 2.29],
      [s * 0.94, 0.738, 2.25],
      [s * 0.994, 0.72, 2.1],
    )
    line(lit, 0.01, [s * 0.415, 0.746, 2.303], [s * 0.814, 0.746, 2.303], [s * 0.934, 0.752, 2.262])
    for (let i = 0; i < 6; i++)
      box(red, s * (0.535 + i * 0.061), 0.677, 2.288, 0.032, 0.058, 0.014).rotation.z = s * -0.55
    for (const x of [0.608, 0.79]) {
      mesh(new T.CylinderGeometry(0.091, 0.091, 0.146, 16), dark, s * x, 0.344, 2.292, body).rotation.x =
        Math.PI / 2
      mesh(new T.TorusGeometry(0.074, 0.009, 8, 22), silver, s * x, 0.344, 2.366, body)
      mesh(new T.CircleGeometry(0.07, 20), rubber, s * x, 0.344, 2.367, body)
    }
    const light = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ff162a',
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    light.position.set(s * 0.68, 0.71, 2.39)
    light.scale.set(1.7, 0.7, 1)
    body.add(light)
  }
  if (variant >= 0) {
    box(lit, 0, 0.489, 2.305, 0.486, 0.15, 0.021)
    for (let i = -3; i <= 3; i++) box(dark, i * 0.053, 0.489, 2.318, 0.024, 0.058 + 0.024 * (i % 2), 0.013)
    box(silver, 0, 0.824, 2.278, 0.116, 0.048, 0.04)
    box(dark, 0, 0.4, -2.27, 0.889, 0.183, 0.074)
    for (let j = -2; j <= 2; j++) box(silver, 0, 0.4 + j * 0.031, -2.313, 0.796, 0.008, 0.017)
    if (wagon) box(paint, 0, 1.552, 1.819, 1.61, 0.074, 0.24)
  }
  if (detail) {
    box(dark, 0, 1.263, 2.06, 2.05, 0.06, 0.29).rotation.x = -0.12
    box(paint, 0, 1.29, 2.207, 2.025, 0.024, 0.037)
    for (let i = -3; i <= 3; i++) box(dark, i * 0.136, 0.25, 2.278, 0.023, 0.172, 0.205)
    for (let i = 0; i < 5; i++) box(dark, 0, 0.955 + i * 0.046, 1.59 - i * 0.125, 1.18, 0.022, 0.047)
    const ctx = canvas(256, 96)
    ctx.fillStyle = '#fff9de'
    ctx.fillRect(0, 0, 256, 96)
    ctx.fillStyle = '#131630'
    ctx.font = '900 60px monospace'
    ctx.fillText('NV-2077', 2, 70)
    mesh(
      new T.PlaneGeometry(0.433, 0.157),
      new T.MeshBasicMaterial({ map: texture(ctx) }),
      0,
      0.49,
      2.295,
      body,
    )
    box(dark, 0, 0.723, 2.312, 0.365, 0.085, 0.02)
    for (let j = -1; j <= 1; j++) box(lit, 0.048 * j, 0.723, 2.327, 0.026, 0.054, 0.01).rotation.z = -0.5
  }
  const shadow = mesh(
    new T.PlaneGeometry(4.6, 7.7),
    new T.MeshBasicMaterial({
      map: glow,
      color: 'black',
      opacity: 1,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.023,
    0,
  )
  shadow.rotation.x = -Math.PI / 2
  return { root, body, paint, wheels }
}
